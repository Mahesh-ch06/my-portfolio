import assert from 'node:assert/strict';
import test from 'node:test';
import {STUDENT, bot, done, failed, memoryCache, optionsOf, textOf} from './helpers.js';

const contact = (missing, more) => ({type: 'contact_details_form', missing, reason: 'fee', ...more});
const offer = (more) => ({type: 'counsellor_update', offer_id: 'offer1', callback_only: true, missing: [], phone_last4: '3210', ...more});

test('every message goes to SRU Buddy exactly as it was typed', async () => {
  const chat = bot();
  for (const text of ['Cse', 'Hi', 'Csr', 'Ok']) assert.equal((await chat.say(text)).length, 1);
  assert.deepEqual(chat.asked.map((one) => [one.message, one.source]), [['Cse', 'typed'], ['Hi', 'typed'], ['Csr', 'typed'], ['Ok', 'typed']]);
  assert.deepEqual(chat.asked.map((one) => one.conversation_id), [null, 'conv-1', 'conv-1', 'conv-1']);
  assert.match(chat.asked[0].session_id, /^[\w-]{16,64}$/);
  assert.ok(chat.asked.every((one) => !JSON.stringify(one).includes(STUDENT)));
  assert.equal(new Set(chat.asked.map((one) => one.turn_key)).size, 4);
});

const named = (answer, more) => done(answer, {profile: {name: 'Mahesh'}, ...more});

test('it introduces itself once, to someone new', async () => {
  const chat = bot({recovery: {}, buddy: () => done('Hello!\n\nWhat would you like to know?')});
  const [first] = await chat.say('Hi', {name: '★'});
  assert.match(textOf(first), /^👋 Hi! I’m \*SRU Buddy\*, SR University’s AI assistant\..*\n\nWhat would you like to know\?$/);
  assert.equal(textOf((await chat.say('Hi', {name: '★'}))[0]), 'Hello!\n\nWhat would you like to know?');
  const known = bot({recovery: {has_resumable_conversation: true, conversation_id: 'old', last_active_at: '2020-01-01T00:00:00Z'}});
  assert.equal(textOf((await known.say('Hi'))[0]), 'Fine.');
  assert.equal(known.asked[0].conversation_id, null);
});

test('someone new is known by their WhatsApp name from the start', async () => {
  const chat = bot({recovery: {}, buddy: (body) => named(body.message === 'Cse' ? 'About CSE.' : 'Nice to meet you, Mahesh.')});
  const messages = await chat.say('Cse');
  assert.equal(messages.length, 1);
  assert.match(textOf(messages[0]), /^👋 Hi Mahesh! I’m \*SRU Buddy\*.*\n\nAbout CSE\.$/);
  await chat.say('hostel');
  assert.deepEqual(chat.asked.map((one) => one.message), ['My name is Mahesh', 'Cse', 'hostel']);
  assert.equal(new Set(chat.asked.map((one) => one.turn_key)).size, 3);
  for (const text of ['My name is Asha', 'call me Asha', 'నా పేరు ఆశ']) {
    const other = bot({recovery: {}});
    await other.say(text);
    assert.deepEqual(other.asked.map((one) => one.message), [text]);
  }
});

test('a chat goes on after the bridge loses its memory', async () => {
  const chat = bot({recovery: {has_resumable_conversation: true, conversation_id: 'conv-7', last_active_at: new Date().toISOString()}});
  await chat.say('hostel');
  assert.equal(chat.asked[0].conversation_id, 'conv-7');
});

test('an old button still works', async () => {
  const chat = bot({buddy: () => done('Placements are good.', {suggestions: ['View my scholarship details']})});
  const [message] = await chat.say('placements');
  const [button] = optionsOf(message);
  await chat.say('something else');
  chat.cache.entries.clear();
  await chat.tap(button);
  assert.deepEqual([chat.asked.at(-1).message, chat.asked.at(-1).source], ['View my scholarship details', 'button']);
  await chat.tap({id: 'sch:btech_cse', title: 'Scholarships'}); // from the earlier bot
  assert.deepEqual([chat.asked.at(-1).message, chat.asked.at(-1).source], ['Scholarships', 'typed']);
});

const number = () => named('Now your mobile number.', {cards: [contact(['phone'])]});

test('the name is given for the student, and the number with one tap', async () => {
  const chat = bot({buddy: (_, turn) => [
    done('Please tell me your name first.', {cards: [contact(['name', 'phone'])], suggestions: ['Not shown']}),
    number(),
    named('**₹3,40,000** a year'),
  ][turn - 1]});
  const [phone] = await chat.say('CSE fee');
  assert.deepEqual(optionsOf(phone).map((one) => one.title), ['Use 98765 43210']);
  assert.match(textOf(phone), /Saving your number does not request a callback/);
  await chat.tap(optionsOf(phone)[0]);
  assert.deepEqual(chat.asked.map((one) => one.message), ['CSE fee', 'My name is Mahesh', '9876543210']);
});

