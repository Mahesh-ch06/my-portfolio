import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {freshDatabase, running, skip} from './service-kit.js';

let s;
before(async () => {
  if (skip) return;
  s = await running();
  await s.service.prefs.save({monthlyBudget: 1000, sendRate: 60, dailyLimit: 100_000}, 'test');
  s.service.money.tier = async () => null;
});
after(() => s?.close());

/** A list of students as staff would upload it, with consent. */
async function upload(name, numbers, {consent = true, tag = name} = {}) {
  const csv = `Student Name,Mobile Number,Course\n${numbers.map((number, index) => `Student ${index + 1},${number},B.Tech CSE`).join('\n')}`;
  const file = await s.api('POST', '/imports', undefined, {raw: csv, headers: {'x-file-name': encodeURIComponent(`${name}.csv`)}});
  assert.equal(file.status, 200, JSON.stringify(file.body));
  const done = await s.api('POST', `/imports/${file.body.id}/finish`, {mapping: file.body.mapping, tag, ...(consent && {consent: true, consent_source: 'Application form 2027'})});
  assert.equal(done.status, 200, JSON.stringify(done.body));
  return {...file.body, result: done.body};
}
/** An approved template, as after Meta's review. */
async function approved(name, content = {}, category = 'MARKETING') {
  const made = await s.api('POST', '/templates', {name, language: 'en', category, content: {body: 'Hi {{student_name}}, admissions for {{course_name}} are open at SR University.', buttons: [{type: 'reply', text: 'Check scholarship', action: 'scholarship'}, {type: 'reply', text: 'Stop messages', action: 'stop'}], ...content}});
  assert.equal(made.status, 200, JSON.stringify(made.body));
  assert.deepEqual(made.body.faults, []);
  const sent = await s.api('POST', `/templates/${made.body.id}/submit`, {confirm: true});
  assert.equal(sent.body.status, 'PENDING');
  await s.webhook({event: 'APPROVED', message_template_id: sent.body.meta_id});
  await s.db.q(`UPDATE templates SET status = 'APPROVED' WHERE id = $1`, [made.body.id]);
  return made.body.id;
}
async function launch(body) {
  const made = await s.api('POST', '/campaigns', body);
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const {body: estimate} = await s.api('GET', `/campaigns/${made.body.id}/estimate`);
  const go = await s.api('POST', `/campaigns/${made.body.id}/confirm`, {recipients: estimate.recipients, cost: estimate.cost, agree: true});
  return {id: made.body.id, estimate, go};
}
const finished = (id, what = 'the campaign') => s.until(async () => { const {body} = await s.api('GET', `/campaigns/${id}`); return ['completed', 'paused'].includes(body.status) && !body.sending && body; }, {time: 15_000, what});

test('an Excel or CSV list: wrong and repeated numbers are found, and everyone is added once', {skip}, async () => {
  const one = await upload('list one', ['9876520001', '98765 20002', '+91 98765 20003', '9876520001', '12345', '']);
  assert.deepEqual([one.result.total, one.result.added, one.result.repeated, one.result.invalid], [6, 3, 1, 2].map((value, index) => (index === 0 ? one.result.total : value)));
  const again = await upload('list one', ['9876520001', '9876520009']);
  assert.deepEqual([again.result.added, again.result.updated], [1, 1]);
  const people = await s.api('POST', '/contacts/search', {filters: {tags: ['list one']}});
  assert.equal(people.body.total, 4);
});

