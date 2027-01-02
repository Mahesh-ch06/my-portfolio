import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {readEnv} from '../service/env.js';
import {ADMIN, running, skip} from './service-kit.js';

let s;
before(async () => { if (!skip) s = await running(); });
after(() => s?.close());

const READS = ['/access', '/options', '/pulse', '/overview', '/reports/series', '/reports/students', '/reports/questions', '/reports/answers', '/reports/funnel', '/reports/campaigns', '/reports/billing', '/reports/failures', '/deliveries', '/deliveries/export',
  '/reports/series/export', '/reports/campaigns/export', '/chats/1/messages', '/messages/1/file', '/follow-ups', '/scheduled', '/contacts/1', '/contacts/1/crm', '/imports', '/segments', '/templates', '/templates/1', '/templates/1/versions', '/media', '/media/1/file',
  '/campaigns', '/campaigns/1', '/campaigns/1/estimate', '/campaigns/1/preview', '/campaigns/1/recipients', '/campaigns/1/export', '/automations', '/automations/1', '/settings', '/system', '/system/profile', '/audit', '/audit/export'];
const WRITES = ['/inbox', '/chats/1/seen', '/chats/1/messages', '/chats/1/suggest', '/chats/1/control', '/chats/1/notes', '/chats/1/follow-ups', '/follow-ups/1', '/contacts/search', '/contacts', '/contacts/bulk', '/contacts/from-crm', '/contacts/export', '/contacts/1/crm', '/imports',
  '/imports/1/check', '/imports/1/finish', '/segments/size', '/segments', '/templates', '/templates/sync', '/templates/1/duplicate', '/templates/1/submit', '/media', '/campaigns', '/campaigns/1/test', '/campaigns/1/confirm', '/campaigns/1/pause', '/campaigns/1/resume',
  '/campaigns/1/cancel', '/campaigns/1/duplicate', '/automations', '/automations/1/enable', '/automations/1/duplicate', '/system/profile', '/system/retry'];

test('every address of the CRM refuses strangers and other roles, and tells them nothing', {skip}, async () => {
  const registered = s.service.app.routes.filter((route) => route.path.startsWith('/manage/v1/') && !route.path.endsWith('/*') && route.method !== 'ALL');
  const known = new Set([...READS.map((path) => `GET ${path}`), ...WRITES.map((path) => `POST ${path}`)]);
  for (const route of registered.filter((one) => ['GET', 'POST'].includes(one.method))) {
    const path = route.path.replace('/manage/v1', '').replace(/:id/g, '1');
    const names = path.includes(':') ? [] : [path];
    for (const name of names) assert.ok(known.has(`${route.method} ${name}`), `${route.method} ${name} is not in this test`);
  }
  // Twenty refusals a minute are counted for each address, so every request comes from another one here
  let count = 0;
  const from = () => ({headers: {'x-forwarded-for': `10.0.${(count += 1) >> 8}.${count & 255}`}});
  for (const [method, paths] of [['GET', READS], ['POST', WRITES], ['PATCH', ['/contacts/1', '/segments/1', '/templates/1', '/campaigns/1', '/automations/1', '/settings']], ['DELETE', ['/contacts/1', '/notes/1', '/segments/1', '/templates/1', '/media/1', '/campaigns/1', '/automations/1']]]) {
    for (const path of paths) {
      const body = method === 'GET' ? undefined : {};
      for (const [key, status] of [['', 401], ['made-up', 401], ['counsellor-session', 403]]) {
        const answer = await s.api(method, path, body, {key, ...from()});
        assert.equal(answer.status, status, `${method} ${path} with “${key}”`);
        assert.deepEqual(Object.keys(answer.body), ['error']);
      }
    }
  }
  const refused = await s.db.one(`SELECT count(*) AS count FROM audit WHERE action = 'access.refused'`);
  assert.ok(refused.count > 50, 'attempts by other staff are in the audit log');
});

test('somebody who keeps trying is stopped', {skip}, async () => {
  const headers = {'x-forwarded-for': '203.0.113.9'};
  const answers = [];
  for (let count = 0; count < 25; count += 1) answers.push((await s.api('GET', '/access', undefined, {key: `guess-${count}`, headers})).status);
  assert.equal(answers.at(-1), 429);
});

