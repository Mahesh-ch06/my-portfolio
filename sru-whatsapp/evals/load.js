// How much the service can take. It needs TEST_DATABASE_URL and uses stand-ins for WhatsApp and SRU Buddy, so nothing is
// sent and nothing is paid. Usage: node evals/load.js [chats|campaign|size]
import {performance} from 'node:perf_hooks';
import {running, skip, standIn} from '../tests/service-kit.js';

if (skip) { console.log(skip); process.exit(1); }
const part = process.argv[2] || 'chats';
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const at = (list, share) => list[Math.min(list.length - 1, Math.floor(list.length * share))];
const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;
const print = (name, value) => console.log(`${name.padEnd(62)}${value}`);
console.info = () => {}; // the conversation engine's own log lines
const peak = () => `${Math.round(process.memoryUsage().rss / 1_048_576)} MB`;

/** 1,000 students write within a few seconds, while SRU Buddy takes 3 seconds for each answer. */
async function chats() {
  const s = await running({buddy: standIn({delay: 3000}), pace: 1000, env: {REPLY_CONCURRENCY: process.env.REPLY_CONCURRENCY || '120'}});
  try {
    const people = 1000;
    const taken = [];
    const begun = performance.now();
    for (let index = 0; index < people; index += 50) {
      await Promise.all(Array.from({length: 50}, async (_, one) => {
        const start = performance.now();
        const answer = await s.says(`9197${String(index + one + 10_000_000)}`, 'What is the hostel like?');
        if (answer.status !== 200) throw new Error(`The webhook said ${answer.status}`);
        taken.push(performance.now() - start);
      }));
    }
    taken.sort((a, b) => a - b);
    print('Messages accepted from 1,000 students', `in ${seconds(performance.now() - begun)}`);
    print('  time for Meta’s request, half / 99 of 100', `${Math.round(at(taken, 0.5))} ms / ${Math.round(at(taken, 0.99))} ms`);
    let left = people;
    while (left && performance.now() - begun < 70_000) { await wait(250); left = (await s.db.one(`SELECT count(*) AS count FROM messages WHERE direction = 'in' AND done_at IS NULL`)).count; }
    const rows = await s.db.q(`SELECT extract(epoch FROM m.sent_at - i.created_at) * 1000 AS ms FROM messages m JOIN messages i ON i.id = m.answers WHERE m.direction = 'out' AND m.sent_at IS NOT NULL`);
    const times = rows.map((row) => Number(row.ms)).sort((a, b) => a - b);
    const twice = await s.db.one(`SELECT count(*) AS count FROM (SELECT answers FROM messages WHERE direction = 'out' GROUP BY answers HAVING count(*) > 1) x`);
    print('Students without an answer', left);
    print('Students with two answers', twice.count);
    print('Wait for the answer, half / 95 of 100 / longest', `${seconds(at(times, 0.5))} / ${seconds(at(times, 0.95))} / ${seconds(times.at(-1))}`);
    print(`Answers a minute, ${process.env.REPLY_CONCURRENCY || 120} at a time`, Math.round(people / ((performance.now() - begun) / 60_000)));
    print('Memory', peak());
  } finally { await s.close(); }
}