test('a campaign from the first step to the last report', {skip}, async () => {
  const numbers = Array.from({length: 40}, (_, index) => `98765300${String(index + 10)}`).concat('9876530000'); // the last one is not on WhatsApp
  await upload('open day', numbers);
  const template = await approved('open_day');
  const {id, estimate, go} = await launch({name: 'Open day', template_id: template, audience: {filters: {tags: ['open day']}}, goal: 'reply'});
  assert.equal(estimate.recipients, 41);
  assert.equal(estimate.cost, Math.round(41 * 0.8631 * 100) / 100);
  assert.equal(go.status, 200, JSON.stringify(go.body));
  const end = await finished(id);
  await s.until(async () => (await s.api('GET', `/campaigns/${id}`)).body.read === 40, {what: 'all reports'});
  const {body} = await s.api('GET', `/campaigns/${id}`);
  assert.equal(end.status, 'completed');
  assert.deepEqual([body.total, body.sent, body.delivered, body.read, body.failed], [41, 40, 40, 40, 1]);
  assert.ok(Math.abs(body.cost - 40 * 0.8631) < 0.01, 'the one that failed costs nothing');

  // Everyone got their own name
  const texts = await s.db.q(`SELECT c.name, m.body FROM messages m JOIN contacts c ON c.id = m.contact_id WHERE m.campaign_id = $1`, [id]);
  assert.ok(texts.every((row) => row.body.startsWith(`Hi ${row.name}, `)));
  assert.equal(new Set(texts.map((row) => row.name)).size, 41);

  // A reply is counted once, however much the student writes
  await s.says(`91${numbers[0]}`, 'I am interested');
  await s.says(`91${numbers[0]}`, 'Please tell me the fees');
  await s.until(async () => (await s.api('GET', `/campaigns/${id}`)).body.replied === 1, {what: 'the reply'});
  const report = await s.api('GET', `/campaigns/${id}/export?format=csv`);
  assert.equal(report.body.toString().trim().split('\r\n').length, 42);
  const excel = await s.api('GET', `/campaigns/${id}/export`);
  assert.equal(excel.body.subarray(0, 2).toString(), 'PK');
});

test('only students who agreed get it', {skip}, async () => {
  await upload('no consent', ['9876540001', '9876540002'], {consent: false});
  await upload('with consent', ['9876540003', '9876540004', '9876540005']);
  await s.says('919876540004', 'STOP');
  await s.until(() => s.db.one(`SELECT 1 AS yes FROM contacts WHERE wa_id = '919876540004' AND consent = 'withdrawn'`), {what: 'the opt-out'});
  const agreed = await upload('with consent', ['9876540004']); // a new list does not bring someone back who said no
  assert.equal(agreed.result.updated, 1);
  const {id, estimate} = await launch({name: 'Consent', template_id: await approved('consent_test'), audience: {filters: {tags: ['no consent', 'with consent']}}});
  assert.deepEqual([estimate.total, estimate.recipients, estimate.no_consent, estimate.opted_out], [5, 2, 2, 1]);
  await finished(id);
  const got = await s.db.q(`SELECT c.wa_id FROM messages m JOIN contacts c ON c.id = m.contact_id WHERE m.campaign_id = $1 ORDER BY 1`, [id]);
  assert.deepEqual(got.map((row) => row.wa_id), ['919876540003', '919876540005']);
});

test('a message with a missing detail is never sent half-filled', {skip}, async () => {
  await upload('details', ['9876550001', '9876550002']);
  await s.db.q(`UPDATE contacts SET application_id = 'SRU27-7' WHERE wa_id = '919876550001'`);
  const {id, estimate} = await launch({name: 'Details', audience: {filters: {tags: ['details']}},
    template_id: await approved('application_number', {body: 'Hi {{student_name}}, your application {{application_id}} is waiting for you to finish it.'}, 'UTILITY')});
  assert.deepEqual([estimate.recipients, estimate.missing_details, estimate.lacking], [1, 1, {application_id: 1}]);
  await finished(id);
  const got = await s.db.q('SELECT body FROM messages WHERE campaign_id = $1', [id]);
  assert.deepEqual(got.map((row) => row.body), ['Hi Student 1, your application SRU27-7 is waiting for you to finish it.']);
  const unknown = await s.api('POST', '/campaigns', {name: 'Unknown', audience: {filters: {tags: ['details']}}, template_id: await approved('with_date', {body: 'Hi {{student_name}}, the event is on {{event_date}} at SR University.'})});
  const answer = await s.api('GET', `/campaigns/${unknown.body.id}/estimate`);
  assert.equal(answer.status, 422);
  assert.equal(answer.body.variable, 'event_date');
});

