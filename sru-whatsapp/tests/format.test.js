import assert from 'node:assert/strict';
import test from 'node:test';
import {brief} from '../lib/brief.js';
import {cardOptions, cardText, isUnknown} from '../lib/cards.js';
import {split, toWhatsApp} from '../lib/format.js';
import {compose, openMenu} from '../lib/menu.js';
import {strings} from '../lib/strings.js';
import {optionsOf, textOf} from './helpers.js';

const words = strings();
const option = (label, more) => ({label, id: `t|${label}`, ...more});

test('Markdown becomes WhatsApp formatting', () => {
  const cases = [
    ['Tuition is **₹3,40,000** a year', 'Tuition is *₹3,40,000* a year'],
    ['Semester 1 · ~~₹1,70,000~~ **₹1,19,000**', 'Semester 1 · ~₹1,70,000~ *₹1,19,000*'],
    ['### **Fees**\n- **Tuition:** ₹1\n* Exam: ₹2', '*Fees*\n• *Tuition:* ₹1\n• Exam: ₹2'],
    ['This is *important*.', 'This is _important_.'],
    ['[Apply here](https://admission.sru.edu.in/)', 'Apply here: https://admission.sru.edu.in/'],
    ['[sru.edu.in](https://sru.edu.in/)', 'https://sru.edu.in/'],
    ['See [the tour](/campus-tour) ![Campus](/campus.png)', 'See the tour'],
    ['One<br>two\n\n---\n\nthree &amp; four', 'One\ntwo\n\nthree & four'],
    ['Marks below 50% < 55%', 'Marks below 50% < 55%'],
    ['https://sru.edu.in/a_b_c/d*e', 'https://sru.edu.in/a_b_c/d*e'],
    ['Open till 8 PM [f.library.hours | Library | source: Profile 2025]', 'Open till 8 PM'],
  ];
  for (const [markdown, expected] of cases) assert.equal(toWhatsApp(markdown), expected);
});

test('tables become readable lines', () => {
  assert.equal(toWhatsApp('| Room | Fee |\n|---|---|\n| AC | **₹1** |\n| Non-AC | ₹2 |'), '• *AC*: *₹1*\n• *Non-AC*: ₹2');
  assert.equal(toWhatsApp('| Course | Years | Fee |\n|---|---|---|\n| **CSE** | 4 | ₹1 |'), '• *CSE*: Years: 4 · Fee: ₹1');
});

test('long text is split without losing words', () => {
  const text = Array.from({length: 900}, (_, index) => `word${index}`).join(' ');
  const parts = split(text);
  assert.ok(parts.length > 1 && parts.every((part) => part.length <= 4096));
  assert.equal(parts.join(' '), text);
});

test('a few short options are buttons, and keep their full meaning', () => {
  const [message] = compose('Next?', [option('Calculate my scholarship for B.Tech CSE'), option('View payment schedule')], words, {});
  assert.deepEqual(optionsOf(message), [
    {id: 't|Calculate my scholarship for B.Tech CSE', title: 'Check scholarship'},
    {id: 't|View payment schedule', title: 'Payment schedule'},
  ]);
});

test('a price is never cut off a button', () => {
  const [message] = compose('Room?', [option('Non-AC 4-sharing (₹1,20,000)'), option('No hostel')], words, {});
  assert.equal(message.interactive.type, 'list');
  assert.equal(optionsOf(message)[0].description, 'Non-AC 4-sharing (₹1,20,000)');
});

test('more than ten options continue in another menu', () => {
  const state = {};
  const [first] = compose('Pick', Array.from({length: 24}, (_, index) => option(`Course ${index}`)), words, state);
  assert.equal(optionsOf(first).length, 10);
  const open = (row) => openMenu(state.menus[row.id.split('|')[1]], words, state)[0];
  const second = open(optionsOf(first)[9]);
  const third = open(optionsOf(second)[9]);
  assert.equal(optionsOf(second)[0].title, 'Course 9');
  assert.equal(optionsOf(third).at(-1).title, 'Course 23');
});

