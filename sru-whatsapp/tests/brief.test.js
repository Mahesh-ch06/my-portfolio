import assert from 'node:assert/strict';
import test from 'node:test';
import {brief, details, linesOf, MOST_LINES} from '../lib/brief.js';
import {bot, done, textOf} from './helpers.js';

const words = (text) => text.replace(/[*•_…\d.)]/g, ' ').split(/\s+/).filter(Boolean);
const everything = (text) => {
  const pages = [];
  for (let rest = text; rest && pages.length < 20;) {
    const page = brief(rest);
    pages.push(page.now);
    rest = page.rest;
  }
  return pages;
};

test('the limit is 9 lines on a phone, and a short answer stays as it is', () => {
  assert.equal(MOST_LINES, 9);
  assert.equal(linesOf('*Library*\n\n• Weekdays: 8 to 8'), 2);
  assert.equal(linesOf('a'.repeat(41)), 2);
  assert.deepEqual(brief('The gym is beside Block 1.\n\nDo you play a sport?'), {now: 'The gym is beside Block 1.\n\nDo you play a sport?', rest: '', label: 'moreDetails'});
});

test('a long answer is paged without losing a word, and its question stays on the first page', () => {
  const list = `*Clubs at SRU*\n${Array.from({length: 14}, (_, index) => `• Club number ${'abcdefghijklmn'[index]}`).join('\n')}`;
  const prose = 'SRU offers buses in the region every day of the week. Timings are confirmed by the transport office when you join. Dr. Ravi Kumar leads the office with a small team. Call them for the routes and the charges that apply to you this year.';
  const text = `${prose}\n\n${list}\n\nWhich one would you like to join?`;
  const pages = everything(text);
  assert.ok(pages.length >= 2 && pages.every((page) => linesOf(page) <= MOST_LINES), JSON.stringify(pages.map(linesOf)));
  assert.match(pages[0], /Which one would you like to join\?$/);
  const seen = new Set(words(pages.join(' ')));
  assert.deepEqual(words(text).filter((word) => !seen.has(word)), []);
});

test('steps that are too long are named first and explained behind the button', () => {
  const steps = ['Register online', 'Complete the application', 'Submit scores', 'Confirm the seat']
    .map((name, index) => `${index + 1}. *${name}:* this part explains what has to be done here, with every document that is needed`).join('\n');
  const {now, rest} = brief(steps);
  assert.equal(now, '1. *Register online*\n2. *Complete the application*\n3. *Submit scores*\n4. *Confirm the seat*');
  assert.match(rest, /every document/);
  const prices = steps.replaceAll('explains', 'costs ₹500 and explains');
  assert.match(brief(prices).now, /₹500/); // a price is never hidden this way
});

test('a remark about a figure stays beside the figure', () => {
  const text = `*Placements*\n${Array.from({length: 9}, (_, index) => `• Figure ${index}: 10`).join('\n')}\n\n_Internships included._`;
  assert.match(brief(text).now, /_Internships included\._$/);
});

test('parts marked as details always wait behind their own button', () => {
  assert.deepEqual(brief(`*Semester 1: ₹1*\n\n${details('• Tuition: ₹1', 'feeBreakup')}`), {now: '*Semester 1: ₹1*', rest: '• Tuition: ₹1', label: 'feeBreakup'});
});

test('"More details" and a typed "more" show the rest without asking SRU Buddy again', async () => {
  const answer = `${Array.from({length: 16}, (_, index) => `- Point ${index + 1}`).join('\n')}\n\nAnything else?`;
  const chat = bot({buddy: () => done(answer, {suggestions: ['Hostel', 'Sports', 'Clubs']})});
  const [first] = await chat.say('tell me all');
  const buttons = first.interactive.action.buttons.map((one) => one.reply);
  assert.deepEqual(buttons.map((one) => one.title), ['More details', 'Hostel', 'Sports']);
  const [second] = await chat.tap(buttons[0]);
  assert.match(textOf(second), /Point 16/);
  assert.match(textOf((await chat.say('more'))[0]), /Point 16/);
  assert.equal(chat.asked.length, 1);
});
