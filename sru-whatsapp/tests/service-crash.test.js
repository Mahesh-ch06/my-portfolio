import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {createHmac} from 'node:crypto';
import {createServer} from 'node:http';
import {test} from 'node:test';
import pg from 'pg';
import {freshDatabase, skip, standIn} from './service-kit.js';

const read = async (request) => { const parts = []; for await (const part of request) parts.push(part); return Buffer.concat(parts).toString(); };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** A server of the test's own: WhatsApp on /graph and SRU Buddy on everything else. */
async function outside(buddy, got) {
  const server = createServer(async (request, response) => {
    const body = await read(request);
    if (request.url.startsWith('/graph')) {
      const message = body ? JSON.parse(body) : {};
      const number = message.to ? got.push(message) : 0;
      await wait(20);
      response.setHeader('content-type', 'application/json');
      return response.end(JSON.stringify(message.to ? {messages: [{id: `wamid.out.${number}`}]} : {success: true}));
    }
    const answer = await buddy.fetch(`http://buddy.test${request.url}`, {method: request.method, headers: request.headers, body: body || undefined});
    response.writeHead(answer.status, Object.fromEntries(answer.headers));
    return response.end(Buffer.from(await answer.arrayBuffer()));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return {url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); }};
}

const freePort = () => new Promise((done) => {
  const server = createServer().listen(0, '127.0.0.1', () => { const {port} = server.address(); server.close(() => done(port)); });
});

test('a server that is killed in the middle of answering loses nothing and repeats nothing', {skip, timeout: 50_000}, async () => {
  const database = await freshDatabase();
  const got = [];
  const world = await outside(standIn({delay: 300}), got);
  const port = await freePort();
  const secret = 'crash-secret';
  const env = {
    ...process.env, NODE_TEST_CONTEXT: '', DATABASE_URL: database.url, GRAPH: `${world.url}/graph`, PORT: String(port), BUDDY_API_URL: world.url, APP_ENV: 'production', WHATSAPP_AUDIENCE: 'everyone',
    WHATSAPP_ACCESS_TOKEN: 'token', WHATSAPP_APP_SECRET: secret, WHATSAPP_VERIFY_TOKEN: 'verify', WHATSAPP_PHONE_NUMBER_ID: '123456789', WHATSAPP_BUSINESS_ACCOUNT_ID: '987654321',
  };
  const start = () => new Promise((done, fail) => {
    const child = fork(new URL('./fixtures/crash-server.js', import.meta.url), {env, stdio: ['ignore', 'ignore', 'inherit', 'ipc']});
    child.once('message', () => done(child));
    child.once('exit', (code) => fail(new Error(`The server stopped with ${code}`)));
  });
  const post = (waId, index) => {
    const body = JSON.stringify({entry: [{changes: [{field: 'messages', value: {metadata: {phone_number_id: '123456789'}, contacts: [{wa_id: waId, profile: {name: 'Student'}}],
      messages: [{from: waId, id: `wamid.in.${index}`, timestamp: String(Math.floor(Date.now() / 1000)), type: 'text', text: {body: `Question ${index} about the labs?`}}]}}]}]});
    return fetch(`http://127.0.0.1:${port}/webhook`, {method: 'POST', body, headers: {'x-hub-signature-256': `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`}}).then((answer) => answer.status, () => 0);
  };
  let child = null;
  const client = new pg.Client({connectionString: database.url});
  try {
    child = await start();
    await client.connect();
    const students = Array.from({length: 60}, (_, index) => [`9198767${String(index + 10_000)}`, index]);
    const taken = await Promise.all(students.map(([waId, index]) => post(waId, index)));
    assert.ok(taken.every((status) => status === 200));
    while (got.length < 10) await wait(10);
    child.removeAllListeners('exit');
    child.kill('SIGKILL');
    const before = got.length;
    assert.ok(before < 60, `${before} answers had gone out before the crash`);
    // Meta sends again what it has no answer for. Some of it had been accepted already.
    child = await start();
    assert.ok((await Promise.all(students.slice(0, 20).map(([waId, index]) => post(waId, index)))).every((status) => status === 200));
    const open = async () => (await client.query(`SELECT count(*)::int AS count FROM whatsapp.messages WHERE direction = 'in' AND done_at IS NULL`)).rows[0].count;
    for (let turn = 0; await open() && turn < 150; turn += 1) await wait(100);
    assert.equal(await open(), 0, 'every question has been dealt with');

    const count = Map.groupBy(got, (message) => message.biz_opaque_callback_data);
    assert.ok([...count.values()].every((list) => list.length === 1), 'no answer went out twice');
    // Only what was on its way in the moment of the crash can be unconfirmed. It is never repeated, because it may have arrived.
    const answered = new Set(got.map((message) => message.to));
    const {rows: unsure} = await client.query(`SELECT c.wa_id FROM whatsapp.messages m JOIN whatsapp.contacts c ON c.id = m.contact_id WHERE m.direction = 'out' AND m.status = 'sending'`);
    for (const [waId] of students) assert.ok(answered.has(waId) || unsure.some((row) => row.wa_id === waId), `${waId} has no answer`);
  } finally {
    child?.removeAllListeners('exit');
    child?.kill('SIGKILL');
    await client.end();
    world.close();
    await database.drop();
  }
});