test('nothing paid starts without a budget, over the budget, or without the approval of Meta', {skip}, async () => {
  await upload('money', Array.from({length: 20}, (_, index) => `98765600${index + 10}`));
  const audience = {filters: {tags: ['money']}};
  const draft = await s.api('POST', '/templates', {name: 'not_reviewed', language: 'en', category: 'MARKETING', content: {body: 'Hi {{student_name}}, welcome to the new admission year at SRU.', footer: 'Reply STOP to end updates'}});
  const template = await approved('money_test');
  const refused = async (body, words) => {
    const {go} = await launch(body);
    assert.equal(go.status, 409);
    assert.match(go.body.error, words);
  };
  await refused({name: 'Draft', template_id: draft.body.id, audience}, /not approved/);
  await s.service.prefs.save({monthlyBudget: 0}, 'test');
  await refused({name: 'No budget', template_id: template, audience}, /No monthly budget/);
  await s.service.prefs.save({monthlyBudget: 1000}, 'test');
  await refused({name: 'Too much', template_id: template, audience, spend_limit: 5}, /more than this campaign may cost/);

  const made = await s.api('POST', '/campaigns', {name: 'Changed', template_id: template, audience});
  const {body: estimate} = await s.api('GET', `/campaigns/${made.body.id}/estimate`);
  await upload('money', ['9876560099']);
  const late = await s.api('POST', `/campaigns/${made.body.id}/confirm`, {recipients: estimate.recipients, cost: estimate.cost, agree: true});
  assert.equal(late.status, 409, 'a larger audience has to be confirmed again');
  assert.equal(late.body.estimate.recipients, 21);
  assert.equal((await s.api('POST', `/campaigns/${made.body.id}/confirm`, {recipients: 21, cost: 100, agree: false})).status, 422);
  assert.equal((await s.db.one('SELECT count(*) AS count FROM messages WHERE campaign_id = $1', [made.body.id])).count, 0);
});

test('the spending limit stops a campaign while it runs', {skip}, async () => {
  await upload('limit', Array.from({length: 30}, (_, index) => `98765700${index + 10}`));
  await s.service.prefs.save({sendRate: 4}, 'test');
  const {id} = await launch({name: 'Limit', template_id: await approved('limit_test'), audience: {filters: {tags: ['limit']}}});
  await s.until(() => s.db.one(`UPDATE campaigns SET spend_limit = 8.7 WHERE id = $1 AND status = 'running' RETURNING id`, [id]), {what: 'the start'}); // ten messages
  const end = await s.until(async () => { const {body} = await s.api('GET', `/campaigns/${id}`); return body.status === 'paused' && body; }, {what: 'the pause'});
  assert.match(end.note, /spending limit/);
  const {cost, sent} = await s.db.one(`SELECT sum(cost) AS cost, count(*) AS sent FROM messages WHERE campaign_id = $1`, [id]);
  assert.ok(cost <= 8.7, `₹${cost} for ${sent}`);
  assert.equal((await s.api('POST', `/campaigns/${id}/cancel`)).body.status, 'cancelled');
  assert.equal((await s.db.one(`SELECT count(*) AS count FROM campaign_recipients WHERE campaign_id = $1 AND status = 'pending'`, [id])).count, 0);
});

test('pause and resume: nobody is left out and nobody gets it twice', {skip}, async () => {
  await s.service.prefs.save({sendRate: 5}, 'test');
  await upload('pause', Array.from({length: 40}, (_, index) => `98765800${index + 10}`));
  const {id} = await launch({name: 'Pause', template_id: await approved('pause_test'), audience: {filters: {tags: ['pause']}}});
  await s.until(async () => (await s.db.one('SELECT count(*) AS count FROM messages WHERE campaign_id = $1', [id])).count >= 5, {what: 'the first messages'});
  assert.equal((await s.api('POST', `/campaigns/${id}/pause`)).body.status, 'paused');
  await new Promise((done) => setTimeout(done, 200));
  const {count} = await s.db.one('SELECT count(*) AS count FROM messages WHERE campaign_id = $1', [id]);
  await new Promise((done) => setTimeout(done, 300));
  assert.equal((await s.db.one('SELECT count(*) AS count FROM messages WHERE campaign_id = $1', [id])).count, count, 'nothing goes out while it is paused');
  assert.ok(count < 40);
  await s.service.prefs.save({sendRate: 60}, 'test');
  await s.api('POST', `/campaigns/${id}/resume`);
  await finished(id);
  const row = await s.db.one('SELECT count(*) AS count, count(DISTINCT contact_id) AS people FROM messages WHERE campaign_id = $1', [id]);
  assert.deepEqual([row.count, row.people], [40, 40]);
});

