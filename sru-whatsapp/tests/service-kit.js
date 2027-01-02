import {createHmac, randomBytes} from 'node:crypto';
import pg from 'pg';
import {readEnv} from '../service/env.js';
import {createService} from '../service/service.js';
import {calculator, PROGRAMMES} from './helpers.js';

/** The tests of the service need a real PostgreSQL. Without TEST_DATABASE_URL they are skipped. */
export const DATABASE = process.env.TEST_DATABASE_URL || '';
export const skip = DATABASE ? false : 'TEST_DATABASE_URL is not set';
export const ADMIN = 'super-admin-session';
const SECRET = 'local-app-secret';
const NUMBER = '100000000000001';

async function server(work) {
  const client = new pg.Client({connectionString: DATABASE});
  await client.connect();
  try { return await work(client); } finally { await client.end(); }
}
export async function freshDatabase() {
  const name = `wa_test_${randomBytes(6).toString('hex')}`;
  await server((client) => client.query(`CREATE DATABASE ${name}`));
  const url = new URL(DATABASE);
  url.pathname = `/${name}`;
  return {url: url.href, drop: () => server((client) => client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`))};
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json'}});

/** SRU Buddy and its CRM, as far as the service talks to them. */
export function standIn({answer = (message) => `Answer to: ${message}`, delay = 0} = {}) {
  const calls = [];
  const profiles = new Map();
  const leads = [{id: '11111111-1111-4111-8111-111111111111', phone: '9876500001', name: 'Ravi Kumar', status: 'interested', program_interest: 'B.Tech CSE', home_state: 'Telangana', consent: true}];
  const roles = {[ADMIN]: {role: 'Super Admin', actor: 'Mahesh'}, 'counsellor-session': {role: 'Counsellor', actor: 'Anitha'}};
  async function fetch(url, options = {}) {
    const {pathname, searchParams} = new URL(url);
    const body = typeof options.body === 'string' ? JSON.parse(options.body) : null;
    calls.push({path: pathname, method: options.method || 'GET', body, headers: options.headers});
    if (pathname === '/health') return json({status: 'ok'});
    if (pathname.startsWith('/api/v1/admin/')) {
      const who = roles[options.headers['x-admin-key']];
      if (!who) return json({detail: 'Not signed in'}, 401);
      if (pathname.endsWith('/crm/permissions')) return json(who);
      const status = /leads\/([\w-]+)\/status$/.exec(pathname);
      if (status) { leads.find((one) => one.id === status[1]).status = body.status; return json({ok: true}); }
      if (pathname.endsWith('/leads')) {
        const found = leads.filter((one) => !searchParams.get('search') || one.phone.includes(searchParams.get('search')));
        return json({items: found, total: found.length});
      }
      return json({timeline: []});
    }
    if (pathname.endsWith('/agent/stream')) {
      if (delay) await new Promise((done) => setTimeout(done, delay));
      const said = answer(body.message, body);
      return new Response(`data: ${JSON.stringify({type: 'done', conversation_id: 'conv-1', answer: said, suggestions: [], cards: [], profile: {}, language: {language: 'en', script: 'Latn'}, telemetry: {}})}\n\n`);
    }
    if (pathname.endsWith('/agent/profile')) {
      const session = body?.session_id || options.headers['x-session-id'];
      if (options.method === 'DELETE') profiles.delete(session);
      else if (body) profiles.set(session, {...profiles.get(session), ...(body.name && {name: body.name}), ...(body.phone && {phone: body.phone})});
      return json({profile: profiles.get(session) || {}, ...(body?.lead && {lead_saved: true})});
    }
    if (pathname.endsWith('/agent/calculate')) return profiles.get(options.headers['x-session-id'])?.phone ? calculator(body) : json({}, 403);
    if (pathname.endsWith('/agent/recovery-context')) return json({has_resumable_conversation: false});
    if (pathname.endsWith('/agent/programs')) return json({programs: PROGRAMMES});
    return json({});
  }
  return {fetch, calls, leads, roles};
}

const sign = (body) => `sha256=${createHmac('sha256', SECRET).update(body).digest('hex')}`;
let counter = 0;

/** One running service with its own database, on fast time. */
export async function running({url, env = {}, buddy = standIn(), role = 'all', pace = 20, quiet = true, meta = null, log = () => {}} = {}) {
  const own = url ? null : await freshDatabase();
  const lines = [];
  const service = await createService(readEnv({APP_ENV: 'test', DATABASE_URL: url || own.url, WHATSAPP_AUDIENCE: 'everyone', CRM_ORIGINS: 'https://crm.srubuddy.in', ...env}),
    {fetch: buddy.fetch, pace, role, meta, log: (...line) => { lines.push(line); log(...line); }});
  if (quiet) await service.prefs.save({quietFrom: '00:00', quietTo: '00:00'}, 'test'); // campaigns may go at any hour here
  await service.start();

  const webhook = (value, {signature, path = '/webhook'} = {}) => {
    const body = JSON.stringify({object: 'whatsapp_business_account', entry: [{id: '1', changes: [{field: 'messages', value: {metadata: {phone_number_id: NUMBER}, ...value}}]}]});
    return service.app.request(path, {method: 'POST', body, headers: {'content-type': 'application/json', 'x-hub-signature-256': signature ?? sign(body)}});
  };
  const api = async (method, path, body, {key = ADMIN, headers = {}, raw} = {}) => {
    const response = await service.app.request(`/manage/v1${path}`, {method, headers: {'x-admin-key': key, ...(body !== undefined && {'content-type': 'application/json'}), ...headers}, body: raw ?? (body === undefined ? undefined : JSON.stringify(body))});
    const type = response.headers.get('content-type') || '';
    return {status: response.status, headers: response.headers, body: type.includes('json') ? await response.json() : Buffer.from(await response.arrayBuffer())};
  };
  return {
    service, db: service.db, buddy, lines, webhook, api, url: url || own.url, sign,
    /** A student's message, the way Meta reports it. */
    says: (from, text, {id = `wamid.in.${counter += 1}.${from}`, name = 'Ravi', at = Math.floor(Date.now() / 1000), more} = {}) => webhook({
      contacts: [{wa_id: from, profile: {name}}], messages: [{from, id, timestamp: String(at), type: 'text', text: {body: text}, ...more}],
    }),
    async until(test, {time = 10_000, what = 'it'} = {}) {
      const end = Date.now() + time;
      for (;;) {
        const value = await test();
        if (value) return value;
        if (Date.now() > end) throw new Error(`Waited too long for ${what}. Last log lines:\n${lines.slice(-8).map((line) => JSON.stringify(line)).join('\n')}`);
        await new Promise((done) => setTimeout(done, 25));
      }
    },
    async close() {
      await service.stop(3000);
      await own?.drop();
    },
  };
}
