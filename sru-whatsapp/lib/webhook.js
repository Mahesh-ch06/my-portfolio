import {createHmac, timingSafeEqual} from 'node:crypto';
import {createBuddy} from './buddy.js';
import {log, mayChat} from './config.js';
import {createConversation} from './conversation.js';
import {createStore} from './store.js';
import {createWhatsApp} from './whatsapp.js';

export const TOPIC = 'whatsapp-messages';
const ANSWERS = 4; // tries to get an answer, about a minute, before the student hears that something went wrong
const DELIVERIES = 8; // tries to send it, about five minutes: Meta has refused replies for minutes and then taken them
const MAX_BODY = 262_144;
const TOO_OLD_MS = 23 * 3_600_000; // WhatsApp takes replies for 24 hours after the student's message

const reply = (status, body = '') => new Response(body, {status, headers: {'content-type': 'text/plain', 'cache-control': 'no-store'}});

function same(given, expected) {
  const [a, b] = [Buffer.from(given), Buffer.from(expected)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/** When the queue tries a failed message again: after 10 seconds, then 20, 30 and so on, and in the end not any more. */
export const retry = (error, {deliveryCount}) => (deliveryCount >= DELIVERIES
  ? (log('gave_up', {reason: error?.name}), {acknowledge: true})
  : {afterSeconds: 10 * deliveryCount});

/** `enqueue` puts a message in the durable queue. Without one, or when it fails, `later` answers in this request. */
export function createHandlers({config, issues, cache, fetch, wait, later, enqueue}) {
  const ready = !issues.length;
  const store = ready && createStore(config, cache, {wait});
  const receive = ready && createConversation({
    config, store, buddy: createBuddy(config, {fetch, wait}), whatsapp: createWhatsApp(config, {fetch, wait}), wait,
  });
  if (!ready) log('not_configured', {issues: issues.length});

  /** Meta calls this once, when the webhook is set up. */
  function GET(request) {
    const query = new URL(request.url).searchParams;
    const known = config.verifyToken && same(query.get('hub.verify_token') || '', config.verifyToken);
    return query.get('hub.mode') === 'subscribe' && known ? reply(200, query.get('hub.challenge') || '') : reply(403);
  }

  /** Meta's report on a reply: sent, delivered, read or failed. */
  function report(status) {
    const ref = /^\w{6,20}$/.test(status.biz_opaque_callback_data) ? status.biz_opaque_callback_data : 'unknown';
    if (status.status === 'failed') log('not_delivered', {ref, code: Number(status.errors?.[0]?.code) || 'unknown'});
    else if (['sent', 'delivered', 'read'].includes(status.status)) log(status.status, {ref});
  }

  async function accept(job) {
    const ref = store.ref(job.message.id);
    let queued = false;
    try {
      if (enqueue) {
        await enqueue({sealed: store.seal(job)}, ref);
        queued = true;
      }
    } catch (error) {
      log('queue_failed', {ref, reason: error.name});
    }
    log('received', {ref, type: String(job.message.type).replace(/\W/g, '').slice(0, 20), queued});
    if (!queued) later(receive(job));
  }

  async function POST(request) {
    if (!ready) return reply(503);
    if (Number(request.headers.get('content-length')) > MAX_BODY) return reply(413);
    const raw = Buffer.from(await request.arrayBuffer());
    if (raw.length > MAX_BODY) return reply(413);
    const expected = `sha256=${createHmac('sha256', config.secret).update(raw).digest('hex')}`;
    if (!same(request.headers.get('x-hub-signature-256') || '', expected)) {
      log('bad_signature');
      return reply(403);
    }

    let event;
    try {
      event = JSON.parse(raw.toString());
    } catch {
      return reply(400);
    }
    for (const {value} of (event?.entry || []).flatMap((entry) => entry?.changes || [])) {
      if (value?.metadata?.phone_number_id !== config.phoneId) continue;
      for (const status of value.statuses || []) report(status);
      for (const message of value.messages || []) {
        if (!/^\d{8,15}$/.test(message?.from) || typeof message.id !== 'string') continue;
        if (!mayChat(config, message.from)) {
          log('not_a_tester');
        } else if (Date.now() - Number(message.timestamp) * 1000 > TOO_OLD_MS) {
          log('too_old', {ref: store.ref(message.id)});
        } else {
          const contact = (value.contacts || []).find((one) => one.wa_id === message.from);
          await accept({waId: message.from, name: contact?.profile?.name, message});
        }
      }
    }
    return reply(200); // at once: WhatsApp sends a message again when the answer is slow
  }

  /** One message from the queue. An error gives it back, to be tried again. */
  async function work({sealed}, delivery) {
    if (!ready) throw new Error('not configured');
    let job;
    try {
      job = store.open(sealed);
    } catch {
      return log('unreadable_job'); // sealed with an app secret that has since been changed
    }
    await receive(job, {delivery, last: delivery >= ANSWERS, lastSend: delivery >= DELIVERIES});
  }

  return {GET, POST, work};
}