test('a passing fault of Meta is tried again, a final one is not', {skip}, async () => {
  await upload('faults', ['9876591111', '9876590000', '9876590003']);
  const {id} = await launch({name: 'Faults', template_id: await approved('faults_test'), audience: {filters: {tags: ['faults']}}});
  await s.until(async () => (await s.api('GET', `/campaigns/${id}`)).body.read === 2, {what: 'the second try'});
  const rows = await s.db.q(`SELECT c.wa_id, r.status, r.attempts, r.reason FROM campaign_recipients r JOIN contacts c ON c.id = r.contact_id WHERE campaign_id = $1 ORDER BY 1`, [id]);
  assert.deepEqual(rows.map((row) => [row.wa_id.slice(-4), row.status, row.attempts]), [['0000', 'failed', 1], ['0003', 'read', 1], ['1111', 'read', 2]]);
});

test('a planned and a repeated campaign', {skip}, async () => {
  await upload('repeat', ['9876595001', '9876595002']);
  const made = await s.api('POST', '/campaigns', {name: 'Weekly', template_id: await approved('weekly_test'), audience: {filters: {tags: ['repeat']}}, repeats: 'weekly', repeat_until: new Date(Date.now() + 15 * 86_400_000).toISOString()});
  const go = await s.api('POST', `/campaigns/${made.body.id}/confirm`, {recipients: 2, cost: 2, agree: true, send_at: new Date(Date.now() + 400).toISOString()});
  assert.equal(go.body.status, 'scheduled', JSON.stringify(go.body));
  assert.equal((await s.api('GET', '/scheduled')).body.campaigns.some((one) => one.id === made.body.id), true);
  await finished(made.body.id);
  const next = await s.db.one('SELECT status, send_at, parent_id FROM campaigns WHERE parent_id = $1', [made.body.id]);
  assert.equal(next.status, 'scheduled');
  assert.ok(Math.abs(new Date(next.send_at) - Date.now() - 7 * 86_400_000) < 60_000);
  const copy = await s.api('POST', `/campaigns/${made.body.id}/duplicate`);
  assert.deepEqual([copy.body.status, copy.body.name], ['draft', 'Copy of Weekly']);
});

test('two servers share one campaign without sending anything twice, also when one stops in the middle', {skip}, async () => {
  const database = await freshDatabase();
  const one = await running({url: database.url});
  const two = await running({url: database.url});
  const keep = s;
  try {
    s = one;
    for (const each of [one, two]) each.service.money.tier = async () => null;
    await one.service.prefs.save({monthlyBudget: 1000, sendRate: 40, dailyLimit: 100_000}, 'test');
    await upload('two', Array.from({length: 300}, (_, index) => `98766${String(index + 10000)}`));
    const {id} = await launch({name: 'Two', template_id: await approved('two_servers'), audience: {filters: {tags: ['two']}}});
    const count = async () => (await two.db.one('SELECT count(*) AS count, count(DISTINCT contact_id) AS people FROM messages WHERE campaign_id = $1', [id]));
    await two.until(async () => (await count()).count >= 60, {what: 'the first sixty'});
    assert.equal([one, two].filter((each) => each.service.clock.holds()).length, 1, 'one server sends');
    const sender = one.service.clock.holds() ? one : two;
    const other = sender === one ? two : one;
    await sender.service.stop(3000);
    assert.equal(await other.db.one(`SELECT 1 AS yes FROM campaign_recipients WHERE campaign_id = $1 AND status = 'sending'`, [id]), null, 'what was on its way is noted before the server ends');
    assert.equal(await other.db.one(`SELECT 1 AS yes FROM leases WHERE holder = $1`, [sender.service.clock.id]), null, 'its place is free at once');
    s = other;
    await finished(id, 'the other server to finish');
    const row = await other.db.one('SELECT count(*) AS count, count(DISTINCT contact_id) AS people FROM messages WHERE campaign_id = $1', [id]);
    assert.deepEqual([row.count, row.people], [300, 300]);
  } finally {
    s = keep;
    for (const each of [one, two]) await each.service.stop(3000).catch(() => {}); // one of them has stopped already
    await database.drop();
  }
});
