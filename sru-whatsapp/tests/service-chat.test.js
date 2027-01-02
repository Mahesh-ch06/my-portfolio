import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {freshDatabase, running, skip, standIn} from './service-kit.js';

const A = '919876500001';
const sent = (s, where = 'true') => s.db.q(`SELECT m.* FROM messages m JOIN contacts c ON c.id = m.contact_id WHERE m.direction = 'out' AND ${where} ORDER BY m.id`);
const idOf = async (s, waId) => (await s.db.one('SELECT id FROM contacts WHERE wa_id = $1', [waId])).id;

let s;
before(async () => { if (!skip) s = await running(); });
after(() => s?.close());

test('a student gets one answer, and Meta’s reports turn it into delivered and read', {skip}, async () => {
  assert.equal((await s.says(A, 'Tell me about placements', {id: 'wamid.one'})).status, 200);
  const [message] = await s.until(async () => { const rows = await sent(s, `c.wa_id = '${A}' AND m.status = 'read'`); return rows.length && rows; }, {what: 'a read answer'});
  assert.match(message.body, /Answer to|placements/i);
  assert.ok(message.delivered_at && message.read_at && message.sent_at);
});

test('the same message from Meta twice, or ten times at once, is answered once', {skip}, async () => {
  const who = '919876500002';
  await Promise.all(Array.from({length: 10}, () => s.says(who, 'What is the hostel like?', {id: 'wamid.same'})));
  await s.until(async () => (await sent(s, `c.wa_id = '${who}'`)).length, {what: 'an answer'});
  await new Promise((done) => setTimeout(done, 300));
  assert.equal((await s.db.q(`SELECT 1 FROM messages WHERE wamid = 'wamid.same'`)).length, 1);
  assert.equal((await sent(s, `c.wa_id = '${who}' AND m.answers IS NOT NULL`)).length, 1);
});

test('messages of one student are answered in their order', {skip}, async () => {
  const who = '919876500003';
  for (const word of ['one', 'two', 'three']) await s.says(who, `Question ${word} about labs?`);
  const rows = await s.until(async () => { const all = await sent(s, `c.wa_id = '${who}' AND m.body LIKE '%Question%'`); return all.length === 3 && all; }, {what: 'three answers'});
  assert.deepEqual(rows.map((row) => /one|two|three/.exec(row.body)[0]), ['one', 'two', 'three']);
});

test('when a person takes over, SRU Buddy is silent until it is switched on again', {skip}, async () => {
  const who = '919876500004';
  await s.says(who, 'Tell me about the library');
  await s.until(async () => (await sent(s, `c.wa_id = '${who}'`)).length, {what: 'the first answer'});
  const id = await idOf(s, who);
  const before_ = (await sent(s, `c.wa_id = '${who}'`)).length;

  const reply = await s.api('POST', `/chats/${id}/messages`, {message: {kind: 'text', text: 'Hello, this is Anitha from admissions.'}, key: 'browser-key-1'});
  assert.equal(reply.status, 200);
  const again = await s.api('POST', `/chats/${id}/messages`, {message: {kind: 'text', text: 'Hello, this is Anitha from admissions.'}, key: 'browser-key-1'});
  assert.equal(again.body.existed, true, 'a double click sends nothing twice');
  await s.until(async () => (await sent(s, `c.wa_id = '${who}' AND m.author = 'staff' AND m.status IN ('sent', 'delivered', 'read')`)).length === 1, {what: 'the staff message'});

  await s.says(who, 'Thank you. And the fees?');
  await s.until(async () => !(await s.db.q(`SELECT 1 FROM messages m JOIN contacts c ON c.id = m.contact_id WHERE c.wa_id = '${who}' AND m.direction = 'in' AND m.done_at IS NULL`)).length, {what: 'the message to be noted'});
  assert.equal((await sent(s, `c.wa_id = '${who}'`)).length, before_ + 1);
  const chat = await s.api('GET', `/chats/${id}/messages`);
  assert.equal(chat.body.ai_enabled, false);
  assert.equal(chat.body.taken_by, 'Mahesh');
  assert.equal(chat.body.unread, 1);

  assert.equal((await s.api('POST', `/chats/${id}/control`, {action: 'resume'})).body.ai_enabled, true);
  await s.says(who, 'Is there a gym on campus?');
  await s.until(async () => (await sent(s, `c.wa_id = '${who}' AND m.author = 'buddy' AND m.body LIKE '%gym%'`)).length === 1, {what: 'SRU Buddy to answer again'});
});

test('an answer that is being prepared is dropped when a person takes over meanwhile', {skip}, async () => {
  const slow = await running({buddy: standIn({delay: 500})});
  try {
    const who = '919876500005';
    await slow.says(who, 'Hi');
    await slow.until(async () => (await sent(slow, `c.wa_id = '${who}'`)).length, {what: 'the greeting'});
    await slow.says(who, 'Tell me about sports');
    await slow.until(async () => slow.buddy.calls.some((call) => call.path.endsWith('/agent/stream') && /sports/.test(call.body.message)), {what: 'SRU Buddy to be asked'});
    await slow.api('POST', `/chats/${await idOf(slow, who)}/control`, {action: 'take_over'});
    await new Promise((done) => setTimeout(done, 900));
    assert.equal((await sent(slow, `c.wa_id = '${who}' AND m.body LIKE '%sports%' AND m.status NOT IN ('cancelled')`)).length, 0);
  } finally {
    await slow.close();
  }
});

