import {createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes} from 'node:crypto';

const DAY = 86400;

/**
 * What the bridge remembers about a chat: its SRU Buddy conversation, a question waiting for an answer, and open
 * menus. Conversations themselves live in SRU Buddy. Entries are encrypted and expire a day after the last message.
 */
export function createStore(config, cache) {
  const key = Buffer.from(hkdfSync('sha256', config.secret, config.phoneId, 'sru-whatsapp state v2', 32));
  const name = (kind, id) => `sru-whatsapp:v2:${kind}:`
    + createHmac('sha256', config.secret).update(`${config.phoneId}:${id}`).digest('base64url');
  const seen = new Set();

  return {
    async load(waId) {
      try {
        const raw = await cache.get(name('chat', waId));
        if (typeof raw !== 'string') return null;
        const data = Buffer.from(raw, 'base64');
        const open = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12)).setAuthTag(data.subarray(12, 28));
        const state = JSON.parse(Buffer.concat([open.update(data.subarray(28)), open.final()]).toString());
        return state.expires > Date.now() ? state : null;
      } catch {
        return null; // an unreadable entry is the same as none: SRU Buddy still has the conversation
      }
    },

    async save(waId, state) {
      const iv = randomBytes(12);
      const seal = createCipheriv('aes-256-gcm', key, iv);
      const text = JSON.stringify({...state, expires: Date.now() + DAY * 1000});
      const body = Buffer.concat([seal.update(text), seal.final()]);
      try {
        await cache.set(name('chat', waId), Buffer.concat([iv, seal.getAuthTag(), body]).toString('base64'), {ttl: DAY});
      } catch { /* the next message recovers the conversation from SRU Buddy */ }
    },

    /** True the first time a message is seen. WhatsApp can deliver the same message more than once. */
    async claim(messageId) {
      if (seen.has(messageId)) return false;
      seen.add(messageId);
      if (seen.size > 5000) seen.delete(seen.values().next().value);
      try {
        if (await cache.get(name('seen', messageId))) return false;
        await cache.set(name('seen', messageId), 1, {ttl: DAY});
      } catch { /* answering twice is better than not answering */ }
      return true;
    },
  };
}

/** The student's SRU Buddy session. It opens their saved details, so it must not be guessable from their number. */
export const sessionId = (config, waId) => 'wa_'
  + createHmac('sha256', config.secret).update(`sru-buddy session:${config.phoneId}:${waId}`).digest('base64url');

/** SRU Buddy answers a repeated key with the same answer, so a retry never counts as a second message. */
export const turnKey = (messageId, part = '') => 'wa_'
  + createHash('sha256').update(messageId + part).digest('base64url');