test('"ok" under the number button gives the number, and only there', async () => {
  const chat = bot({buddy: (_, turn) => (turn === 1 ? number() : named('Fine.'))});
  await chat.say('CSE fee');
  await chat.say('Ok 👍');
  await chat.say('Ok');
  assert.deepEqual(chat.asked.map((one) => one.message), ['CSE fee', '9876543210', 'Ok']);
  const other = bot({buddy: number});
  await other.say('CSE fee');
  await other.say('ok but why?');
  assert.equal(other.asked.at(-1).message, 'ok but why?');
});

test('a name SRU Buddy does not accept is asked for, once per tap', async () => {
  const chat = bot({buddy: () => done('What should I call you?', {cards: [contact(['name'])]})});
  const [message] = await chat.say('fee');
  assert.deepEqual(optionsOf(message).map((one) => one.title), ['Mahesh']);
  await chat.say('fee');
  assert.deepEqual(chat.asked.map((one) => one.message), ['fee', 'My name is Mahesh', 'fee']);
});

test('a name made of symbols and a foreign number are not offered', async () => {
  const chat = bot({
    env: {WHATSAPP_TEST_RECIPIENT: '447700900123'},
    buddy: () => done('Your name?', {cards: [contact(['name'])]}),
  });
  assert.equal(optionsOf((await chat.say('fee', {from: '447700900123', name: '🔥KING🔥'}))[0]).length, 0);
});

test('a question put aside for the name is answered', async () => {
  const held = (_, turn) => [
    done('I’ll answer that in a moment.', {cards: [contact(['name'], {held: true, prompt: 'What should I call you?'})]}),
    named('Nice to meet you, Mahesh. What else would you like to know?'),
    named('The library is open till 8 PM.'),
  ][turn - 1] || named('Fine.');
  const chat = bot({buddy: held});
  assert.equal(textOf((await chat.say('library timings'))[0]), 'Nice to meet you, Mahesh.\n\nThe library is open till 8 PM.');
  assert.deepEqual(chat.asked.map((one) => one.message), ['library timings', 'My name is Mahesh', 'library timings']);
  await chat.say('thanks');
  assert.equal(chat.asked.length, 4);

  const typed = bot({buddy: held}); // no usable WhatsApp name, so the student is asked
  assert.match(textOf((await typed.say('library timings', {name: '★'}))[0]), /in a moment\.\n\nWhat should I call you\?$/);
  assert.equal(textOf((await typed.say('Mahesh', {name: '★'}))[0]), 'Nice to meet you, Mahesh.\n\nThe library is open till 8 PM.');
  assert.deepEqual(typed.asked.map((one) => one.message), ['library timings', 'Mahesh', 'library timings']);
});

test('a call is requested only after the details were shown and confirmed', async () => {
  const chat = bot({buddy: () => done('Please confirm.', {cards: [offer({missing: ['name', 'phone'], phone_last4: null})]})});
  const [message] = await chat.say('call me back');
  assert.match(textOf(message), /Your name: \*Mahesh\*\nMobile number: \*98765 43210\*/);
  assert.deepEqual(optionsOf(message).map((one) => one.title), ['Request a call', 'Not now', 'Different number']);
  assert.ok(chat.asked.every((one) => !one.counsellor_update));
  await chat.tap(optionsOf(message)[0]);
  assert.deepEqual(chat.asked.at(-1).counsellor_update, {offer_id: 'offer1', consent: true, phone_last4: null, name: 'Mahesh', phone: '9876543210'});
});

test('the saved number is used unless the student types another', async () => {
  const chat = bot({buddy: () => done('I’ll check.', {cards: [offer({callback_only: false, question: 'Is there a gym?'})]})});
  const [message] = await chat.say('gym?');
  assert.match(textOf(message), /ending in 3210[^]*Your question: Is there a gym\?/);
  await chat.tap(optionsOf(message)[2]);
  assert.match(textOf((await chat.say('12345'))[0]), /valid 10-digit/);
  const [changed] = await chat.say('+91 87654 32109');
  assert.match(textOf(changed), /87654 32109/);
  assert.equal(chat.asked.length, 1);
  await chat.tap(optionsOf(changed)[0]);
  assert.deepEqual(chat.asked.at(-1).counsellor_update, {offer_id: 'offer1', consent: true, phone_last4: '3210', phone: '8765432109'});
});

test('"Not now" is kept in SRU Buddy, and a new question ends the offer', async () => {
  const chat = bot({buddy: () => done('Please confirm.', {cards: [offer({missing: ['name']})]})});
  const [message] = await chat.say('call me', {name: '★'});
  assert.match(textOf(message), /How can I address you\?/);
  await chat.say('what is the hostel fee?', {name: '★'});
  assert.equal(chat.asked.at(-1).message, 'what is the hostel fee?');
  assert.equal(textOf((await chat.tap(optionsOf(message)[0]))[0]), 'No call was requested.');
  assert.deepEqual(chat.other[0].body, {session_id: chat.asked[0].session_id, conversation_id: 'conv-1', offer_id: 'offer1'});
});

