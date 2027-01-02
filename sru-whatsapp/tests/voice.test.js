import assert from 'node:assert/strict';
import test from 'node:test';
import {saysNothing, speak, titleFor} from '../lib/voice.js';

test('opening hours become a list, with every time kept', () => {
  const answer = 'The Central Library is open **8:00 AM to 8:00 PM** on weekdays and **10:00 AM to 4:00 PM** on Saturdays, Sundays and holidays. The Reading Hall is open **8:00 AM to 10:00 PM**.';
  assert.equal(speak(answer), '**Central Library**\n- Weekdays: **8:00 AM to 8:00 PM**\n- Saturdays, Sundays and holidays: **10:00 AM to 4:00 PM**\n\n**Reading Hall**\n- **8:00 AM to 10:00 PM**');
  const more = `${answer} Entry needs an ID card.`;
  assert.equal(speak(more).replace(/\s+/g, ' '), more); // anything else in it stays as it is
});

test('sentences made for the website are left out or changed', () => {
  assert.equal(speak('Happy to help with that.\n\nWhich course?'), 'Which course?');
  assert.equal(speak('Books or online? I can show you the journals.', {buttons: true}), 'Books or online?');
  assert.equal(speak('Books or online? I can show you the journals.'), 'Books or online? I can show you the journals.');
  assert.equal(speak('Enter your new 10-digit mobile number below.'), 'Please type your new 10-digit mobile number here.');
  assert.equal(speak('The minimum is 60%. Below that, no scholarship applies.'), 'The minimum is 60%. Below that, no scholarship applies.');
});

test('long prose is broken up without losing a word, and names with titles stay whole', () => {
  const long = 'SRU offers buses across several locations in the region every day. Timings are confirmed by the transport office when you join the university. Dr. Ravi Kumar leads the transport office with a small team. Call the office for the current routes and the charges that apply to you.';
  const spoken = speak(long);
  assert.ok(spoken.includes('\n\n'));
  assert.equal(spoken.replace(/\s+/g, ' '), long);
  assert.match(spoken, /Dr\. Ravi Kumar leads/);
});

test('a topic becomes a title, a question does not', () => {
  assert.equal(titleFor('library timings', 'typed'), 'Library timings');
  assert.equal(titleFor('nirf ranking', 'typed'), 'NIRF ranking');
  assert.equal(titleFor('libary timimgs', 'typed'), '');
  assert.equal(titleFor('is there a gym', 'typed'), '');
  assert.equal(titleFor('Hostel room options', 'button'), 'Hostel room options');
  assert.equal(titleFor('Explore programs offered at SR University', 'button'), '');
  const list = 'By NIRF 2025:\n\n- **Engineering:** 91st';
  assert.equal(speak(list, {title: 'NIRF ranking'}), `**NIRF ranking**\n\n${list}`);
  assert.equal(speak('**CSE placements**\n\n- 60+ recruiters', {title: 'CSE placements'}), '**CSE placements**\n\n- 60+ recruiters');
});

test('only an answer without a statement asks for the card’s facts', () => {
  assert.equal(saysNothing('Happy to help with that.\n\nAre you planning to stay? I can show you the rooms.'), true);
  assert.equal(saysNothing('Rooms have Wi-Fi.'), false);
});
