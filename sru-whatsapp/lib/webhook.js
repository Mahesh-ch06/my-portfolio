import {createHmac, timingSafeEqual} from 'node:crypto';
import {createBuddy} from './buddy.js';
import {log, mayChat} from './config.js';
import {createConversation} from './conversation.js';
import {createStore} from './store.js';
import {createWhatsApp} from './whatsapp.js';

const MAX_BODY = 262_144;
const reply = (status, body = '') => new Response(body, {status, headers: {'content-type': 'text/plain', 'cache-control': 'no-store'}});

function same(given, expected) {
  const [a, b] = [Buffer.from(given), Buffer.from(expected)];
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createHandlers({config, issues, cache, fetch, wait, later}) {
  const ready = !issues.length;
  const receive = ready && createConversation({
    config,
    store: createStore(config, cache),
    buddy: createBuddy(config, {fetch, wait}),
    whatsapp: createWhatsApp(config, {fetch, wait}),
  });
  if (!ready) log('not_configured', {issues: issues.length});

  /** Meta calls this once, when the webhook is set up. */
  function GET(request) {
    const query = new URL(request.url).searchParams;
    const known = config.verifyToken && same(query.get('hub.verify_token') || '', config.verifyToken);
    return query.get('hub.mode') === 'subscribe' && known ? reply(200, query.get('hub.challenge') || '') : reply(403);
  }

  async function POST(request) {
    if (!ready) return reply(503);
    if (Number(request.headers.get('content-length')) > MAX_BODY) return reply(413);
    const raw = Buffer.from(await request.arrayBuffer());
    if (raw.length > MAX_BODY) return reply(413);
    const expected = `sha256=${createHmac('sha256', config.secret).update(raw).digest('hex')}`;
    if (!same(request.headers.get('x-hub-signature-256') || '', expected)) return reply(403);

    let event;
    try {
      event = JSON.parse(raw.toString());
    } catch {
      return reply(400);
    }
    for (const {value} of (event?.entry || []).flatMap((entry) => entry?.changes || [])) {
      if (value?.metadata?.phone_number_id !== config.phoneId) continue;
      for (const status of value.statuses || []) {
        if (status.status === 'failed') log('not_delivered', {code: Number(status.errors?.[0]?.code) || 'unknown'});
      }
      for (const message of value.messages || []) {
        if (!/^\d{8,15}$/.test(message?.from) || typeof message.id !== 'string') continue;
        if (!mayChat(config, message.from)) {
          log('not_a_tester');
          continue;
        }
        const contact = (value.contacts || []).find((one) => one.wa_id === message.from);
        later(receive(message.from, contact?.profile?.name, message));
      }
    }
    return reply(200); // at once: WhatsApp sends a message again when the answer is slow
  }

  return {GET, POST};
}
