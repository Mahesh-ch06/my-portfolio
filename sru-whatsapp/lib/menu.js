import {randomBytes} from 'node:crypto';
import {linesOf, MOST_LINES} from './brief.js';
import {shorten, split} from './format.js';

// WhatsApp's own limits
const BUTTON = 20;
const ROW = 24;
const DETAIL = 72;
const BODY = 1024;
const ROWS = 10;
const ID = 200;
const KEPT_MENUS = 8;

const DECORATION = /^[^\p{L}\p{N}₹]+/u;

/*
 * An option is {label, id} or {label, options}, both with an optional `detail`. What a tap means is written in its
 * ID, so a button still works weeks later. Only an inner menu (`options`) has to be remembered.
 */

/** The same label in fewer words. SRU Buddy is always sent its own full wording, whatever the button says. */
function brief(label, limit) {
  const steps = [
    (text) => text.replace(DECORATION, '').trim(),
    (text) => text.replace(/ for (?:B\.|M\.|BBA|BCA|MBA|MCA|Ph).*$/, ''),
    (text) => text.replace(/^(?:View|Show|See|Explore|Get) (?:me |my |the )?(?=.{8})/, ''),
    (text) => text.replace(/\b(?:my|the|your) /i, ''),
    (text) => text.replace(/^Calculate /, 'Check '),
    // A button has nowhere else to show a price, so "(₹1,20,000)" stays and the options become a list.
    (text) => text.replace(limit === BUTTON ? /\s*\([^()\d]*\)$/ : /\s*\([^()]*\)$/, ''),
  ];
  let text = label;
  for (const step of steps) {
    if (text.length <= limit) break;
    text = step(text);
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A list row. When its title had to be cut, the full label goes underneath. */
function row(option, id) {
  const label = option.label.replace(DECORATION, '').trim();
  const title = shorten(brief(label, ROW), ROW);
  const cut = !label.toLowerCase().endsWith(title.toLowerCase()); // not when only "View" was left out
  const detail = [cut && label, option.detail].filter(Boolean).join(' · ');
  return {id, title, ...(detail && {description: shorten(detail, DETAIL)})};
}

const listed = (options) => options.map((option) => `• ${option.label}${option.detail ? ` (${option.detail})` : ''}`).join('\n');

/** Keeps an inner menu in the chat's state and gives back the ID that opens it. */
function remember(state, label, options) {
  const key = randomBytes(6).toString('base64url');
  const kept = Object.entries(state.menus || {}).slice(1 - KEPT_MENUS);
  state.menus = Object.fromEntries([...kept, [key, {label, options}]]);
  return `m|${key}|${label}`.slice(0, ID);
}

/** Keeps the rest of a long answer, with the buttons it had, and gives back the ID that shows it. */
export function rememberPage(state, text, options, asked) {
  const key = randomBytes(6).toString('base64url');
  state.pages = Object.fromEntries([...Object.entries(state.pages || {}).slice(-2), [key, {text, options}]]);
  return `v|${key}|${asked || ''}`.slice(0, ID);
}

/** Text with its options, as the messages to send: buttons for a few short options, a list, or one link button. */
export function compose(text, options, words, state, {preview = false, link = null} = {}) {
  const usable = (options || []).filter((option) => option.label && (option.options?.length || (option.id && option.id.length <= ID)));
  const plainText = (body) => ({type: 'text', text: {body, preview_url: preview}});
  if (!usable.length && !link) return split(text).map(plainText);

  // Options hang on the last message, whose text has a lower limit than an ordinary one.
  let body = text || words.pick;
  const before = [];
  if (body.length > BODY) {
    const end = body.lastIndexOf('\n\n');
    const last = body.slice(end + 2);
    const fits = end > 0 && last.length <= BODY;
    before.push(...split(fits ? body.slice(0, end) : body).map(plainText));
    body = fits ? last : words.pick;
  }

  if (!usable.length) {
    const button = {name: 'cta_url', parameters: {display_text: shorten(link.label, BUTTON), url: link.url}};
    return [...before, {
      type: 'interactive', interactive: {type: 'cta_url', body: {text: body}, action: button}, plain: `${body}\n\n${link.label}: ${link.url}`,
    }];
  }

  const titles = usable.map((option) => brief(option.label, BUTTON));
  const asButtons = usable.length <= 3 && usable.every((option) => option.id && !option.detail)
    && titles.every((title) => title.length <= BUTTON) && new Set(titles).size === titles.length;
  let interactive;
  if (asButtons) {
    const buttons = usable.map((option, index) => ({type: 'reply', reply: {id: option.id, title: titles[index]}}));
    interactive = {type: 'button', body: {text: body}, action: {buttons}};
  } else {
    const shown = usable.length > ROWS ? usable.slice(0, ROWS - 1) : usable;
    const rows = shown.map((option) => row(option, option.id || remember(state, option.label, option.options)));
    if (usable.length > ROWS) rows.push({id: remember(state, words.more, usable.slice(ROWS - 1)), title: words.more});
    interactive = {type: 'list', body: {text: body}, action: {button: words.choose, sections: [{rows}]}};
  }
  return [...before, {type: 'interactive', interactive, plain: shorten(`${body}\n\n${listed(usable)}`, 4096)}];
}

/** An inner menu. Long names are written out in full above it when there are few, because a row can only show their start. */
export function openMenu(menu, words, state) {
  const long = menu.options.some((option) => `${option.label} · ${option.detail || ''}`.length > DETAIL);
  const full = `*${menu.label}*\n\n${listed(menu.options)}\n\n${words.pick}`;
  return compose(long && linesOf(full) <= MOST_LINES ? full : `*${menu.label}*\n\n${words.pick}`, menu.options, words, state);
}
