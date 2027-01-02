import assert from 'node:assert/strict';
import test from 'node:test';
import {STUDENT, bot, done, failed, memoryCache, optionsOf, textOf} from './helpers.js';

const contact = (missing, more) => ({type: 'contact_details_form', missing, reason: 'fee', ...more});
const offer = (more) => ({type: 'counsellor_update', offer_id: 'offer1', callback_only: true, missing: [], phone_last4: '3210', ...more});

test('every message goes to SRU Buddy exactly as it was typed', async () => {
  const chat = bot();
  for (const text of ['Who teaches Csr?', 'hi there, hostel?', 'Ok']) assert.equal((await chat.say(text)).length, 1);
  assert.deepEqual(chat.asked.map((one) => [one.message, one.source]), [['Who teaches Csr?', 'typed'], ['hi there, hostel?', 'typed'], ['Ok', 'typed']]);
  assert.deepEqual(chat.asked.map((one) => one.conversation_id), [null, 'conv-1', 'conv-1']);
  assert.match(chat.asked[0].session_id, /^[\w-]{16,64}$/);
  assert.ok(chat.asked.every((one) => !JSON.stringify(one).includes(STUDENT)));
  assert.equal(new Set(chat.asked.map((one) => one.turn_key)).size, 3);
});

const named = (answer, more) => done(answer, {profile: {name: 'Mahesh'}, ...more});

const GUIDE = /^I’m \*SRU Buddy from SR University\*\.\n\n/;
const titles = (message) => optionsOf(message).map((one) => one.title);
const STARTERS = ['Explore programmes', 'Fees & scholarships', 'Placements'];

test('a first "hi" gets a short welcome and three places to start, without asking for anything', async () => {
  const chat = bot({recovery: {}});
  const [welcome] = await chat.say('Hi');
  assert.equal(textOf(welcome), 'Hi, I’m SRU Buddy from SR University.\n\nHow can I help you today?');
  assert.deepEqual(titles(welcome), STARTERS);
  assert.equal(chat.asked.length, 0); // none of this uses up SRU Buddy's model
  await chat.tap(optionsOf(welcome)[2]);
  assert.deepEqual([chat.asked[0].message, chat.asked[0].source], ['Tell me about placements at SRU', 'typed']);
});

test('a question is never held up by the welcome', async () => {
  for (const question of ['which companies come?', 'I want to know about hostel']) {
    const chat = bot({recovery: {}});
    await chat.say('Hi');
    assert.equal(textOf((await chat.say(question))[0]), 'Fine.');
    assert.deepEqual(chat.asked.map((one) => one.message), [question]);
  }
});

test('the welcome speaks the language it was greeted in', async () => {
  for (const [hello, welcome, first] of [['నమస్తే', /^నమస్తే, నేను SR University/, 'కోర్సులు'], ['नमस्ते', /^नमस्ते/, 'कोर्स']]) {
    const [message] = await bot({recovery: {}}).say(hello);
    assert.match(textOf(message), welcome);
    assert.equal(titles(message)[0], first);
  }
});

test('a first question is answered at once, with one line of introduction', async () => {
  const chat = bot({recovery: {}, buddy: () => done('Hello!\n\nThe hostel is here.')});
  const [first] = await chat.say('hostel details');
  assert.match(textOf(first), GUIDE);
  assert.equal(textOf(first).replace(GUIDE, ''), 'The hostel is here.');
  assert.equal(textOf((await chat.say('and the food?'))[0]), 'Hello!\n\nThe hostel is here.');
});