test('the home state is sent as a choice', async () => {
  const chat = bot({buddy: () => done('Happy to help.', {cards: [{type: 'home_state_form', description: 'Which state are you from?', options: [{code: 'TN', name: 'Tamil Nadu'}]}]})});
  const [message] = await chat.say('hostel');
  assert.match(textOf(message), /Which state are you from\?$/);
  await chat.tap(optionsOf(message)[0]);
  assert.deepEqual([chat.asked.at(-1).message, chat.asked.at(-1).home_state], ['My home state: Tamil Nadu', {choice: 'select', state_code: 'TN'}]);
});

test('messages sent in a burst are answered one by one, in order', async () => {
  let open = 0;
  const chat = bot({buddy: async (body) => {
    assert.equal(open++, 0);
    await new Promise((resolve) => setTimeout(resolve, 5));
    open -= 1;
    return done(`About ${body.message}`, {profile: {name: 'M'}});
  }});
  await Promise.all(['one', 'two', 'three'].map((text) => chat.post({type: 'text', text: {body: text}})));
  await chat.settle();
  assert.deepEqual(chat.sent.map((message) => textOf(message).match(/About \w+/)[0]), ['About one', 'About two', 'About three']);
  assert.deepEqual(chat.asked.map((one) => one.conversation_id), [null, 'conv-1', 'conv-1']);
});

test('a dropped connection is retried as the same message', async () => {
  const chat = bot({buddy: (_, turn) => {
    if (turn === 1) throw new TypeError('fetch failed');
    return turn === 2 ? new Response('busy', {status: 503}) : done('Here it is.');
  }});
  assert.match(textOf((await chat.say('fee'))[0]), /Here it is\.$/);
  assert.equal(chat.asked.length, 3);
  assert.equal(new Set(chat.asked.map((one) => one.turn_key)).size, 1);
});

test('the student always gets a reply, even when SRU Buddy is down or at a limit', async () => {
  const down = bot({buddy: () => new Response('', {status: 500})});
  assert.match(textOf((await down.say('fee'))[0]), /couldn’t get that answer just now/);
  const busy = bot({buddy: () => failed('Too many messages right now.')});
  assert.equal(textOf((await busy.say('fee'))[0]), 'Too many messages right now.');
});

test('a menu WhatsApp refuses is sent as text', async () => {
  const chat = bot({
    buddy: () => done('Next?', {suggestions: ['Placements', 'Hostel']}),
    graph: (body) => (body.type === 'interactive' ? Response.json({error: {code: 131009}}, {status: 400}) : null),
  });
  assert.match(textOf((await chat.say('hi')).at(-1)), /Next\?\n\n• Placements\n• Hostel$/);
});

test('the log says so when WhatsApp refuses a reply', async (context) => {
  const lines = [];
  context.mock.method(console, 'info', (line) => lines.push(line));
  await bot({graph: () => Response.json({error: {code: 131005}}, {status: 403})}).say('hi');
  assert.ok(lines.some((line) => line.includes('send_failed status=403 code=131005')));
  assert.ok(lines.some((line) => line.includes('not_answered kind=text messages=0/1')));
  assert.ok(!lines.some((line) => line.includes('] answered')));
});

test('voice notes and photos get a clear reply, reactions get none', async () => {
  const chat = bot();
  assert.match(textOf((await chat.say({type: 'audio', audio: {id: '1'}}))[0]), /voice notes/);
  assert.match(textOf((await chat.say({type: 'image', image: {id: '1'}}))[0]), /photos/);
  assert.equal((await chat.say({type: 'reaction', reaction: {emoji: '👍'}})).length, 0);
  assert.equal(chat.asked.length, 0);
  await chat.say({type: 'image', image: {id: '1', caption: 'Is this the hostel?'}});
  assert.equal(chat.asked[0].message, 'Is this the hostel?');
});

test('nothing readable about the student is kept or logged', async (context) => {
  const lines = [];
  context.mock.method(console, 'info', (line) => lines.push(line));
  const cache = memoryCache();
  const chat = bot({cache, buddy: () => done('Hello Mahesh', {cards: [offer(), {type: 'brand_new'}]})});
  await chat.say('my secret question');
  const kept = JSON.stringify([...cache.entries]) + lines.join();
  for (const private_ of [STUDENT, '9876543210', 'Mahesh', 'secret', 'conv-1', 'access-token']) assert.ok(!kept.includes(private_), private_);
  assert.ok(lines.some((line) => line.includes('card_not_shown type=brand_new')));
});
