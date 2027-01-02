import assert from 'node:assert/strict';
import test from 'node:test';
import {isSomeoneElse, isThanks, languageOf} from '../lib/input.js';
import {courseNames, marksFrom, wantOf} from '../lib/journey.js';
import {bot, done, optionsOf, textOf} from './helpers.js';

const titles = (message) => optionsOf(message).map((one) => one.title);
const fresh = (options) => bot({recovery: {}, ...options});

test('from "I want to join CSE" to the scholarship, one question at a time', async () => {
  const chat = fresh();
  await chat.say('Hi');
  const [choice] = await chat.say('I want to join CSE.');
  assert.equal(textOf(choice), 'Great choice! I can help you with *B.Tech Computer Science and Engineering* at SR University.\n\nBefore we continue, may I know your name?');
  const [offer] = await chat.say('Mahesh');
  assert.equal(textOf(offer), 'Nice to meet you, Mahesh.\n\nWould you like to check your scholarship eligibility for CSE?');
  assert.deepEqual(titles(offer), ['Check eligibility', 'Explore CSE', 'Maybe later']);
  const [marks] = await chat.say('Yes');
  assert.equal(textOf(marks), 'Mahesh, could you share your Intermediate marks or percentage?');
  const [result] = await chat.say('940 out of 1000');
  assert.match(textOf(result), /^With 94% in Intermediate, the merit scholarship for CSE is \*30% of tuition\*\.\n\n\*Semester 1: ₹1,41,500\*\n\*Semester 2: ₹1,21,500\*/);
  assert.doesNotMatch(textOf(result), /annual|year total|per year|date of birth/i);
  assert.deepEqual(titles(result), ['Fee breakup', 'How to apply', 'Other concessions']);
  assert.deepEqual(chat.estimates, [{program: 'btech_cse', percent: 94}]); // SRU Buddy's calculator, not one of ours
  // SRU Buddy hears of the marks afterwards, so that it never asks for them again. The student sees nothing of it.
  assert.deepEqual(chat.asked.map((one) => one.message), ['I am interested in B.Tech CSE', 'I got 94% in Intermediate and I am interested in B.Tech CSE.']);
});

test('a bare "CSE" is asked about once, and a clear choice is not', async () => {
  assert.match(textOf((await fresh().say('cse'))[0]), /Are you interested in \*B\.Tech Computer Science and Engineering\*\?/);
  assert.doesNotMatch(textOf((await fresh().say('I want to study computer science'))[0]), /Are you interested/);
});

test('what the student has said already is not asked for', async () => {
  const chat = fresh();
  await chat.say('I got 92% and want to join CSE');
  assert.match(textOf((await chat.say('Mahesh'))[0]), /With 92% in Intermediate/);
  const known = fresh();
  await known.say('I want to join CSE');
  await known.say('Mahesh');
  assert.match(textOf((await known.say('my scholarship'))[0]), /^Mahesh, could you share your Intermediate marks/);
  assert.equal(known.kept.filter((one) => one.name === 'Mahesh').length, 1);
});

test('a student SRU Buddy already knows is not asked for the name again', async () => {
  const chat = bot({recovery: {has_resumable_conversation: true}, known: {name: 'Mahesh', phone: '9876543210'}});
  assert.equal(textOf((await chat.say('I want to join CSE'))[0]), '*B.Tech Computer Science and Engineering* is a great choice, Mahesh.\n\nWould you like to check your scholarship eligibility?');
  assert.equal(chat.kept.filter((one) => one.name === 'Mahesh').length, 0);
});

test('"my name is …" is taken at any time, and "faculty of CSE" is a question', async () => {
  const chat = fresh();
  assert.match(textOf((await chat.say('my name is Asha'))[0]), /Nice to meet you, Asha\./);
  await chat.say('faculty of CSE');
  assert.equal(chat.asked.at(-1).message, 'faculty of CSE');
});

test('another question in between is answered, and the steps go on afterwards', async () => {
  const chat = fresh();
  for (const text of ['I want to join CSE', 'Mahesh', 'yes']) await chat.say(text);
  assert.equal(textOf((await chat.say('Is the hostel good?'))[0]), 'Fine.');
  assert.match(textOf((await chat.say('92%'))[0]), /^With 92% in Intermediate/);
});

test('fees come by semester, after the name, and lead to the scholarship', async () => {
  const chat = fresh();
  assert.match(textOf((await chat.say('CSE fee'))[0]), /Happy to help with that\. May I know your name first\?$/);
  const [fees] = await chat.say('Kiran');
  assert.match(textOf(fees), /^Nice to meet you, Kiran\.\n\nSemester fees for \*B\.Tech Computer Science and Engineering\*, 2027-28:\n\n\*Semester 1: ₹1,41,500\*/);
  assert.deepEqual(titles(fees), ['Fee breakup', 'Check eligibility', 'Explore CSE']);
});

test('a postgraduate programme asks for the degree, and CBSE marks go to the calculator as such', async () => {
  const mba = fresh();
  await mba.say('I want to join MBA');
  await mba.say('Asha');
  assert.match(textOf((await mba.say('yes'))[0]), /your degree percentage\?$/);
  const cbse = fresh();
  for (const text of ['I want to join CSE', 'Asha', 'yes', '91% in CBSE']) await cbse.say(text);
  assert.deepEqual(cbse.estimates, [{program: 'btech_cse', percent: 91, board: 'cbse'}]);
});

