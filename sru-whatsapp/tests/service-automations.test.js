import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {running, skip} from './service-kit.js';

let s;
before(async () => {
  if (skip) return;
  s = await running();
  await s.service.prefs.save({monthlyBudget: 1000, automationGap: 0}, 'test');
  s.service.money.tier = async () => null;
});
after(() => s?.close());

const contact = (waId) => s.db.one('SELECT * FROM contacts WHERE wa_id = $1', [waId]);
const automatic = (waId) => s.db.q(`SELECT m.* FROM messages m JOIN contacts c ON c.id = m.contact_id WHERE c.wa_id = $1 AND m.author = 'automation' ORDER BY m.id`, [waId]);
const runs = (id) => s.db.q('SELECT * FROM automation_runs WHERE automation_id = $1 ORDER BY id', [id]);
/** Time passes only when a test says so. */
const later = (id) => s.db.q(`UPDATE automation_runs SET due_at = now() WHERE automation_id = $1 AND status = 'waiting'`, [id]);
async function automation(body) {
  const made = await s.api('POST', '/automations', body);
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const on = await s.api('POST', `/automations/${made.body.id}/enable`, {enabled: true});
  assert.equal(on.status, 200, JSON.stringify(on.body));
  return made.body.id;
}

test('the starter set is there, switched off, and says what each still needs', {skip}, async () => {
  const {body} = await s.api('GET', '/automations');
  assert.equal(body.length, 13);
  assert.ok(body.every((row) => !row.enabled));
  const problems = {};
  for (const row of body) problems[row.name] = (await s.api('GET', `/automations/${row.id}`)).body.problems;
  assert.deepEqual(problems['Welcome: help a new student choose'], []);
  assert.match(problems['Scholarship follow-up'][0], /not approved/);
  assert.match(problems['Deadline reminder'][0], /enter the last date/);
  assert.match(problems['Send the brochure'][0], /Choose a file/);
  const refused = await s.api('POST', `/automations/${body.find((row) => row.name === 'Deadline reminder').id}/enable`, {enabled: true});
  assert.equal(refused.status, 409);
  const {body: templates} = await s.api('GET', '/templates');
  assert.equal(templates.length, 18);
  assert.deepEqual(templates.flatMap((row) => row.faults), []);
  assert.ok(templates.every((row) => row.status === 'DRAFT' && !row.meta_id));
});

test('an event starts it, a wait holds it, and the message fits the student’s language', {skip}, async () => {
  const id = await automation({name: 'Visit', trigger: {event: 'tagged', match: {tag: 'visit'}}, stops: ['person_requested'], steps: [
    {type: 'tag', tag: 'visitor'}, {type: 'wait', hours: 2},
    {type: 'message', message: {kind: 'buttons', text: 'Would you like to visit, {{student_name}}?', buttons: [{text: 'Yes', action: 'visit'}], translations: {te: {text: '{{student_name}}, క్యాంపస్ చూస్తారా?', labels: ['అవును']}}}},
  ]});
  for (const [waId, name, language] of [['919876600001', 'Ravi', 'en'], ['919876600002', 'రవి', 'te']]) {
    await s.says(waId, 'Hi');
    await s.until(() => contact(waId), {what: 'the contact'});
    await s.db.q('UPDATE contacts SET name = $2, language = $3 WHERE wa_id = $1', [waId, name, language]);
    await s.api('PATCH', `/contacts/${(await contact(waId)).id}`, {tags: ['visit']});
  }
  // Events are looked at after three seconds, so that none is missed
  await s.until(async () => (await runs(id)).filter((run) => run.step === 2).length === 2, {what: 'both to wait'});
  assert.ok((await contact('919876600001')).tags.includes('visitor'));
  assert.equal((await automatic('919876600001')).length, 0);
  await later(id);
  await s.until(async () => (await runs(id)).every((run) => run.status === 'done'), {what: 'the messages'});
  assert.equal((await automatic('919876600001'))[0].body, 'Would you like to visit, Ravi?');
  const [telugu] = await automatic('919876600002');
  assert.equal(telugu.body, 'రవి, క్యాంపస్ చూస్తారా?');
  assert.equal(telugu.payload.interactive.action.buttons[0].reply.title, 'అవును');
});

