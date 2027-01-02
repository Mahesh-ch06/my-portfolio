import assert from 'node:assert/strict';
import test from 'node:test';
import {retry} from '../lib/webhook.js';
import {STUDENT, bot, done, memoryCache, textOf} from './helpers.js';

const text = {type: 'text', text: {body: 'hostel fee'}};
const posted = async (options) => {
  const chat = bot({queued: true, ...options});
  assert.equal((await chat.post(text)).status, 200);
  return chat;
};

test('a message waits in the queue, unreadable, until the worker answers it', async () => {
  const chat = await posted();
  assert.equal(chat.sent.length, 0);
  assert.ok(!JSON.stringify(chat.jobs).match(new RegExp(`${STUDENT}|hostel|Mahesh`)));
  await chat.run(chat.jobs[0]);
  assert.equal(textOf(chat.sent[0]), 'Fine.');
});

test('without the queue the message is answered at once', async () => {
  const chat = bot({enqueue: async () => { throw new Error('down'); }});
  assert.equal((await chat.say(text)).length, 1);
});

test('SRU Buddy being down for a moment is waited out, not shown', async () => {
  let up = false;
  const chat = await posted({buddy: () => (up ? done('Here it is.') : new Response('', {status: 502}))});
  await assert.rejects(chat.run(chat.jobs[0], 1));
  assert.equal(chat.sent.length, 0);
  up = true;
  await chat.run(chat.jobs[0], 2);
  assert.deepEqual(chat.sent.map(textOf), ['Here it is.']);
  assert.equal(new Set(chat.asked.map((one) => one.turn_key)).size, 1); // the same message to SRU Buddy, not another
});

test('after the last try the student is told', async () => {
  const chat = await posted({buddy: () => new Response('', {status: 502})});
  await chat.run(chat.jobs[0], 4);
  assert.match(textOf(chat.sent[0]), /couldn’t get that answer/);
  assert.deepEqual([1, 2, 7].map((deliveryCount) => retry(new Error(), {deliveryCount})), [{afterSeconds: 10}, {afterSeconds: 20}, {afterSeconds: 70}]);
  assert.deepEqual(retry(new Error(), {deliveryCount: 8}), {acknowledge: true});
});

test('a reply Meta cannot take is sent again later, and only once', async () => {
  let busy = true;
  const chat = await posted({graph: () => (busy ? Response.json({error: {code: 2}}, {status: 503}) : Response.json({messages: [{id: 'x'}]}))});
  await assert.rejects(chat.run(chat.jobs[0], 1));
  busy = false;
  const before = chat.sent.length;
  await chat.run(chat.jobs[0], 2);
  await chat.run(chat.jobs[0], 3); // handed back although it was done
  assert.equal(chat.sent.length, before + 1);
});

test('a refusal that Meta takes back after some minutes does not lose the reply', async () => {
  const no = () => Response.json({error: {code: 131005, message: 'Access denied'}}, {status: 403});
  let refused = true;
  const chat = await posted({graph: () => (refused ? no() : null)});
  for (const delivery of [1, 4, 7]) await assert.rejects(chat.run(chat.jobs[0], delivery), /WhatsApp/);
  assert.deepEqual([...new Set(chat.sent.map(textOf))], ['Fine.']); // never an apology for an answer that exists
  refused = false;
  const before = chat.sent.length;
  await chat.run(chat.jobs[0], 8);
  assert.equal(chat.sent.length, before + 1);
  assert.equal(new Set(chat.asked.map((one) => one.turn_key)).size, 1); // SRU Buddy counts one message

  const never = await posted({graph: no});
  await never.run(never.jobs[0], 8); // the last try ends quietly
  const expired = await posted({graph: () => Response.json({error: {code: 190}}, {status: 401})});
  await expired.run(expired.jobs[0], 1); // an expired token does not come back
  assert.equal(expired.sent.length, 1);
});

test('a server that stops in the middle does not lose the message', async () => {
  const cache = memoryCache();
  let release;
  const first = await posted({cache, buddy: () => new Promise((resolve) => { release = resolve; })}); // hangs
  const stuck = first.run(first.jobs[0], 1);
  await new Promise((resolve) => setTimeout(resolve, 20));
  const second = bot({cache});
  await second.run(first.jobs[0], 2);
  assert.deepEqual(second.sent.map(textOf), ['Fine.']);
  release(done('Too late.'));
  await stuck;
});

test('a cache that shows a change late does not hold up the answer', async () => {
  for (const late of [0, 40, 120, 300, 5000]) {
    let now = 0;
    const writes = new Map();
    const write = (key, value) => void writes.set(key, [...(writes.get(key) || []), {value, from: now + late}]);
    const cache = {
      get: async (key) => (writes.get(key) || []).filter((one) => one.from <= now).at(-1)?.value ?? null,
      set: async (key, value) => write(key, value),
      delete: async (key) => write(key, null),
    };
    const chat = bot({cache, wait: async (ms) => void (now += ms)});
    await chat.say(text);
    assert.equal(chat.sent.length, 1);
    assert.ok(now < 1000, `${late} ms late: waited ${now} ms`);
  }
});

test('two servers answer one student in turn', async () => {
  const cache = memoryCache();
  let open = 0;
  let most = 0;
  const buddy = async () => {
    most = Math.max(most, open += 1);
    await new Promise((resolve) => setTimeout(resolve, 15));
    open -= 1;
    return done('Fine.');
  };
  const wait = () => new Promise((resolve) => setTimeout(resolve, 5));
  const [one, two] = [await posted({cache, buddy, wait}), bot({cache, buddy, wait, queued: true})];
  await two.post({...text, id: 'wamid.other'});
  const running = one.run(one.jobs[0]);
  await new Promise((resolve) => setTimeout(resolve, 5));
  await Promise.all([running, two.run(two.jobs[0])]);
  assert.equal(one.sent.length + two.sent.length, 2);
  assert.equal(most, 1);
});

test('a job sealed with another app secret is dropped', async () => {
  const chat = await posted();
  const other = bot({env: {WHATSAPP_APP_SECRET: 'new-secret'}});
  await other.run(chat.jobs[0]);
  assert.equal(other.sent.length, 0);
});