test('marks that cannot be right are questioned, and no scholarship is said plainly', async () => {
  const chat = fresh();
  for (const text of ['I want to join CSE', 'Asha', 'yes']) await chat.say(text);
  assert.match(textOf((await chat.say('1200/1000'))[0]), /higher than the total/);
  assert.match(textOf((await chat.say('9.2 cgpa'))[0]), /You can send a percentage/);
  assert.match(textOf((await chat.say('results not out yet'))[0]), /send me that percentage/);
  assert.match(textOf((await chat.say('52'))[0]), /^With 52% in Intermediate, there is no merit scholarship for CSE\. It starts at 60%\./);
});

test('updates are only sent to someone who said yes, and STOP ends them', async () => {
  const chat = fresh();
  for (const text of ['I want to join CSE', 'Asha']) await chat.say(text);
  const [ask] = await chat.say('maybe later');
  assert.match(textOf(ask), /^No problem, Asha\.[^]*May SR University send you admission updates on WhatsApp\?/);
  assert.ok(!chat.kept.some((one) => one.lead));
  await chat.tap(optionsOf(ask)[0]);
  assert.deepEqual(chat.kept.at(-1).lead.consent, true);
  assert.match(textOf((await chat.say('STOP'))[0]), /You won’t get updates/);
  const no = fresh();
  for (const text of ['I want to join CSE', 'Asha', 'maybe later', 'no']) await no.say(text);
  assert.ok(!no.kept.some((one) => one.lead));
  await no.say('thanks');
  assert.ok(!textOf(no.sent.at(-1)).includes('updates')); // asked once, not every time
});

test('a phone that changed hands starts with a clean page', async () => {
  const chat = fresh();
  for (const text of ['I want to join CSE', 'Mahesh']) await chat.say(text);
  assert.match(textOf((await chat.say("I'm not Mahesh"))[0]), /^Thanks for telling me\. I’ve cleared the earlier details\./);
  assert.match(textOf((await chat.say('Ravi'))[0]), /^Nice to meet you, Ravi\./);
});

test('someone who is upset is met with an apology and a person to talk to', async () => {
  const chat = bot({buddy: () => done('Here is the detail.')});
  const [reply] = await chat.say('useless, same answer again and again');
  assert.match(textOf(reply), /^I’m sorry about that\. Let me help\.\n\nHere is the detail\.$/);
  assert.deepEqual(titles(reply), ['Talk to counsellor']);
});

test('the steps speak the student’s language from the first message', async () => {
  assert.match(textOf((await fresh().say('computer science lo join avvali'))[0]), /Manchi choice!/);
  assert.match(textOf((await fresh().say('mujhe cse lena hai'))[0]), /Badhiya choice!/);
  const telugu = {language: 'te', script: 'Latn'};
  assert.deepEqual(languageOf('CSE fee entha?'), telugu);
  assert.deepEqual(languageOf('I want to know the fee'), {language: 'en', script: 'Latn'});
  assert.equal(languageOf('CSE'), null);
});

test('marks are read the way students write them', () => {
  const asked = {asked: true};
  for (const [text, percent] of [['92%', 92], ['92.5 percent', 92.5], ['940/1000', 94], ['563 out of 600', 93.83], ['940', 94], ['I got 940 marks', 94], ['percentage 88', 88], ['1000 ki 940', 94]]) {
    assert.equal(marksFrom(text, asked)?.percent, percent, text);
  }
  for (const text of ['hostel', '9876543210 is my number', 'what about 2027']) assert.ok(!marksFrom(text, asked)?.percent, text);
  assert.equal(marksFrom('room 104'), null);
});

test('only a course, a fee or a scholarship starts the steps', () => {
  const wants = {
    'I want to join CSE': 'join', CSE: 'bare', 'b.tech cse': 'bare', 'CSE fee': 'fees', 'CSE fee entha?': 'fees', 'check my scholarship': 'scholarship',
    'What is CSE?': null, 'CSE placements': null, 'hostel fee': null, 'CSE fee for 4 years': null, 'How many seats in CSE?': null,
    'tell me about scholarships': null, 'sports scholarship': null, 'difference between CSE and ECE': null, 'I want to talk to a counsellor': null,
  };
  for (const [text, want] of Object.entries(wants)) assert.equal(wantOf(text), want, text);
});

test('names, thanks and course names', () => {
  assert.ok(isSomeoneElse('I am not Mahesh', 'Mahesh Kumar'));
  assert.ok(isSomeoneElse('wrong person', 'Mahesh'));
  assert.ok(!isSomeoneElse('I am not sure', 'Mahesh'));
  assert.ok(!isSomeoneElse('not interested', 'Mahesh'));
  assert.ok(isThanks('ok thank you') && !isThanks('ok') && !isThanks('thanks, what about hostel?'));
  assert.deepEqual(courseNames('B.Tech Computer Science & Engineering (CSE)'), {name: 'B.Tech Computer Science and Engineering', course: 'CSE', ask: 'B.Tech CSE'});
});