test('the student is remembered: name, language and course stay after a restart', {skip}, async () => {
  const database = await freshDatabase();
  const who = '919876500006';
  const first = await running({url: database.url});
  await first.says(who, 'I want to join CSE');
  await first.until(async () => (await sent(first, `c.wa_id = '${who}'`)).length, {what: 'the question for the name'});
  await first.says(who, 'my name is Sneha');
  await first.until(async () => (await first.db.one(`SELECT name FROM contacts WHERE wa_id = '${who}'`)).name === 'Sneha', {what: 'the name'});
  await first.close();
  const second = await running({url: database.url});
  try {
    await second.says(who, 'Hi');
    const rows = await second.until(async () => { const all = await sent(second, `c.wa_id = '${who}' AND m.body LIKE '%Sneha%'`); return all.length && all; }, {what: 'a greeting with the name'});
    assert.match(rows.at(-1).body, /Sneha/);
    const contact = await second.db.one(`SELECT programme, programme_key FROM contacts WHERE wa_id = '${who}'`);
    assert.equal(contact.programme_key, 'btech_cse');
  } finally {
    await second.close();
    await database.drop();
  }
});

test('STOP ends campaigns for this student, and it is in the timeline', {skip}, async () => {
  const who = '919876500007';
  await s.says(who, 'Hi');
  await s.until(async () => (await sent(s, `c.wa_id = '${who}'`)).length, {what: 'the greeting'});
  await s.says(who, 'STOP');
  const contact = await s.until(() => s.db.one(`SELECT * FROM contacts WHERE wa_id = '${who}' AND consent = 'withdrawn'`), {what: 'the opt-out'});
  const profile = await s.api('GET', `/contacts/${contact.id}`);
  assert.equal(profile.body.reachable, false);
  assert.ok(profile.body.events.some((event) => event.type === 'consent' && event.detail.to === 'withdrawn'));
});

test('staff see a suggestion, a note, a follow-up and the CRM’s lead beside the chat', {skip}, async () => {
  const id = await idOf(s, A);
  const suggestion = await s.api('POST', `/chats/${id}/suggest`);
  assert.equal(suggestion.status, 200);
  assert.ok(suggestion.body.text);
  assert.equal((await s.api('POST', `/chats/${id}/notes`, {body: 'Father will call back'})).status, 200);
  const plan = await s.api('POST', `/chats/${id}/follow-ups`, {kind: 'message', due_at: new Date(Date.now() + 300).toISOString(), message: {kind: 'text', text: 'Did you find the placement report, {{student_name}}?'}});
  assert.equal(plan.status, 200);
  const linked = await s.api('POST', `/contacts/${id}/crm`);
  assert.equal(linked.body.found, true);
  assert.equal(linked.body.contact.name, 'Ravi Kumar');
  await s.until(async () => (await sent(s, `m.body = 'Did you find the placement report, Ravi Kumar?' AND m.status IN ('sent', 'delivered', 'read')`)).length, {what: 'the planned message'});
  const changed = await s.api('PATCH', `/contacts/${id}`, {stage: 'counselled', tags: ['campus visit'], application_status: 'incomplete'});
  assert.equal(changed.body.stage, 'counselled');
  assert.equal(s.buddy.leads[0].status, 'counselled', 'the CRM has the new status too');
  assert.ok(changed.body.summary && changed.body.next_steps.length);
  assert.equal(changed.body.notes[0].body, 'Father will call back');
});

test('outside the 24 hours only a template may be sent', {skip}, async () => {
  const id = await idOf(s, A);
  await s.db.q(`UPDATE contacts SET last_inbound_at = now() - interval '25 hours' WHERE id = $1`, [id]);
  const refused = await s.api('POST', `/chats/${id}/messages`, {message: {kind: 'text', text: 'Hello again'}, key: 'browser-key-2'});
  assert.equal(refused.status, 409);
  assert.equal(refused.body.template, true);
});

test('a photo is shown to staff and answered kindly', {skip}, async () => {
  const who = '919876500008';
  await s.says(who, '', {more: {type: 'image', image: {id: '123', mime_type: 'image/jpeg'}, text: undefined}});
  const [message] = await s.until(async () => { const rows = await sent(s, `c.wa_id = '${who}'`); return rows.length && rows; }, {what: 'an answer to the photo'});
  assert.ok(message.body.length > 10);
  const chat = await s.api('GET', `/chats/${await idOf(s, who)}/messages`);
  assert.equal(chat.body.items[0].file.mime, 'image/jpeg');
});