test('long answers keep their options on the last message', () => {
  const messages = compose(`${'Fact. '.repeat(300)}\n\nWould you like more?`, [option('Yes')], words, {});
  assert.equal(messages.length, 2);
  assert.equal(textOf(messages[1]), 'Would you like more?');
});

test('every fixed button label fits WhatsApp in every language', () => {
  for (const language of ['en', 'te', 'hi', 'ta']) {
    for (const script of ['Latn', 'Telu', 'Deva', 'Taml']) {
      const own = strings({language, script});
      for (const key of ['request', 'dismiss', 'change', 'choose', 'more', 'later']) assert.ok(own[key].length <= 20, `${language} ${key}`);
    }
  }
});

test('fee cards show the semester split SRU Buddy calculated', () => {
  const card = {type: 'fee_summary', data: {payable_confirmed: '₹2,63,000', semesters: [
    {semester: 1, total: '₹1,41,500', items: [{item: 'Tuition', amount: '₹1,19,000'}]}, {semester: 2, total: '₹1,21,500', items: []},
  ]}};
  assert.deepEqual(brief(toWhatsApp(cardText(card, 'In all ₹2,63,000'))), {now: '*Semester 1: ₹1,41,500*\n*Semester 2: ₹1,21,500*', rest: '*Semester 1: ₹1,41,500*\n• Tuition: ₹1,19,000', label: 'feeBreakup'});
  assert.ok(!cardText(card, '').includes('2,63,000')); // semester fees only, never a yearly total
});

test('syllabus, event and fee chart cards become text', () => {
  const show = (card, answer = '') => toWhatsApp(cardText(card, answer));
  assert.equal(show({type: 'curriculum', title: 'B.Tech CSE', structure: [
    {category: 'Program Core (PC)', credits: '52 Credits', courses: ['Algorithms', 'Networks']}, {category: 'Projects', courses: ['Capstone']},
  ]}), '*B.Tech CSE*\n\n*Program Core · 52 Credits*\nAlgorithms, Networks\n\n*Projects*\nCapstone');
  const events = {type: 'event_highlights', items: [
    {title: 'Sparkrill', when: 'March', summary: 'Cultural fest', video_url: 'https://youtu.be/1'}, {title: 'Lumina'},
  ]};
  assert.equal(show(events), '*Sparkrill* · March\nCultural fest\n▶️ https://youtu.be/1\n\n*Lumina*');
  assert.equal(show(events, 'Lumina is the hostel night.').includes('Lumina'), false);
  assert.equal(show({type: 'fee_plan', data: {share_text: 'Fee chart\n- Tuition: ₹1'}}), 'Fee chart\n• Tuition: ₹1');
  for (const type of ['curriculum', 'event_highlights', 'fee_plan']) {
    assert.equal(isUnknown({type}), false);
    assert.equal(show({type}), '');
  }
});

test('links already in the answer are not repeated', () => {
  const card = {type: 'get_contact_and_apply_links', data: {apply_online: 'https://admission.sru.edu.in/', phone: '833 100 3030'}};
  assert.equal(cardText(card, 'Apply at https://admission.sru.edu.in/ or call 833 100 3030.'), '');
});

test('choices send SRU Buddy its own wording', () => {
  const concessions = cardOptions({type: 'get_special_concessions', data: {groups: [
    {title: 'Your state', hint: 'Other states', items: [{category: 'Girl students', per_year: '₹15,000'}]},
  ]}}, words);
  assert.equal(concessions[0].options[0].id, 't|Apply the "Girl students" concession to my fee');
  assert.equal(concessions.at(-1).id, 't|None of these apply');
  const states = cardOptions({type: 'home_state_form', options: [{code: 'AP', name: 'Andhra Pradesh'}, {code: 'TG', name: 'Telangana'}]}, words);
  assert.deepEqual(states.map((one) => one.id), ['h|TG|Telangana', 'h|AP|Andhra Pradesh', 'h||']);
});

test('a new card type is noticed', () => {
  assert.ok(isUnknown({type: 'something_new'}));
  assert.ok(!isUnknown({type: 'campus_tour'}));
});
