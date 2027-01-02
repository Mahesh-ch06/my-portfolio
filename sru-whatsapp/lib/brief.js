/**
 * Replies fit on a phone. Most take 4 to 7 lines, and none goes over MOST_LINES as WhatsApp shows them. What doesn't
 * fit is never dropped: it waits behind a "More details" button, in the same words.
 */
export const MOST_LINES = 9;
const PHONE = 40; // characters in a line on an ordinary phone

const DETAILS = '\u0002';
const END = '\u0003';
/** Marks text that always waits behind the button, such as the parts of a fee. `label` is the button's key in strings.js. */
export const details = (text, label = 'moreDetails') => (text ? `${DETAILS}${label}\n\n${text}\n\n${END}` : '');

const length = (line) => line.replace(/https?:\/\/\S+/g, (url) => url.slice(0, 60)).replace(/[*_~]|\p{M}/gu, '').trim().length;
/** How many lines a text takes on a phone, not counting the empty ones between paragraphs. */
export const linesOf = (text) => text.split('\n').reduce((sum, line) => sum + Math.ceil(length(line) / PHONE), 0);

const ITEM = /^\s*(?:•|\d+[.)])\s/;
const isHeading = (block) => /^\*[^*\n]+\*:?$/.test(block.trim());
const asks = (block) => !block.includes('\n') && /\?[*_]*$/.test(block.trim());
/** "Internships included" has to stay beside the figure it explains, and "we don't know yet" beside the offer to ask. */
const isNote = (block) => !block.includes('\n') && length(block) <= 90
  && (/^_[^_]+_$/.test(block) || /\b(?:includes? internships|an estimate|estimates only|may change|subject to|waiting for SR University)\b/i.test(block));

const SENTENCE = /(?<=[\p{L}\d%)’'"]{2}[.!?।]\*?)\s+(?=[\p{Lu}\p{Lo}*“])/u;
const SHORT = /(?:^|\s)(?:Dr|Prof|Sri|Smt|Mr|Mrs|Ms|No|vs|Rs)\.$/;
/** A very long sentence, in the parts between its commas. Brackets and bold words stay whole. */
function clauses(sentence) {
  if (length(sentence) <= 5 * PHONE) return [sentence];
  const parts = [];
  let from = 0;
  let open = 0;
  let bold = false;
  for (let at = 0; at < sentence.length; at += 1) {
    if (sentence[at] === '(') open += 1;
    else if (sentence[at] === ')') open -= 1;
    else if (sentence[at] === '*') bold = !bold;
    const ends = sentence[at] === ',' || sentence[at] === ';' || sentence.startsWith(' and ', at + 1);
    if (ends && open <= 0 && !bold && at - from > 60 && sentence.length - at > 40) {
      parts.push(sentence.slice(from, at + 1).trim());
      from = at + 1;
    }
  }
  return [...parts, sentence.slice(from).trim()];
}

const sentences = (text) => text.split(SENTENCE).reduce((all, one) => {
  if (all.length && SHORT.test(all.at(-1))) all[all.length - 1] += ` ${one}`;
  else all.push(one);
  return all;
}, []);

/** "1. *Submit scores:* JEE Main or ..." becomes "1. *Submit scores*" when the whole list is too long. */
function leads(items) {
  const found = items.map((item) => /^(\s*(?:•|\d+[.)])\s+\*[^*]+?):?\*:?(.*)$/.exec(item));
  if (found.some((one) => !one) || items.some((item) => item.includes('₹'))) return null;
  const spare = found.reduce((sum, one) => sum + one[2].trim().length, 0) / found.length;
  return spare >= 35 ? found.map((one) => `${one[1]}*`) : null;
}

/** The part of one block that still fits, and what is left of it. */
function divide(block, room, first) {
  const lines = block.split('\n');
  if (lines.some((line) => ITEM.test(line))) {
    const head = lines.slice(0, lines.findIndex((line) => ITEM.test(line)));
    const items = lines.slice(head.length);
    const short = items.every((item) => ITEM.test(item)) && leads(items);
    if (short && linesOf([...head, ...short].join('\n')) <= room) return [[...head, ...short].join('\n'), block];
    let count = 0;
    while (count < items.length && linesOf([...head, ...items.slice(0, count + 1)].join('\n')) <= room) count += 1;
    if (count < 2 && !first) return ['', block];
    count = Math.max(count, 1);
    return [[...head, ...items.slice(0, count)].join('\n'), [...head.filter(isHeading), ...items.slice(count)].join('\n')];
  }
  const pieces = lines.length > 1 ? lines : sentences(block).flatMap(clauses);
  const glue = lines.length > 1 ? '\n' : ' ';
  let count = 0;
  while (count < pieces.length && linesOf(pieces.slice(0, count + 1).join(glue)) <= room) count += 1;
  if (!count && first) count = 1; // one long sentence is never cut in the middle
  const part = pieces.slice(0, count).join(glue);
  const left = pieces.slice(count).join(glue);
  return part && left && !/[.!?:।]\*?$/.test(part) ? [`${part.replace(/[,;]$/, '')}…`, `…${left}`] : [part, left];
}

function fit(blocks, most) {
  const closing = blocks.length > 1 && asks(blocks.at(-1)) ? blocks.at(-1) : '';
  const body = closing ? blocks.slice(0, -1) : blocks;
  let room = most - linesOf(closing) - body.filter(isNote).reduce((sum, one) => sum + linesOf(one), 0);
  const now = [];
  const rest = [];
  for (const block of body) {
    if (isNote(block)) now.push(block);
    else if (rest.length) rest.push(block);
    else if (linesOf(block) <= room) {
      now.push(block);
      room -= linesOf(block);
    } else {
      const [part, left] = divide(block, room, !now.length);
      if (part) now.push(part);
      if (left) rest.push(left);
    }
  }
  if (rest.length && now.length > 1 && isHeading(now.at(-1))) rest.unshift(now.pop());
  return {now: [...now, closing].filter(Boolean).join('\n\n'), rest: rest.join('\n\n')};
}

/** @returns what to send now, what waits behind the button (or ''), and the button's key in strings.js */
export function brief(text, most = MOST_LINES) {
  const blocks = [];
  const hidden = [];
  let label = '';
  let inside = false;
  for (const block of text.split(/\n{2,}/)) {
    if (block.startsWith(DETAILS)) {
      inside = true;
      label ||= block.slice(1).trim();
    } else if (block.startsWith(END)) inside = false;
    else if (block.trim()) (inside ? hidden : blocks).push(block);
  }
  if (!blocks.length) blocks.push(...hidden.splice(0));
  if (!blocks.length) return {now: '', rest: '', label: 'moreDetails'};
  let found = fit(blocks, most);
  // A second page of one line isn't worth a tap, so the two pages are evened out
  if (found.rest && !hidden.length && linesOf(found.rest) < 3) {
    const even = fit(blocks, most - 3);
    if (linesOf(even.now) >= 5) found = even;
  }
  const overflow = Boolean(found.rest);
  return {now: found.now, rest: [found.rest, ...hidden].filter(Boolean).join('\n\n'), label: overflow ? 'moreDetails' : label || 'moreDetails'};
}
