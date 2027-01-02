import {createConversation} from '../lib/conversation.js';
import {Again, LANE} from './jobs.js';

const ANSWERS = 4; // tries to get an answer, about a minute, before the student hears that something went wrong
const DELIVERIES = 8; // tries to send it, about five minutes
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Answers students: the conversation engine with the database as its memory and the outbox as its voice. */
export function createReplies({db, config: fixed, prefs, memory, buddy, meta, outbox, jobs, log}) {
  let asking = true; // whether students are asked if they want updates. Staff can switch it off in the CRM.
  const config = Object.create(fixed, {askConsent: {get: () => asking}});
  const voice = {
    typing: (wamid) => meta.typing(wamid).then((sent) => { if (!sent.ok) log('typing_failed', {code: sent.code, reason: sent.reason}); }, () => {}),

    /** One part of a reply. Its reference is made from the student's message, so a repeated job can't send it twice. */
    async send(waId, message, ref, {messageId, part}) {
      const about = await db.one('SELECT id, contact_id FROM messages WHERE wamid = $1', [messageId]);
      const contactId = about?.contact_id ?? (await db.one('SELECT id FROM contacts WHERE wa_id = $1', [waId])).id;
      const key = `b-${ref}-${part}`;
      const row = await outbox.write(db, contactId, {message, author: 'buddy', ref: key, answers: about?.id ?? null, category: 'service'})
        || await db.one('SELECT id, status FROM messages WHERE ref = $1', [key]);
      if (!row || !['queued'].includes(row.status)) return 'sent'; // it went out before the job was repeated
      let {outcome} = await outbox.deliver(row.id);
      if (outcome === 'busy') {
        await wait(1500);
        ({outcome} = await outbox.deliver(row.id));
      }
      return {done: 'sent', lost: 'sent'}[outcome] || outcome;
    },
  };
  const converse = createConversation({
    config, store: memory, buddy, whatsapp: voice, wait,
    follow: (call) => jobs.add('call', {...call, until: Date.now() + ((call.call.wait_seconds || 30) + 15) * 1000}, {lane: LANE.staff, at: new Date(Date.now() + 4000), key: `call:${call.ref}`}),
  });

  async function reply(job, {attempts}) {
    ({askConsent: asking} = await prefs.get());
    await converse(job, {delivery: attempts, last: attempts >= ANSWERS, lastSend: attempts >= DELIVERIES});
  }
  reply.most = DELIVERIES;

  /** A counsellor call that is ringing in SRU Buddy's staff console. Looks every few seconds how it went. */
  async function call(job) {
    const update = await converse.callUpdate(job);
    if (!update && Date.now() < job.until) throw new Again(4, 'ringing');
    if (!update) return;
    await voice.send(job.waId, {type: 'text', text: {body: update.text}}, job.ref, {messageId: '', part: 'call'});
    log('call_update', {ref: job.ref, status: update.status});
  }
  call.most = 30;

  /** A message staff or an automation wrote. It waits its turn in the chat, behind an answer that is being sent. */
  async function send({id}, {attempts}) {
    const {outcome, reason} = await outbox.deliver(id);
    if (outcome !== 'busy') return;
    if (attempts >= send.most) {
      await db.q(`UPDATE messages SET status = 'failed' WHERE id = $1 AND status = 'queued'`, [id]);
      return;
    }
    throw new Again(Math.min(60, 5 * attempts), reason || 'busy');
  }
  send.most = 8;

  return {reply, call, send};
}
