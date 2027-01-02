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
