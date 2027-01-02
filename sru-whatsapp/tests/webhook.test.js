import assert from 'node:assert/strict';
import test from 'node:test';
import {readConfig} from '../lib/config.js';
import {createHandlers} from '../lib/webhook.js';
import {ENV, bot, memoryCache} from './helpers.js';

const text = {type: 'text', text: {body: 'Hi'}};

test('Meta can verify the webhook only with the right token', async () => {
  const {handlers} = bot();
  const ask = (token) => handlers.GET(new Request(`https://bot.test/api/whatsapp?hub.mode=subscribe&hub.challenge=42&hub.verify_token=${token}`));
  assert.equal(await ask('verify-me').text(), '42');
  assert.equal(ask('wrong').status, 403);
});

test('only messages signed by Meta for this number are answered', async () => {
  const chat = bot();
  assert.equal((await chat.post(text, {signature: `sha256=${'0'.repeat(64)}`})).status, 403);
  assert.equal((await chat.post(text, {signature: ''})).status, 403);
  assert.equal((await chat.post(text, {phoneId: '999999'})).status, 200);
  await chat.settle();
  assert.equal(chat.asked.length, 0);
});

test('a repeated delivery is answered once, on any server', async () => {
  const cache = memoryCache();
  const message = {...text, id: 'wamid.same'};
  const [first, second] = [bot({cache}), bot({cache})];
  assert.equal((await first.say(message)).length, 1);
  assert.equal((await first.say(message)).length, 0);
  assert.equal((await second.say(message)).length, 0);
});

test('strangers are ignored until the bot is opened to everyone', async () => {
  const stranger = {from: '919000000000'};
  assert.equal((await bot().say(text, stranger)).length, 0);
  assert.equal((await bot({env: {WHATSAPP_AUDIENCE: 'evryone'}}).say(text, stranger)).length, 0);
  assert.equal((await bot({env: {WHATSAPP_AUDIENCE: 'everyone'}}).say(text, stranger)).length, 1);
  assert.equal((await bot({env: {WHATSAPP_TEST_RECIPIENT: '919876543210, +91 90000 00000'}}).say(text, stranger)).length, 1);
});

test('missing settings are named, and the bot stays closed', async () => {
  const {config, issues} = readConfig({...ENV, WHATSAPP_ACCESS_TOKEN: '', WHATSAPP_TEST_RECIPIENT: ''});
  assert.equal(issues.length, 2);
  const handlers = createHandlers({config, issues, cache: memoryCache(), later: () => {}});
  assert.equal((await handlers.POST(new Request('https://bot.test', {method: 'POST', body: '{}'}))).status, 503);
});

test('each message can be followed from arrival to delivery', async (context) => {
  const lines = [];
  context.mock.method(console, 'info', (line) => lines.push(line));
  const chat = bot();
  const [reply] = await chat.say(text);
  const ref = reply.biz_opaque_callback_data;
  for (const status of ['sent', 'delivered', 'read']) await chat.deliver({statuses: [{id: 'out', status, biz_opaque_callback_data: ref}]});
  await chat.deliver({statuses: [{id: 'out', status: 'failed', biz_opaque_callback_data: ref, errors: [{code: 131026}]}]});
  const steps = lines.filter((line) => line.includes(`ref=${ref}`)).map((line) => line.split(' ')[1]);
  assert.deepEqual(steps, ['received', 'reply_ready', 'submitted', 'sent', 'delivered', 'read', 'not_delivered']);
  assert.ok(lines.at(-1).includes('code=131026'));
  await chat.deliver({statuses: [{id: 'out', status: 'read', biz_opaque_callback_data: 'x y\nfake line'}]});
  assert.equal(lines.at(-1), '[whatsapp] read ref=unknown');
});

test('damaged, oversized, late and foreign messages do nothing', async () => {
  const chat = bot();
  assert.equal((await chat.deliver({messages: []}, 'sha256=00')).status, 403);
  for (const messages of [[null], [{}], [{from: 'x', id: '1'}], [{from: '919876543210'}], [{from: '919876543210', id: 'a', type: 'text'}], [{from: '919876543210', id: 'b', type: 'interactive'}]]) {
    assert.equal((await chat.deliver({messages})).status, 200);
  }
  await chat.deliver({messages: [{from: '919876543210', id: 'old', timestamp: String(Date.now() / 1000 - 86_400), ...text}]});
  await chat.settle();
  assert.equal(chat.sent.length, 0);
  const huge = new Request('https://bot.test', {method: 'POST', body: 'x'.repeat(300_000)});
  assert.equal((await chat.handlers.POST(huge)).status, 413);
});
