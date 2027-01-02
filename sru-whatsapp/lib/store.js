import {createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes} from 'node:crypto';

const DAY = 86400;
const LOCK = 90; // seconds: longer than most turns, and a lock left by a crash goes away by itself

/**
 * What the bridge remembers about a chat: its SRU Buddy conversation, a question waiting for an answer, and open
 * menus. Conversations themselves live in SRU Buddy. Entries are encrypted and expire a day after the last message.
 */
export function createStore(config, cache, {wait = (ms) => new Promise((done) => setTimeout(done, ms))} = {}) {
  const key = Buffer.from(hkdfSync('sha256', config.secret, config.phoneId, 'sru-whatsapp state v2', 32));
  const hash = (text) => createHmac('sha256', config.secret).update(`${config.phoneId}:${text}`).digest('base64url');
  const name = (kind, id) => `sru-whatsapp:v2:${kind}:${hash(id)}`;
  const seen = new Set();

  const store = {
    seal(value) {
      const iv = randomBytes(12);
      const lock = createCipheriv('aes-256-gcm', key, iv);
      const body = Buffer.concat([lock.update(JSON.stringify(value)), lock.final()]);
      return Buffer.concat([iv, lock.getAuthTag(), body]).toString('base64');
    },

    open(sealed) {
      const data = Buffer.from(sealed, 'base64');
      const lock = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12)).setAuthTag(data.subarray(12, 28));
      return JSON.parse(Buffer.concat([lock.update(data.subarray(28)), lock.final()]).toString());
    },

    async load(waId) {
      try {
        const state = store.open(await cache.get(name('chat', waId)));
        return state.expires > Date.now() ? state : null;
      } catch {
        return null; // an unreadable entry is the same as none: SRU Buddy still has the conversation
      }
    },

    async save(waId, state) {
      try {
        await cache.set(name('chat', waId), store.seal({...state, expires: Date.now() + DAY * 1000}), {ttl: DAY});
      } catch { /* the next message recovers the conversation from SRU Buddy */ }
    },

    /**
     * True when a message still needs its answer. WhatsApp can deliver the same message more than once. `again` is a
     * message the queue hands back: it was begun before, so only a finished answer counts.
     */
    async claim(messageId, again = false) {
      if (!again && seen.has(messageId)) return false;
      seen.add(messageId);
      if (seen.size > 5000) seen.delete(seen.values().next().value);
      try {
        if (await cache.get(name(again ? 'done' : 'seen', messageId))) return false;
        if (!again) await cache.set(name('seen', messageId), 1, {ttl: DAY});
      } catch { /* answering twice is better than not answering */ }
      return true;
    },

    async finish(messageId) {
      try {
        await cache.set(name('done', messageId), 1, {ttl: DAY});
      } catch { /* at worst a message is answered twice */ }
    },

    /** One answer at a time for each student, also when two servers hold their messages. Gives back the unlock. */
    async lock(waId) {
      const place = name('lock', waId);
      const mine = randomBytes(6).toString('base64url');
      try {
        for (let waited = 0, tries = 0; waited < LOCK;) {
          const holder = await cache.get(place);
          if (holder === mine) break;
          if (holder) {
            await wait(1000);
            waited += 1;
          } else if (tries < 4) {
            // Read it back: the cache can take a moment to show it, and if two servers write at once, the last one wins.
            await cache.set(place, mine, {ttl: LOCK});
            await wait(50 * 2 ** tries);
            tries += 1;
          } else break;
        }
      } catch { /* without the cache, each server still keeps its own order */ }
      return async () => {
        try {
          if (await cache.get(place) === mine) await cache.delete(place);
        } catch { /* it expires */ }
      };
    },

    /** Ties the log lines of one message together without saying whose it is. */
    ref: (messageId) => hash(`ref:${messageId}`).replace(/[^a-z0-9]/gi, '').slice(0, 10),
  };
  return store;
}

/**
 * The student's SRU Buddy session. It opens their saved details, so it must not be guessable from their number.
 * `epoch` is how often the number has changed hands.
 */
export const sessionId = (config, waId, epoch = 0) => 'wa_'
  + createHmac('sha256', config.secret).update(`sru-buddy session:${config.phoneId}:${waId}${epoch ? `:${epoch}` : ''}`).digest('base64url');

/** SRU Buddy answers a repeated key with the same answer, so a retry never counts as a second message. */
export const turnKey = (messageId, part = '') => 'wa_'
  + createHash('sha256').update(messageId + part).digest('base64url');
