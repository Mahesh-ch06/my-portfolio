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

const GUIDE = /^👋 I’m \*SRU Buddy from SR University\*, your AI-powered university guide\.\n\n/;

test('a first "hi" gets the welcome, the name and three places to start', async () => {
  const chat = bot({recovery: {}});
  const [welcome] = await chat.say('Hi');
  assert.match(textOf(welcome), /^Hi! 👋 Welcome to SR University\.\n\nI’m \*SRU Buddy from SR University\*.*\n\nHow can I address you\?$/s);
  assert.deepEqual(optionsOf(welcome).map((one) => one.title), ['Mahesh']);
  const [met] = await chat.tap(optionsOf(welcome)[0]);
  assert.equal(textOf(met), 'Nice to meet you, Mahesh! How can I help you today?');
  assert.deepEqual(optionsOf(met).map((one) => one.title), ['Explore programmes', 'Fees & scholarships', 'Placements']);
  assert.equal(chat.asked.length, 0); // none of this uses up SRU Buddy's model
  await chat.tap(optionsOf(met)[2]);
  assert.deepEqual([chat.asked[0].message, chat.asked[0].source], ['Tell me about placements at SRU', 'typed']);
  assert.equal(textOf((await chat.say('Hi'))[0]), 'Fine.');
});

test('the welcome takes a typed name, and never stands in the way of a question', async () => {
  const typed = bot({recovery: {}});
  await typed.say('hello', {name: '★'});
  assert.match(textOf((await typed.say('my name is Ravi', {name: '★'}))[0]), /^Nice to meet you, Ravi!/);
  for (const question of ['CSE fee entha?', 'placements', 'I want to know about hostel']) {
    const chat = bot({recovery: {}});
    await chat.say('Hi');
    assert.equal(textOf((await chat.say(question))[0]), 'Fine.');
    assert.deepEqual(chat.asked.map((one) => one.message), [question]);
  }
  const refused = bot({recovery: {}, saves: () => null}); // SRU Buddy says it isn't a name
  await refused.say('Hi');
  await refused.say('Something');
  assert.deepEqual(refused.asked.map((one) => one.message), ['Something']);
});

test('the welcome speaks the language it was greeted in', async () => {
  for (const [hello, welcome, first] of [['నమస్తే', /స్వాగతం/, 'కోర్సులు'], ['नमस्ते', /स्वागत/, 'कोर्स']]) {
    const chat = bot({recovery: {}});
    const [message] = await chat.say(hello);
    assert.match(textOf(message), welcome);
    assert.equal(optionsOf((await chat.tap(optionsOf(message)[0]))[0])[0].title, first);
  }
});