test('only the CRM’s own website may read answers in a browser', {skip}, async () => {
  const good = await s.api('GET', '/access', undefined, {headers: {origin: 'https://crm.srubuddy.in'}});
  assert.equal(good.headers.get('access-control-allow-origin'), 'https://crm.srubuddy.in');
  const other = await s.api('GET', '/access', undefined, {headers: {origin: 'https://example.com'}});
  assert.equal(other.headers.get('access-control-allow-origin'), null);
  const early = await s.service.app.request('/manage/v1/campaigns', {method: 'OPTIONS', headers: {origin: 'https://crm.srubuddy.in', 'access-control-request-method': 'POST', 'access-control-request-headers': 'x-admin-key'}});
  assert.equal(early.status, 204);
});

test('the webhook takes only what Meta has signed', {skip}, async () => {
  const value = {messages: [{from: '919876511111', id: 'wamid.forged', timestamp: String(Math.floor(Date.now() / 1000)), type: 'text', text: {body: 'Hi'}}]};
  assert.equal((await s.webhook(value, {signature: 'sha256=00'})).status, 403);
  assert.equal((await s.webhook(value, {signature: ''})).status, 403);
  assert.equal(await s.db.one(`SELECT 1 AS yes FROM messages WHERE wamid = 'wamid.forged'`), null);
  const ask = (token) => s.service.app.request(`/webhook?hub.mode=subscribe&hub.verify_token=${token}&hub.challenge=4711`);
  assert.equal(await (await ask('local-verify-token')).text(), '4711');
  assert.equal((await ask('wrong')).status, 403);
});

test('old messages and messages for another number are left alone', {skip}, async () => {
  await s.says('919876511112', 'Hi', {id: 'wamid.old', at: Math.floor(Date.now() / 1000) - 90_000});
  await s.webhook({metadata: {phone_number_id: '999'}, messages: [{from: '919876511113', id: 'wamid.other', timestamp: String(Math.floor(Date.now() / 1000)), type: 'text', text: {body: 'Hi'}}]});
  assert.equal(await s.db.one(`SELECT 1 AS yes FROM messages WHERE wamid IN ('wamid.old', 'wamid.other')`), null);
});

test('the log has no message, name or number in it', {skip}, async () => {
  await s.says('919876511114', 'my name is Lakshmi and my rank is 4242');
  await s.until(async () => (await s.db.q(`SELECT 1 FROM messages WHERE direction = 'out'`)).length, {what: 'an answer'});
  const lines = JSON.stringify(s.lines);
  for (const secret of ['Lakshmi', '919876511114', '9876511114', '4242', ADMIN, 'local-app-secret']) assert.ok(!lines.includes(secret), secret);
});

test('staff changes and downloads are in the audit log, without students’ details', {skip}, async () => {
  const added = await s.api('POST', '/contacts', {phone: '98765 11115', name: 'Kiran', consent: true, consent_source: 'Education fair, signed form'});
  assert.equal(added.status, 200);
  assert.equal((await s.api('POST', '/contacts', {phone: '9876511115'})).status, 409);
  const file = await s.api('POST', '/contacts/export?format=csv', {});
  assert.match(file.headers.get('content-disposition'), /sru-whatsapp-contacts-\d{4}-\d\d-\d\d\.csv/);
  assert.match(file.body.toString(), /\+919876511115/);
  const {body} = await s.api('GET', '/audit');
  const one = (action) => body.items.find((row) => row.action === action);
  assert.equal(one('contact.added').actor, 'Mahesh');
  assert.equal(one('export.contacts').detail.format, 'csv');
  assert.ok(!JSON.stringify(body).includes('Kiran'));
  assert.ok(!JSON.stringify(body).includes('9876511115'));
});

test('the audit log can be read for some days only', {skip}, async () => {
  await s.db.q(`INSERT INTO audit (at, actor, action) VALUES ('2026-11-10T06:00:00Z', 'Mahesh', 'settings.changed')`);
  const on = async (from, to) => (await s.api('GET', `/audit?from=${from}&to=${to}`)).body.items;
  assert.equal((await on('2026-11-10', '2026-11-10')).length, 1);
  assert.equal((await on('2026-11-11', '2026-11-12')).length, 0);
});