/** A campaign at full speed while students write. Students must not wait for it. */
async function campaign() {
  const s = await running({buddy: standIn({delay: 1000}), pace: 1000});
  try {
    const speed = 60;
    await s.service.prefs.save({monthlyBudget: 1_000_000, sendRate: speed, dailyLimit: 1_000_000}, 'load');
    s.service.money.tier = async () => null;
    await s.db.q(`INSERT INTO contacts (wa_id, name, programme, consent, source) SELECT '9196' || (10000000 + n), 'Student ' || n, 'B.Tech CSE', 'granted', 'import' FROM generate_series(1, 2400) n`);
    const template = await s.db.one(`UPDATE templates SET status = 'APPROVED' WHERE name = 'sru_enquiry_followup' AND language = 'en' RETURNING id`);
    const made = await s.api('POST', '/campaigns', {name: 'Load', template_id: template.id, audience: {filters: {sources: ['import']}}});
    const go = await s.api('POST', `/campaigns/${made.body.id}/confirm`, {recipients: 2400, cost: 2400, agree: true});
    if (go.status !== 200) throw new Error(JSON.stringify(go.body));
    const begun = performance.now();
    const chats_ = (async () => { for (let index = 0; index < 200; index += 1) { await s.says(`9195${10_000_000 + index}`, 'Tell me about the library'); await wait(150); } })();
    let status = 'running';
    while (status !== 'completed' && performance.now() - begun < 75_000) { await wait(300); ({status} = (await s.db.one('SELECT status FROM campaigns WHERE id = $1', [made.body.id]))); }
    await chats_;
    const row = await s.db.one('SELECT count(*) AS count, count(DISTINCT contact_id) AS people, extract(epoch FROM max(sent_at) - min(sent_at)) AS time FROM messages WHERE campaign_id = $1 AND sent_at IS NOT NULL AND status <> \'failed\'', [made.body.id]);
    print('Campaign', `${status}: ${row.count} messages to ${row.people} students`);
    print(`Speed, with a limit of ${speed} a second`, `${Math.round(row.count / row.time)} a second`);
    const fastest = await s.db.one('SELECT max(count) AS most FROM (SELECT count(*) FROM messages WHERE campaign_id = $1 GROUP BY date_trunc(\'second\', sent_at)) x', [made.body.id]);
    print('Most messages in one second', fastest.most);
    const times = (await s.db.q(`SELECT extract(epoch FROM m.sent_at - i.created_at) * 1000 AS ms FROM messages m JOIN messages i ON i.id = m.answers WHERE m.author = 'buddy' AND m.sent_at IS NOT NULL`)).map((one) => Number(one.ms)).sort((a, b) => a - b);
    print('Students who wrote meanwhile: answers, half / longest wait', `${times.length}, ${seconds(at(times, 0.5))} / ${seconds(times.at(-1))}`);
    print('Memory', peak());
  } finally { await s.close(); }
}