test('a first question is answered at once, with one line of introduction', async () => {
  const chat = bot({recovery: {}, buddy: () => done('Hello!\n\nThe fee is here.')});
  const [first] = await chat.say('CSE fee');
  assert.match(textOf(first), GUIDE);
  assert.equal(textOf(first).replace(GUIDE, ''), 'The fee is here.');
  assert.equal(textOf((await chat.say('and ECE?'))[0]), 'Hello!\n\nThe fee is here.');
  const known = bot({recovery: {has_resumable_conversation: true, conversation_id: 'old', last_active_at: '2020-01-01T00:00:00Z'}});
  assert.equal(textOf((await known.say('Hi'))[0]), 'Fine.');
  assert.equal(known.asked[0].conversation_id, null);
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
  assert.deepEqual(chat.asked.map((one) => [one.message, one.contact_action]), [
    ['CSE fee', undefined], ['Name saved', 'name_saved'], ['9876543210', undefined],
  ]);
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

test('a name SRU Buddy does not accept is asked for', async () => {
  const chat = bot({saves: () => null, buddy: () => done('What should I call you?', {cards: [contact(['name'])]})});
  const [message] = await chat.say('fee');
  assert.deepEqual(optionsOf(message).map((one) => one.title), ['Mahesh']);
  await chat.say('fee');
  assert.deepEqual(chat.asked.map((one) => one.message), ['fee', 'fee']);
});

test('a name made of symbols and a foreign number are not offered', async () => {
  const chat = bot({
    env: {WHATSAPP_TEST_RECIPIENT: '447700900123'},
    buddy: () => done('Your name?', {cards: [contact(['name'])]}),
  });
  assert.equal(optionsOf((await chat.say('fee', {from: '447700900123', name: '🔥KING🔥'}))[0]).length, 0);
});

test('a question put aside for the name is answered', async () => {
  const aside = () => done('I’ll answer that in a moment.', {cards: [contact(['name'], {held: true, prompt: 'What should I call you?'})]});
  const chat = bot({buddy: (_, turn) => (turn === 1 ? aside() : named('The library is open till 8 PM.'))});
  assert.equal(textOf((await chat.say('library timings'))[0]), 'The library is open till 8 PM.');
  assert.deepEqual(chat.asked.map((one) => one.message), ['library timings', 'library timings']);
  assert.equal(new Set(chat.asked.map((one) => one.turn_key)).size, 2);

  const typed = bot({buddy: (_, turn) => [ // no usable WhatsApp name, so the student is asked
    aside(), named('Nice to meet you, Mahesh. What else would you like to know?'), named('The library is open till 8 PM.'),
  ][turn - 1]});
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
  let most = 0;
  const chat = bot({buddy: async (body) => {
    most = Math.max(most, open += 1);
    await new Promise((resolve) => setTimeout(resolve, 5));
    open -= 1;
    return done(`About ${body.message}`, {profile: {name: 'M'}});
  }});
  await Promise.all(['one', 'two', 'three'].map((text) => chat.post({type: 'text', text: {body: text}})));
  await chat.settle();
  assert.deepEqual(chat.sent.map((message) => textOf(message).match(/About \w+/)[0]), ['About one', 'About two', 'About three']);
  assert.equal(most, 1);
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
  const refusal = {code: 131005, message: '(#131005) Access denied', error_data: {details: `No access to +91 98765 43210 or ${STUDENT}`}};
  await bot({graph: () => Response.json({error: refusal}, {status: 403})}).say('hi');
  assert.ok(lines.some((line) => /send_failed ref=\w+ status=403 code=131005 reason=No_access_to_…or_…$/.test(line)));
  assert.ok(lines.some((line) => /not_submitted ref=\w+ messages=0\/1/.test(line)));
  assert.ok(!lines.some((line) => line.includes('] submitted')));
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

test('placements show the website\'s figures and poster, above the next question', async () => {
  const card = {
    type: 'campus_guide', topic: 'placements', poster: {image_url: '/placements.png'},
    highlights: {highest: '₹51 LPA', average: '₹8–10 LPA', offers: '1,300+', recruiters: '150+', years: [{year: '2024', company: 'Microsoft', package: '₹51 LPA'}]},
    groups: [{label: 'Top Packages', items: ['Microsoft', 'Amazon']}],
  };
  const chat = bot({buddy: () => done('SRU has 150+ recruiters.\n\nShall I show the training?', {cards: [card], suggestions: ['Training']})});
  const [poster, answer] = await chat.say('placements');
  assert.equal(poster.image.link, 'https://srubuddy.in/placements.png');
  assert.equal(textOf(answer), 'SRU has 150+ recruiters.\n\n*Placement highlights*\n• Highest recorded package: *₹51 LPA* (Microsoft, 2024)\n'
    + '• Average engineering package: *₹8–10 LPA*\n• Job offers: *1,300+*\n\n*Top packages:* Microsoft, Amazon\n\nShall I show the training?');
  assert.equal((await chat.say('placements')).length, 1); // the same poster is not sent twice
  const more = bot({buddy: () => done('They recruit here.\n\nWhich branch? I can show it.', {cards: [card]})});
  assert.match(textOf((await more.say('placements'))[1]), /They recruit here\.\n\n\*Placement highlights\*[^]*\n\nWhich branch\? I can show it\.$/);
});

test('figures that SRU Buddy only draws as a card are written out', async () => {
  const say = async (answer, card) => textOf((await bot({buddy: () => done(answer, {cards: [card]})}).say('question')).at(-1));
  const years = [{year: '2026', company: 'ServiceNow', package: '₹49.30 LPA'}, {year: '2025', company: 'Amazon', package: '₹46.38 LPA'}];
  assert.equal(await say('It changed each year.\n\nCompare it?', {type: 'campus_guide', topic: 'placements', highlights: {years}, groups: []}),
    'It changed each year.\n\n*Placement highlights*\n• 2026: *₹49.30 LPA* (ServiceNow)\n• 2025: *₹46.38 LPA* (Amazon)\n\nCompare it?');
  const groups = [{label: 'Top Packages', items: ['Microsoft', 'Amazon']}];
  assert.equal(await say('Many companies recruit here.', {type: 'campus_guide', topic: 'placements', groups}),
    'Many companies recruit here.\n\n*Top packages:* Microsoft, Amazon');
  assert.equal(await say('Rooms have Wi-Fi.', {type: 'campus_guide', topic: 'hostel', groups}), 'Rooms have Wi-Fi.');
  const fee = {
    type: 'fee_breakdown', title: 'CSE, Year 1', first_year_total: '₹3,65,000', scholarship_note: 'Standard fee.',
    semesters: [{semester: 1, total: '₹1,92,500', items: [{item: 'Tuition', amount: '₹1,70,000'}]}],
    items: [{category: 'Semester 1: Tuition', amount: '₹1,70,000', frequency: 'Semester 1'}],
  };
  assert.equal(await say('Here it is.', fee),
    'Here it is.\n\n*CSE, Year 1*\n\n*Semester 1 · ₹1,92,500*\n• Tuition: ₹1,70,000\n\n*First-year total: ₹3,65,000*\n\nStandard fee.');
});

test('a page opens from a link button, or from the text when there are other buttons', async () => {
  const visit = {type: 'campus_visit_contact', phone: '833 100 4040', visit_page: 'https://sru.edu.in/visit-us'};
  const [button] = await bot({buddy: () => done('Come and see us.', {cards: [visit]})}).say('visit');
  assert.deepEqual(button.interactive.action, {name: 'cta_url', parameters: {display_text: 'Plan a visit', url: 'https://sru.edu.in/visit-us'}});
  assert.equal(textOf(button), 'Come and see us.\n\nCampus visits: 833 100 4040');
  const [both] = await bot({buddy: () => done('Come and see us.', {cards: [visit], suggestions: ['Transport']})}).say('visit');
  assert.match(textOf(both), /https:\/\/sru\.edu\.in\/visit-us$/);
  const unsafe = {...visit, visit_page: 'javascript:alert(1)'};
  assert.equal((await bot({buddy: () => done('Hi.', {cards: [unsafe]})}).say('visit'))[0].type, 'text');
});

test('the student hears whether a counsellor took the call', async () => {
  const live = {type: 'counsellor_connect', data: {request_id: 'ab12', status: 'waiting', wait_seconds: 30, phone_last4: '3210'}};
  const say = async (...calls) => textOf((await bot({calls, buddy: () => done('Connecting you…', {cards: [live]})}).say('talk to a counsellor')).at(-1));
  assert.equal(await say({status: 'waiting'}, {status: 'accepted', counsellor: 'Anita', phone_last4: '3210'}), 'Anita, a counsellor, will call you now on the number ending in 3210.');
  assert.match(await say({status: 'busy', phone_last4: '3210'}), /call you back on the number ending in 3210/);
  assert.match(await say(), /^Connecting you…/); // no news is not invented
});

test('"stop" ends the chat without asking SRU Buddy, and "bus stop" does not', async () => {
  const chat = bot();
  assert.match(textOf((await chat.say('STOP'))[0]), /I only write when you send a message/);
  await chat.say('where is the bus stop');
  assert.equal(chat.asked.length, 1);
});

test('one student cannot use up the limit for everyone', async () => {
  const chat = bot();
  for (let count = 0; count < 60; count += 1) await chat.say('again');
  assert.match(textOf((await chat.say('again'))[0]), /short break/);
  assert.equal((await chat.say('again')).length, 0);
  assert.equal(chat.asked.length, 60);
});

test('two students never share anything', async () => {
  const cache = memoryCache();
  const chat = bot({cache, env: {WHATSAPP_AUDIENCE: 'everyone'}, buddy: (body) => done(`For ${body.session_id}`, {conversation_id: body.session_id})});
  const people = ['919876543210', '919876543211'];
  await Promise.all(people.flatMap((from) => ['one', 'two'].map((text) => chat.post({type: 'text', text: {body: text}}, {from}))));
  await chat.settle();
  for (const from of people) {
    const session = new Set(chat.sent.filter((one) => one.to === from).map((one) => textOf(one).match(/wa_\S+/)[0]));
    assert.equal(session.size, 1);
  }
  assert.equal(new Set(chat.asked.map((one) => one.session_id)).size, 2);
  assert.equal(chat.asked.filter((one) => one.conversation_id && one.conversation_id !== 'conv-1' && one.conversation_id !== one.session_id).length, 0);
});

test('SRU Buddy is told when the student changes to another script, and only then', async () => {
  const chat = bot();
  const typed = ['What is the CSE fee?', 'CSE ఫీజు ఎంత?', 'హాస్టల్', 'CSE', 'CSE fee entha andi?', 'कैंपस कहाँ है?'];
  for (const text of typed) await chat.say(text);
  assert.deepEqual(chat.scripts, ['Telu', 'Latn', 'Deva']);
  assert.deepEqual(chat.asked.map((one) => one.message), typed);
});

test('a call is asked for by a typed "yes" to the details shown, and not by "ok"', async () => {
  const chat = bot({buddy: (body) => done(body.counsellor_update ? 'Requested.' : 'Tap **Confirm request**.', {cards: body.counsellor_update ? [] : [offer()]})});
  assert.match(textOf((await chat.say('refund policy'))[0]), /Tap \*Request a call\*/);
  await chat.say('ok');
  assert.ok(!chat.asked.at(-1).counsellor_update);
  await chat.say('Yes please');
  assert.equal(chat.asked.at(-1).counsellor_update.consent, true);
  await chat.say('yes'); // nothing is on screen to agree to
  assert.ok(!chat.asked.at(-1).counsellor_update);
  await chat.say('not now');
  assert.equal(chat.other.at(-1).offer_id ?? chat.other.at(-1).body?.offer_id, 'offer1');
});

test('a topic typed under "what should I call you?" is not taken for a name', async () => {
  const saved = [];
  const chat = bot({saves: (name) => saved.push(name) && name, buddy: () => done('The library.', {cards: [], name_invitation: contact(['name'])})});
  await chat.say('library');
  await chat.say('events');
  assert.deepEqual(saved, ['Mahesh']);
  assert.deepEqual(chat.asked.map((one) => one.message), ['library', 'Name saved', 'events']);
});