test('the profile and the starters are put on the number, and what was there is noted', {skip}, async () => {
  const before = await s.api('GET', '/system/profile');
  assert.equal(before.body.same, false);
  const after = await s.api('POST', '/system/profile', {});
  assert.equal(after.body.same, true);
  assert.equal(after.body.now.starters.length, 4);
  const log = await s.api('GET', '/audit?action=system.profile');
  assert.deepEqual(log.body.items[0].detail.before.starters, []);
});

test('a file from a student can’t run as a web page in the CRM', {skip}, async () => {
  const from = '919876511118';
  await s.says(from, '', {more: {type: 'image', text: undefined, image: {id: '555', mime_type: 'image/svg+xml'}}});
  const message = await s.until(() => s.db.one(`SELECT m.id FROM messages m JOIN contacts c ON c.id = m.contact_id WHERE c.wa_id = $1 AND m.direction = 'in'`, [from]), {what: 'the picture'});
  for (const [mime, shown] of [['image/svg+xml', 'application/octet-stream'], ['text/html', 'application/octet-stream'], ['image/jpeg', 'image/jpeg']]) {
    s.service.meta.incoming = async () => ({mime, body: '<svg/>', size: 6});
    const file = await s.api('GET', `/messages/${message.id}/file`);
    assert.deepEqual([file.status, file.headers.get('content-type')], [200, shown]);
  }
});

test('a formula in a name can’t run in Excel', {skip}, async () => {
  await s.api('POST', '/contacts', {phone: '9876511116', name: '=HYPERLINK("http://x")'});
  const file = await s.api('POST', '/contacts/export?format=csv', {});
  assert.ok(!/(?:^|,|")=HYPERLINK/m.test(file.body.toString()));
});

test('odd requests get a clear answer and never an error of the service', {skip}, async () => {
  for (const [method, path, body] of [['GET', '/contacts/abc'], ['GET', '/contacts/999999999999'], ['GET', '/overview?from=yesterday&to=2020-13-45'], ['GET', '/overview?from=2026-02-01&to=2026-01-01'], ['POST', '/contacts/search', {filters: {programmes: 'CSE'}}],
    ['POST', '/contacts/search', {filters: {search: `'; DROP TABLE contacts; --`}}], ['POST', '/contacts', {phone: 'hello'}], ['PATCH', '/settings', {sendRate: 5000}], ['PATCH', '/settings', {nonsense: 1}], ['POST', '/campaigns', {}], ['POST', '/campaigns', []], ['POST', '/campaigns/1/confirm', null],
    ['GET', '/deliveries?status=everything&page=-4&size=9999'], ['GET', '/messages/5555/file'], ['POST', '/chats/5555/messages', {message: {kind: 'text', text: 'x'}, key: 'a-long-key'}]]) {
    const answer = await s.api(method, path, body);
    assert.ok(answer.status < 500, `${method} ${path}: ${answer.status} ${JSON.stringify(answer.body).slice(0, 200)}`);
  }
  const broken = await s.api('POST', '/campaigns', undefined, {raw: '{"name":'});
  assert.equal(broken.status, 400);
  assert.ok(await s.db.one('SELECT count(*) AS count FROM contacts'));
});

test('without Meta’s credentials the service starts, says what is missing, and sends nothing', {skip}, async () => {
  const bare = await running({env: {APP_ENV: 'production', WHATSAPP_AUDIENCE: ''}});
  try {
    const health = await bare.service.app.request('/health');
    assert.equal(health.status, 200);
    const state = await health.json();
    assert.deepEqual([state.status, state.receiving, state.sending], ['ok', false, false]);
    assert.equal((await bare.says('919876511117', 'Hi')).status, 503);
    const system = await bare.api('GET', '/system');
    assert.equal(system.body.mock, false);
    for (const name of ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_APP_SECRET', 'WHATSAPP_VERIFY_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_BUSINESS_ACCOUNT_ID']) assert.ok(system.body.missing.some((line) => line.includes(name)), name);
    const draft = await bare.api('POST', '/templates/1/submit', {confirm: true});
    assert.equal(draft.status, 409);
    assert.equal((await bare.api('GET', '/system/profile')).status, 409);
  } finally {
    await bare.close();
  }
});

test('the stand-in for WhatsApp can’t be used in production', () => {
  assert.equal(readEnv({APP_ENV: 'production'}).config.mock, false);
  assert.equal(readEnv({}).config.mock, false);
  assert.equal(readEnv({APP_ENV: 'development'}).config.mock, true);
});