test('"hi" after a while picks up where the chat stopped, and in the middle of one it does not', async (context) => {
  context.mock.timers.enable({apis: ['Date'], now: 1_800_000_000_000});
  const chat = bot({recovery: {}});
  await chat.say('I want to join CSE');
  await chat.say('Mahesh');
  await chat.tap(optionsOf((await chat.say('check my scholarship'))[0])[0] || {id: 'j|marks', title: 'Check eligibility'});
  await chat.say('Hi');
  assert.equal(chat.asked.at(-1).message, 'Hi'); // SRU Buddy greets in its own way within a chat
  context.mock.timers.tick(13 * 3_600_000);
  const [back] = await chat.say('Hi');
  assert.equal(textOf(back), 'Welcome back, Mahesh. Last time, we were discussing CSE scholarships.\n\nWould you like to continue or explore something else?');
  assert.deepEqual(titles(back), ['Continue enquiry', 'Explore courses', 'Talk to counsellor']);
  const [next] = await chat.tap(optionsOf(back)[0]);
  assert.equal(textOf(next), 'Mahesh, could you share your Intermediate marks or percentage?');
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

test('the WhatsApp number is saved by itself and never asked for', async () => {
  const chat = bot();
  await chat.say('hostel?');
  await chat.say('and the food?');
  assert.deepEqual(chat.kept.map(({phone, lead}) => [phone, lead]), [['9876543210', undefined]]); // once, as a detail and not as a lead
  const asleep = bot({buddy: (_, turn) => (turn === 1 ? named('Now your mobile number.', {cards: [contact(['phone'])]}) : named('The fee is here.'))});
  assert.equal(textOf((await asleep.say('fees of every course?'))[0]), 'The fee is here.');
  assert.deepEqual(asleep.asked.map((one) => one.message), ['fees of every course?', '9876543210']);
});

test('only the name is asked for, once, and the question is then answered by itself', async () => {
  const form = (body, turn) => (turn === 1 ? done('Your name first.', {cards: [contact(['name'])], suggestions: ['Not shown']}) : named('The tuition is **₹1,70,000**.'));
  const chat = bot({buddy: form});
  const [name] = await chat.say('hostel room fee list?');
  assert.equal(textOf(name), 'Happy to help with that. May I know your name first?');
  assert.deepEqual(titles(name), ['Mahesh']);
  assert.ok(!chat.kept.some((one) => one.name)); // the WhatsApp name is offered and never simply taken
  assert.equal(textOf((await chat.tap(optionsOf(name)[0]))[0]), 'Nice to meet you, Mahesh.\n\nThe tuition is *₹1,70,000*.');
  assert.deepEqual(chat.asked.map((one) => [one.message, one.contact_action]), [['hostel room fee list?', undefined], ['Name saved', 'name_saved']]);
  const typed = bot({buddy: form});
  await typed.say('hostel room fee list?');
  assert.match(textOf((await typed.say('I am Ravi Kumar'))[0]), /^Nice to meet you, Ravi Kumar\./);
});

test('"why my name?", "skip" and "how do you have my number?" get a straight answer', async () => {
  const chat = bot({buddy: () => done('Your name first.', {cards: [contact(['name'])]})});
  await chat.say('hostel room fee list?');
  const [why] = await chat.say('Why do you need my name?');
  assert.match(textOf(why), /^Only so I can address you properly/);
  assert.deepEqual(titles(why), ['Mahesh']);
  const [skipped] = await chat.say('skip');
  assert.match(textOf(skipped), /^That’s fine\. You can still ask me about programmes/);
  assert.deepEqual(titles(skipped), ['Explore programmes', 'Placements']);
  assert.match(textOf((await chat.say('how did you get my number?'))[0]), /^WhatsApp shows us the number/);
  assert.equal(chat.asked.length, 1);
});

test('a name SRU Buddy does not accept is treated like any other message', async () => {
  const chat = bot({saves: (name) => (name === 'Website Visitor' ? name : null), buddy: () => done('What should I call you?', {cards: [contact(['name'])]})});
  await chat.say('hostel room fee list?');
  await chat.say('Somebody');
  assert.deepEqual(chat.asked.map((one) => one.message), ['hostel room fee list?', 'Somebody']);
});

test('a name made of symbols and a foreign number are not offered', async () => {
  const chat = bot({
    env: {WHATSAPP_TEST_RECIPIENT: '447700900123'},
    buddy: () => done('Your name?', {cards: [contact(['name'])]}),
  });
  assert.equal(optionsOf((await chat.say('fee', {from: '447700900123', name: '🔥KING🔥'}))[0]).length, 0);
});

test('a question SRU Buddy put aside for the name is asked again with it', async () => {
  const aside = () => done('I’ll answer that in a moment.', {cards: [contact(['name'], {held: true, prompt: 'What should I call you?'})]});
  const chat = bot({buddy: (_, turn) => (turn === 1 ? aside() : named('The library is open till 8 PM.'))});
  await chat.say('library timings', {name: '★'});
  assert.equal(textOf((await chat.say('Mahesh', {name: '★'}))[0]), 'Nice to meet you, Mahesh.\n\nThe library is open till 8 PM.');
  assert.deepEqual(chat.asked.map((one) => one.message), ['library timings', 'library timings']);
  assert.equal(new Set(chat.asked.map((one) => one.turn_key)).size, 2);
});

test('SRU Buddy’s own words ask for the name in a language the bridge has none for', async () => {
  const tamil = {language: 'ta', script: 'Taml'};
  const chat = bot({buddy: () => done('உங்கள் பெயர்?', {language: tamil, cards: [contact(['name'])]})});
  assert.equal(textOf((await chat.say('கட்டணம்?'))[0]), 'உங்கள் பெயர்?');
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
  assert.match(textOf((await chat.say('what else?')).at(-1)), /Next\?\n\n• Placements\n• Hostel$/);
});

test('the log says so when WhatsApp refuses a reply', async (context) => {
  const lines = [];
  context.mock.method(console, 'info', (line) => lines.push(line));
  const refusal = {code: 131005, message: '(#131005) Access denied', error_data: {details: `No access to +91 98765 43210 or ${STUDENT}`}};
  await bot({graph: () => Response.json({error: refusal}, {status: 403})}).say('what else?');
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
  assert.equal(textOf(answer), 'SRU has 150+ recruiters.\n\n*Placement highlights*\n• Top package: *₹51 LPA* (Microsoft, 2024)\n'
    + '• Engineering average: *₹8–10 LPA*\n• Job offers: *1,300+*\n\n*Top packages:* Microsoft, Amazon\n\nShall I show the training?');
  assert.equal((await chat.say('placements')).length, 1); // the same poster is not sent twice
  const more = bot({buddy: () => done('They recruit here.\n\nWhich branch? I can show it.', {cards: [card]})});
  assert.match(textOf((await more.say('placements'))[1]), /They recruit here\.\n\n\*Placement highlights\*[^]*\n\nWhich branch\? I can show it\.$/);
});

test('figures that SRU Buddy only draws as a card are written out', async () => {
  const ask = async (answer, card) => {
    const chat = bot({buddy: () => done(answer, {cards: [card]})});
    return {chat, reply: (await chat.say('question')).at(-1)};
  };
  const say = async (answer, card) => textOf((await ask(answer, card)).reply);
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
  const {chat, reply} = await ask('Here it is.', fee);
  assert.equal(textOf(reply), 'Here it is.\n\n*CSE, Year 1*\n\n*Semester 1: ₹1,92,500*\n\nStandard fee.');
  // What the fee is made of is one tap away
  const [button] = reply.interactive.action.buttons;
  assert.equal(button.reply.title, 'Fee breakup');
  assert.equal(textOf((await chat.tap(button.reply))[0]), '*Semester 1: ₹1,92,500*\n• Tuition: ₹1,70,000');
  assert.equal(chat.asked.length, 1);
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
  assert.match(textOf((await chat.say('STOP'))[0]), /You won’t get updates from SR University on WhatsApp/);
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
  const typed = ['What is in the hostel?', 'హాస్టల్ ఎలా ఉంటుంది?', 'హాస్టల్', 'wifi?', 'hostel lo food ela untundi?', 'कैंपस कहाँ है?'];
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
  const chat = bot({buddy: () => done('The library.', {cards: [], name_invitation: contact(['name'])})});
  await chat.say('library');
  await chat.say('events');
  assert.ok(!chat.kept.some((one) => one.name));
  assert.deepEqual(chat.asked.map((one) => one.message), ['library', 'Tell me about events']);
});
