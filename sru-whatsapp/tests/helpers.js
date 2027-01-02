import {createHmac} from 'node:crypto';
import {createHandlers} from '../lib/webhook.js';
import {readConfig} from '../lib/config.js';

export const ENV = {
  WHATSAPP_VERIFY_TOKEN: 'verify-me', WHATSAPP_APP_SECRET: 'app-secret', WHATSAPP_ACCESS_TOKEN: 'access-token',
  WHATSAPP_PHONE_NUMBER_ID: '1234567890', WHATSAPP_TEST_RECIPIENT: '+91 98765 43210', BUDDY_API_URL: 'https://buddy.test',
};
export const STUDENT = '919876543210';

export const memoryCache = (entries = new Map()) => ({
  entries,
  get: async (key) => entries.get(key) ?? null,
  set: async (key, value) => void entries.set(key, value),
  delete: async (key) => void entries.delete(key),
});

const sse = (events) => new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(''), {status: 200});
export const done = (answer, more = {}) => sse([
  {type: 'start', conversation_id: 'conv-1'}, {type: 'token', text: answer},
  {type: 'done', conversation_id: 'conv-1', answer, suggestions: [], cards: [], profile: {}, language: {language: 'en', script: 'Latn'}, ...more},
]);
export const failed = (detail) => sse([{type: 'start', conversation_id: 'conv-1'}, {type: 'error', detail}]);

const KNOWN = {has_resumable_conversation: true};

/**
 * The bot with stand-ins for WhatsApp, SRU Buddy and Vercel's cache. `buddy` answers each request in turn.
 * The student has chatted before, unless `recovery` is {}. `saves` gives the name SRU Buddy keeps, or null to refuse it.
 * With `queued`, messages wait in `jobs` until `run` hands one to the worker.
 */
export function bot({env = {}, buddy = () => done('Fine.'), cache = memoryCache(), graph, recovery = KNOWN, saves = (name) => name,
  calls = [], queued = false, enqueue, wait = async () => {}} = {}) {
  const asked = [];
  const sent = [];
  const other = [];
  const work = [];
  const jobs = [];
  const scripts = [];
  const fetch = async (url, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : null;
    if (url.endsWith('/agent/stream')) {
      asked.push(body);
      return buddy(body, asked.length);
    }
    if (url.endsWith('/recovery-context')) return Response.json(recovery);
    if (url.endsWith('/agent/profile')) {
      const name = saves(body.name);
      return name ? Response.json({profile: {name}}) : new Response(null, {status: 422});
    }
    if (url.endsWith('/agent/language-preferences')) {
      scripts.push(body.preferred_script);
      return Response.json({status: 'ok'});
    }
    if (url.includes('/agent/connect/')) return Response.json(calls.shift() || {status: 'waiting'});
    if (url.startsWith('https://buddy.test')) {
      other.push({url, body});
      return new Response(null, {status: 204});
    }
    if (!body.status) sent.push(body);
    return graph?.(body, sent.length) || Response.json({messages: [{id: 'out'}]});
  };
  const handlers = createHandlers({
    ...readConfig({...ENV, ...env}), cache, fetch, wait, later: (promise) => work.push(promise),
    enqueue: enqueue || (queued ? async (body) => void jobs.push(body) : undefined),
  });

  let count = 0;
  const deliver = (value, signature) => {
    const body = JSON.stringify({entry: [{changes: [{value: {metadata: {phone_number_id: ENV.WHATSAPP_PHONE_NUMBER_ID}, ...value}}]}]});
    const signed = `sha256=${createHmac('sha256', ENV.WHATSAPP_APP_SECRET).update(body).digest('hex')}`;
    return handlers.POST(new Request('https://bot.test/api/whatsapp', {method: 'POST', body, headers: {'x-hub-signature-256': signature ?? signed}}));
  };
  const post = (message, {name = 'Mahesh', from = STUDENT, signature, phoneId = ENV.WHATSAPP_PHONE_NUMBER_ID} = {}) => {
    count += 1;
    const body = JSON.stringify({entry: [{changes: [{value: {
      metadata: {phone_number_id: phoneId}, contacts: [{wa_id: from, profile: {name}}],
      messages: [{id: `wamid.${count}`, from, ...message}],
    }}]}]});
    const signed = `sha256=${createHmac('sha256', ENV.WHATSAPP_APP_SECRET).update(body).digest('hex')}`;
    return handlers.POST(new Request('https://bot.test/api/whatsapp', {
      method: 'POST', body, headers: {'content-type': 'application/json', 'x-hub-signature-256': signature ?? signed},
    }));
  };
  const settle = async () => { while (work.length) await work.shift(); };
  /** Sends one message and gives back what the student then sees. */
  const say = async (message, options) => {
    const from = sent.length;
    await post(typeof message === 'string' ? {type: 'text', text: {body: message}} : message, options);
    await settle();
    return sent.slice(from);
  };
  const tap = (option, options) => say({type: 'interactive', interactive: {type: 'button_reply', button_reply: option}}, options);
  const run = (job, delivery = 1) => handlers.work(job, delivery);
  return {handlers, deliver, scripts, jobs, run, asked, sent, other, cache, post, settle, say, tap};
}

export const textOf = (message) => message.text?.body ?? message.interactive.body.text;
export const optionsOf = (message) => message.interactive?.action.buttons?.map((one) => one.reply)
  ?? message.interactive?.action.sections?.flatMap((section) => section.rows) ?? [];