/** 100,000 students and 600,000 messages: is every page of the CRM still quick? */
async function size() {
  const s = await running({pace: 1000});
  try {
    const {db} = s;
    await db.q(`INSERT INTO contacts (wa_id, name, programme, programme_key, language, state, consent, source, score, created_at, last_message_at, last_inbound_at, last_message, tags)
      SELECT '9194' || (10000000 + n), 'Student ' || n, (ARRAY['B.Tech CSE', 'B.Tech ECE', 'MBA', 'MCA'])[n % 4 + 1], (ARRAY['btech_cse', 'btech_ece', 'mba', 'mca'])[n % 4 + 1], (ARRAY['en', 'te', 'hi'])[n % 3 + 1], (ARRAY['Telangana', 'Andhra Pradesh'])[n % 2 + 1],
        (ARRAY['granted', 'granted', 'unknown'])[n % 3 + 1], 'whatsapp', n % 100, now() - n * interval '25 seconds', now() - n * interval '20 seconds', now() - n * interval '20 seconds', 'Tell me about the fees', ARRAY['tag ' || n % 20] FROM generate_series(1, 100000) n`);
    await db.q(`INSERT INTO messages (contact_id, direction, author, kind, body, status, category, cost, insight, created_at, sent_at)
      SELECT (SELECT min(id) FROM contacts) + n % 100000, CASE WHEN n % 2 = 0 THEN 'in' ELSE 'out' END, CASE WHEN n % 2 = 0 THEN 'student' ELSE 'buddy' END, 'text', 'Question number ' || n % 5000, CASE WHEN n % 2 = 0 THEN 'received' ELSE 'read' END, 'service', 0,
        CASE WHEN n % 2 = 0 THEN jsonb_build_object('topic', (ARRAY['fees', 'hostel', 'placements'])[n % 3 + 1], 'asked', true, 'unanswered', n % 50 = 0, 'sentiment', 'neutral') END, now() - n * interval '4 seconds', now() - n * interval '4 seconds' FROM generate_series(1, 600000) n`);
    await db.q('ANALYZE contacts'); await db.q('ANALYZE messages');
    const time = async (name, method, path, body) => {
      const start = performance.now();
      const answer = await s.api(method, path, body);
      if (answer.status !== 200) throw new Error(`${path}: ${answer.status} ${JSON.stringify(answer.body)}`);
      print(name, `${Math.round(performance.now() - start)} ms`);
      return answer.body;
    };
    await time('Inbox', 'POST', '/inbox', {});
    await time('Inbox, second page', 'POST', '/inbox', {page: 2});
    await time('One chat', 'GET', '/chats/5000/messages');
    await time('Small numbers for the menu', 'GET', '/pulse');
    await time('Contacts', 'POST', '/contacts/search', {});
    await time('Contacts, by name', 'POST', '/contacts/search', {filters: {search: 'Student 777'}});
    await time('Contacts, by filters', 'POST', '/contacts/search', {filters: {programmes: ['B.Tech CSE'], languages: ['te'], tags: ['tag 4']}});
    await time('Student profile', 'GET', '/contacts/5000');
    await time('Segments', 'GET', '/segments');
    for (const name of ['overview', 'reports/series', 'reports/students', 'reports/questions', 'reports/funnel', 'reports/billing']) await time(`${name} (30 days, all messages)`, 'GET', `/${name}`);
    await time('Delivery reports', 'GET', '/deliveries');
    const template = await db.one(`UPDATE templates SET status = 'APPROVED' WHERE name = 'sru_enquiry_followup' AND language = 'en' RETURNING id`);
    await s.service.prefs.save({monthlyBudget: 1_000_000, dailyLimit: 1_000_000, quietFrom: '00:00', quietTo: '00:00'}, 'load');
    const made = await s.api('POST', '/campaigns', {name: 'Everyone', template_id: template.id, audience: {filters: {}}});
    const estimate = await time('Estimate for all students', 'GET', `/campaigns/${made.body.id}/estimate`);
    print('  students who agreed', estimate.recipients);
    await s.api('POST', `/campaigns/${made.body.id}/confirm`, {recipients: estimate.recipients, cost: estimate.cost, agree: true});
    const start = performance.now();
    while (!(await db.one('SELECT 1 AS yes FROM campaigns WHERE id = $1 AND status = \'running\'', [made.body.id])) && performance.now() - start < 30_000) await wait(50);
    const list = await db.one('SELECT count(*) AS count FROM campaign_recipients WHERE campaign_id = $1', [made.body.id]);
    print(`Recipient list of ${list.count} made`, `within ${seconds(performance.now() - start)}`);
    await s.api('POST', `/campaigns/${made.body.id}/cancel`);
    const csv = `name,mobile\n${Array.from({length: 50_000}, (_, index) => `New ${index},93${10_000_000 + index}`).join('\n')}`;
    const begun = performance.now();
    const file = await s.api('POST', '/imports', undefined, {raw: csv, headers: {'x-file-name': 'big.csv'}});
    if (file.status !== 200) throw new Error(JSON.stringify(file.body));
    const done = await s.api('POST', `/imports/${file.body.id}/finish`, {mapping: file.body.mapping});
    print(`Import of ${done.body.added} students`, seconds(performance.now() - begun));
    print('Database', `${Math.round((await db.one('SELECT pg_database_size(current_database()) AS size')).size / 1_048_576)} MB`);
    print('Memory', peak());
  } finally { await s.close(); }
}

await {chats, campaign, size}[part]();
process.exit(0);
