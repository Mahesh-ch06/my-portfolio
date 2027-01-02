import {createHash} from 'node:crypto';
import {why} from '../lib/graph.js';

// Meta did not take the message and asks to try again later. Repeating it can't send it twice.
const LATER = new Set([1, 2, 4, 10, 80007, 130429, 131000, 131005, 131016, 131056, 131057, 133004]);
/** Meta has stopped taking campaign messages from this number for now. Going on would hurt its quality rating. */
export const BRAKE = new Set([4, 80007, 130429, 131048, 131031, 368, 131042, 131045]);

const TEMPLATE_FIELDS = 'id,name,language,category,status,rejected_reason,quality_score,components,parameter_format';

/** Meta's API. Every call gives {ok, code, reason, body} and never throws for a refusal. */
export function createMeta(config, {fetch = globalThis.fetch} = {}) {
  async function call(path, {method = 'GET', body, form, headers, time = 30_000} = {}) {
    try {
      const response = await fetch(`${config.graph}/${path}`, {
        method,
        headers: {authorization: `Bearer ${config.token}`, ...(body && {'content-type': 'application/json'}), ...headers},
        body: form ?? (body && JSON.stringify(body)),
        signal: AbortSignal.timeout(time),
      });
      const result = await response.json().catch(() => null);
      const code = Number.isInteger(result?.error?.code) ? result.error.code : response.ok ? null : response.status;
      return {
        ok: response.ok, body: result, code, reason: response.ok ? null : why(result),
        words: response.ok ? null : String(result?.error?.error_user_msg || result?.error?.error_data?.details || result?.error?.message || 'Meta refused the request.').slice(0, 400),
        busy: !response.ok && (response.status === 429 || response.status >= 500 || LATER.has(code)),
      };
    } catch (error) {
      return {ok: false, lost: true, code: null, reason: error.name, words: 'Meta could not be reached.', body: null};
    }
  }

  const meta = {
    mock: false,
    /** One message. `lost` means there was no answer, so it may or may not have gone out. */
    async send(body) {
      const sent = await call(`${config.phoneId}/messages`, {method: 'POST', body: {messaging_product: 'whatsapp', ...body}, time: 20_000});
      return {...sent, wamid: sent.body?.messages?.[0]?.id || null};
    },
    typing: (wamid) => call(`${config.phoneId}/messages`, {method: 'POST', body: {
      messaging_product: 'whatsapp', status: 'read', message_id: wamid, typing_indicator: {type: 'text'},
    }, time: 10_000}),

    async upload({data, mime, name}) {
      const form = new FormData();
      form.set('messaging_product', 'whatsapp');
      form.set('type', mime);
      form.set('file', new Blob([data], {type: mime}), name);
      const sent = await call(`${config.phoneId}/media`, {method: 'POST', form, time: 120_000});
      return {...sent, id: sent.body?.id || null};
    },

    /** The sample picture, video or file that Meta's reviewers see with a template. */
    async sample({data, mime, name}) {
      const app = await call('app?fields=id');
      if (!app.ok) return app;
      const begun = await call(`${app.body.id}/uploads?${new URLSearchParams({file_length: data.length, file_type: mime, file_name: name})}`, {method: 'POST'});
      if (!begun.ok) return begun;
      const sent = await call(begun.body.id, {method: 'POST', form: data, headers: {authorization: `OAuth ${config.token}`, file_offset: '0'}, time: 120_000});
      return {...sent, handle: sent.body?.h || null};
    },

    async templates() {
      const found = [];
      let after = '';
      for (let page = 0; page < 20; page += 1) {
        const part = await call(`${config.accountId}/message_templates?fields=${TEMPLATE_FIELDS}&limit=100${after && `&after=${encodeURIComponent(after)}`}`);
        if (!part.ok) return part;
        found.push(...(part.body.data || []));
        after = part.body.paging?.next ? part.body.paging.cursors?.after : '';
        if (!after) break;
      }
      return {ok: true, list: found};
    },
    createTemplate: (definition) => call(`${config.accountId}/message_templates`, {method: 'POST', body: definition}),
    editTemplate: (id, definition) => call(id, {method: 'POST', body: definition}),

    /** What Meta says about the number: its name, quality, and how many people it may write to in a day. */
    number: () => call(`${config.phoneId}?fields=display_phone_number,verified_name,name_status,quality_rating,status,throughput,whatsapp_business_manager_messaging_limit,health_status`),
    subscribed: () => call(`${config.accountId}/subscribed_apps`),
    /** What students see of the number before they write: its description, and the questions above the keyboard. */
    profile: () => call(`${config.phoneId}/whatsapp_business_profile?fields=description,vertical,websites`),
    starters: () => call(`${config.phoneId}?fields=conversational_automation`),
    saveProfile: (profile) => call(`${config.phoneId}/whatsapp_business_profile`, {method: 'POST', body: {messaging_product: 'whatsapp', ...profile}}),
    saveStarters: (prompts) => call(`${config.phoneId}/conversational_automation`, {method: 'POST', body: {prompts}}),

    charges: (start, end) => call(`${config.accountId}?fields=currency,pricing_analytics.start(${start}).end(${end}).granularity(DAILY).dimensions(["PRICING_CATEGORY","PRICING_TYPE","COUNTRY"])`),

    /** A photo, file or voice note a student sent. It is fetched when staff open it and never stored here. */
    async incoming(id) {
      const found = await call(String(id));
      if (!found.ok || !/^https:\/\/[\w.-]+\.(?:fbsbx|facebook|fbcdn|whatsapp)\.(?:com|net)\//.test(found.body?.url || '')) return null;
      const response = await fetch(found.body.url, {headers: {authorization: `Bearer ${config.token}`}, signal: AbortSignal.timeout(60_000)}).catch(() => null);
      return response?.ok ? {mime: found.body.mime_type, body: response.body, size: Number(found.body.file_size) || null} : null;
    },
  };
  return meta;
}

/**
 * Stands in for Meta while there are no credentials. It takes every message, reports it as sent, delivered and read a
 * moment later, and approves no template. Numbers ending in 0000 are not on WhatsApp, and 1111 fails once.
 */
export function createMockMeta(config, {report = () => {}, pace = 400} = {}) {
  let count = 0;
  const failedOnce = new Set();
  const id = (text) => createHash('sha256').update(text).digest('hex').slice(0, 20);
  const templates = new Map();
  const front = {profile: {}, prompts: []};
  const fine = (body) => ({ok: true, code: null, reason: null, body});
  const mock = {
    mock: true,
    sent: [],
    async send(body) {
      count += 1;
      if (body.to.endsWith('1111') && !failedOnce.has(body.to)) {
        failedOnce.add(body.to);
        return {ok: false, busy: true, code: 131016, reason: 'Service_unavailable', words: 'Service unavailable', wamid: null};
      }
      const wamid = `wamid.mock.${id(`${body.to}:${count}:${Date.now()}`)}`;
      mock.sent.push(body);
      if (mock.sent.length > 5000) mock.sent.shift();
      const status = (name, more) => ({id: wamid, status: name, timestamp: String(Math.floor(Date.now() / 1000)), recipient_id: body.to, biz_opaque_callback_data: body.biz_opaque_callback_data, ...more});
      const gone = body.to.endsWith('0000');
      const pricing = {billable: body.type === 'template', pricing_model: 'PMP', type: body.type === 'template' ? 'regular' : 'free_customer_service', category: body.type === 'template' ? 'marketing' : 'service'};
      setTimeout(() => report(gone ? status('failed', {errors: [{code: 131026, title: 'Message undeliverable'}]}) : status('sent', {pricing})), pace);
      if (!gone) {
        setTimeout(() => report(status('delivered', {pricing})), pace * 2);
        setTimeout(() => report(status('read')), pace * 4);
      }
      return {...fine({messages: [{id: wamid}]}), wamid};
    },
    typing: async () => fine({success: true}),
    upload: async ({sha256, name}) => ({...fine({}), id: id(sha256 || name)}),
    sample: async ({name}) => ({...fine({}), handle: `mock:${id(name)}`}),
    templates: async () => ({ok: true, list: [...templates.values()]}),
    async createTemplate(definition) {
      const made = {...definition, id: id(`${definition.name}/${definition.language}`), status: 'PENDING'};
      templates.set(made.id, made);
      return fine({id: made.id, status: 'PENDING', category: definition.category});
    },
    async editTemplate(key, definition) {
      templates.set(key, {...templates.get(key), ...definition, status: 'PENDING'});
      return fine({success: true});
    },
    /** For trying things out: what Meta's review would do. */
    review(key, status, reason) {
      if (templates.has(key)) templates.set(key, {...templates.get(key), status, rejected_reason: reason || 'NONE'});
    },
    number: async () => fine({display_phone_number: 'Stand-in number', verified_name: 'SR University (stand-in)', quality_rating: 'GREEN', status: 'CONNECTED', throughput: {level: 'STANDARD'}, whatsapp_business_manager_messaging_limit: 'TIER_250'}),
    subscribed: async () => fine({data: []}),
    profile: async () => fine({data: [front.profile]}),
    starters: async () => fine({conversational_automation: {prompts: front.prompts}}),
    saveProfile: async (profile) => { front.profile = profile; return fine({success: true}); },
    saveStarters: async (prompts) => { front.prompts = prompts; return fine({success: true}); },
    charges: async () => fine({}),
    incoming: async () => null,
  };
  return mock;
}