test('a reminder ends by itself once the student has done what it was for', {skip}, async () => {
  const id = await automation({name: 'Application', trigger: {event: 'application', match: {to: 'incomplete'}}, stops: ['application:submitted'], steps: [{type: 'wait', hours: 24}, {type: 'message', message: {kind: 'text', text: 'Your application is not finished yet.'}}]});
  const waId = '919876600003';
  await s.says(waId, 'Hi');
  const {id: who} = await s.until(() => contact(waId), {what: 'the contact'});
  await s.api('PATCH', `/contacts/${who}`, {application_status: 'incomplete'});
  await s.until(async () => (await runs(id)).length, {what: 'the run'});
  await s.api('PATCH', `/contacts/${who}`, {application_status: 'submitted'});
  const [run] = await s.until(async () => { const rows = await runs(id); return rows[0].status === 'stopped' && rows; }, {what: 'the end'});
  assert.match(run.reason, /No longer needed/);
  await later(id);
  await new Promise((done) => setTimeout(done, 300));
  assert.equal((await automatic(waId)).length, 0);
});

test('no automatic message after STOP, in a chat a person has taken over, or outside the 24 hours', {skip}, async () => {
  const id = await automation({name: 'Limits', trigger: {event: 'tagged', match: {tag: 'limits'}}, stops: [], steps: [{type: 'message', message: {kind: 'text', text: 'Hello from the automation'}}]});
  const people = ['919876600004', '919876600005', '919876600006'];
  for (const waId of people) { await s.says(waId, 'Hi'); await s.until(async () => (await contact(waId))?.last_direction === 'out', {what: 'the greeting'}); }
  await s.says(people[0], 'STOP');
  await s.until(async () => (await contact(people[0])).consent === 'withdrawn', {what: 'the opt-out'});
  await s.api('POST', `/chats/${(await contact(people[1])).id}/control`, {action: 'take_over'});
  await s.db.q(`UPDATE contacts SET last_inbound_at = now() - interval '30 hours' WHERE wa_id = $1`, [people[2]]);
  await s.api('POST', '/contacts/bulk', {ids: await Promise.all(people.map(async (waId) => (await contact(waId)).id)), add_tag: 'limits'});
  await s.until(async () => (await runs(id)).filter((run) => run.status === 'stopped').length === 2, {what: 'both to stop'});
  for (const waId of people) assert.equal((await automatic(waId)).length, 0);
  assert.equal((await runs(id)).length, 2, 'someone who said STOP does not even start');
  assert.deepEqual((await runs(id)).map((run) => /taken over|24 hours/.test(run.reason)), [true, true]);
});

test('a condition decides, and staff get a task', {skip}, async () => {
  const id = await automation({name: 'Condition', trigger: {event: 'tagged', match: {tag: 'decide'}}, stops: [], steps: [{type: 'condition', filters: {has_estimate: true}, otherwise: 'skip'}, {type: 'tag', tag: 'has estimate'}, {type: 'reminder', text: 'Call this student'}, {type: 'handover', text: 'Wants to hear about fees'}]});
  const waId = '919876600007';
  await s.says(waId, 'Hi');
  const {id: who} = await s.until(() => contact(waId), {what: 'the contact'});
  await s.api('PATCH', `/contacts/${who}`, {tags: ['decide']});
  await s.until(async () => (await runs(id))[0]?.status === 'done', {what: 'the run'});
  const now = await contact(waId);
  assert.ok(!now.tags.includes('has estimate'));
  assert.equal(now.handover, 'requested');
  const {body} = await s.api('GET', '/follow-ups');
  assert.ok(body.some((row) => row.note === 'Call this student' && row.status === 'due'));
  assert.equal((await s.api('GET', '/pulse')).body.due >= 1, true);
});

test('switching it off ends what is waiting', {skip}, async () => {
  const id = await automation({name: 'Off', trigger: {event: 'tagged', match: {tag: 'off'}}, stops: [], steps: [{type: 'wait', hours: 5}, {type: 'tag', tag: 'late'}]});
  await s.api('PATCH', `/contacts/${(await contact('919876600007')).id}`, {tags: ['off']});
  await s.until(async () => (await runs(id)).length, {what: 'the run'});
  await s.api('POST', `/automations/${id}/enable`, {enabled: false});
  assert.equal((await runs(id))[0].status, 'stopped');
  assert.equal((await s.api('DELETE', `/automations/${id}`)).status, 200);
});
