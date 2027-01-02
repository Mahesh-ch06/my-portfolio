// Runs the scenarios: the real bridge and a real SRU Buddy, with a stand-in for WhatsApp only.
//
//   BUDDY_API_URL=http://127.0.0.1:8099 npm run scenarios [-- words from a name]
//
// Use a copy of SRU Buddy. Against the live one this would create hundreds of students and pay for every model answer,
// so another address is refused without --live.
import {createHmac, randomBytes} from 'node:crypto';
import {linesOf, MOST_LINES} from '../lib/brief.js';
import {readConfig} from '../lib/config.js';
import {sessionId} from '../lib/store.js';
import {createHandlers} from '../lib/webhook.js';
import scenarios from './scenarios.js';

const BUDDY = process.env.BUDDY_API_URL || 'http://127.0.0.1:8099';
const words = process.argv.slice(2).filter((word) => !word.startsWith('--')).join(' ').toLowerCase();
if (!/^(?:127\.0\.0\.1|localhost|\[::1\])$/.test(new URL(BUDDY).hostname) && !process.argv.includes('--live')) {
  console.error('This is not a local copy of SRU Buddy. Add --live only if you accept the cost and the test students.');
  process.exit(1);
}
console.info = () => {}; // the bridge's own log

const RUN = String(Date.now()).slice(-8, -3);
const STAND_IN = /Happy to help with that/; // what a copy of SRU Buddy without a paid model says in its place
const FORBIDDEN = /official source not available|database does not contain|no relevant documents|ai cannot answer|knowledge base|\bRAG\b|\bGemini\b|as an ai (?:language )?model/i;
const sleepless = async () => {};
const optionsOf = (message) => message.interactive?.action.buttons?.map((one) => one.reply)
  ?? message.interactive?.action.sections?.flatMap((section) => section.rows) ?? [];
const textOf = (message) => message.text?.body ?? message.interactive?.body.text ?? '';

/** WhatsApp's limits, and what no student should ever see. */
function faults(message) {
  const found = [];
  const must = (fine, what) => { if (!fine) found.push(what); };
  const text = textOf(message);
  if (message.type === 'image') {
    must(/^https:\/\/\S+\.(?:png|jpe?g)$/i.test(message.image.link), 'picture address');
    return found;
  }
  must(text.trim() && text.length <= (message.interactive ? 1024 : 4096), `text of ${text.length}`);
  must(linesOf(text) <= MOST_LINES, `${linesOf(text)} lines`);
  must(!/\*\*|^#{1,6} |\]\(|\|\s*-{3}|<\/?[a-z]+>/m.test(text), 'web formatting');
  must(!/\bundefined\b|\bnull\b|\bNaN\b|\[object|\{\w+\}/.test(text), 'a hole in the text');
  must(!FORBIDDEN.test(text), 'internal wording');
  must(!/message limit for this network|Too many messages right now/.test(text), 'SRU Buddy\'s own limit: raise it for the copy');
  must(!/Confirm request/.test(text), 'a button that is not there');
  const action = message.interactive?.action;
  if (action?.name === 'cta_url') {
    must(action.parameters.display_text.length <= 20 && /^https:\/\//.test(action.parameters.url), 'link button');
  } else if (action) {
    const options = optionsOf(message);
    const list = message.interactive.type === 'list';
    must(options.length > 0 && options.length <= (list ? 10 : 3), `${options.length} options`);
    must(!list || action.button.length <= 20, 'list button');
    for (const {id, title, description = ''} of options) {
      must(title.trim() && title.length <= (list ? 24 : 20) && id.length <= (list ? 200 : 256) && description.length <= 72, `option "${title}"`);
    }
    must(new Set(options.map((one) => one.id)).size === options.length, 'the same id twice');
    must(new Set(options.map((one) => one.title)).size === options.length, 'the same title twice');
  }
  return found;
}

/** Why a reply does not pass one check, or nothing. */
function miss(check, replies, pages = []) {
  const texts = [...replies, ...pages].map(textOf).join('\n');
  const options = replies.flatMap(optionsOf);
  const shows = (title) => options.some((one) => one.title.startsWith(title) || one.description?.startsWith(title));
  if (check instanceof RegExp) return check.test(texts) ? null : `expected ${check}`;
  if (check.first) return check.first.test(replies.map(textOf).join('\n')) ? null : `expected at once ${check.first}`;
  if (check.no) return check.no.test(texts) ? `did not expect ${check.no}` : null;
  if (check.options) return check.options.every(shows) && (check.options.length || !options.length) ? null : `options ${JSON.stringify(options.map((one) => one.title))}`;
  if ('count' in check) return replies.filter((one) => one.type !== 'image').length === check.count ? null : `${replies.length} replies`;
  if ('picture' in check) return replies.some((one) => one.type === 'image') === check.picture ? null : `picture: ${!check.picture}`;
  if (check.link) return replies.some((one) => one.interactive?.action.parameters?.display_text === check.link) ? null : 'no link button';
  const asks = {name: () => options.some((one) => /^[ny]\|/.test(one.id) && ['Mahesh', 'Sita'].includes(one.title)), call: () => options.some((one) => one.id.startsWith('c|'))};
  return asks[check.asks]() ? null : `does not ask for the ${check.asks}`;
}

async function play(scenario, index) {
  const people = [`919${RUN}${String(index).padStart(4, '0')}`, `918${RUN}${String(index).padStart(4, '0')}`];
  const env = {
    WHATSAPP_VERIFY_TOKEN: 'verify', WHATSAPP_APP_SECRET: randomBytes(16).toString('hex'), WHATSAPP_ACCESS_TOKEN: 'token',
    WHATSAPP_PHONE_NUMBER_ID: '1234567890', WHATSAPP_TEST_RECIPIENT: people.join(), BUDDY_API_URL: BUDDY,
  };
  const {config, issues} = readConfig(env);
  const fail = {down: 0, drop: 0, busy: 0};
  const memory = new Map();
  let broken = false;
  const kept = async (work) => { if (broken) throw new Error('cache'); return work(); };
  const cache = {
    get: (key) => kept(() => memory.get(key) ?? null), set: (key, value) => kept(() => void memory.set(key, value)), delete: (key) => kept(() => void memory.delete(key)),
  };
  const sent = [];
  const later = [];
  let jobs = null; // a list once the queue is switched on
  let person = 0;
  let count = 0;
  let last;
  let handlers;
  const fetch = async (url, options) => {
    if (url.startsWith(BUDDY)) {
      if (!url.endsWith('/agent/stream')) return globalThis.fetch(url, options);
      if (fail.down > 0) return fail.down -= 1, new Response('', {status: 502});
      const response = await globalThis.fetch(url, options);
      if (!fail.drop) return response;
      fail.drop -= 1;
      await response.text();
      throw new TypeError('terminated');
    }
    const body = JSON.parse(options.body);
    if (body.status) return Response.json({success: true});
    if (fail.busy > 0) return fail.busy -= 1, Response.json({error: {code: 2}}, {status: 503});
    sent.push(body);
    return Response.json({messages: [{id: 'out'}]});
  };
  const start = () => {
    handlers = createHandlers({
      config, issues, cache, fetch, wait: sleepless, later: (work) => later.push(work), enqueue: async (body) => {
        if (!jobs) throw new Error('no queue');
        jobs.push(body);
      },
    });
  };
  const deliver = async (message, {from = people[person], forged = false} = {}) => {
    const name = person ? 'Sita' : scenario.whatsapp ?? 'Mahesh';
    const body = JSON.stringify({entry: [{changes: [{value: {
      metadata: {phone_number_id: env.WHATSAPP_PHONE_NUMBER_ID}, contacts: [{wa_id: from, profile: {name}}], messages: [{from, timestamp: String(Math.floor(Date.now() / 1000)), ...message}],
    }}]}]});
    const signature = forged ? `sha256=${'0'.repeat(64)}` : `sha256=${createHmac('sha256', env.WHATSAPP_APP_SECRET).update(body).digest('hex')}`;
    await handlers.POST(new Request('https://bot.test/api/whatsapp', {method: 'POST', body, headers: {'x-hub-signature-256': signature}}));
  };
  const settle = async () => {
    while (later.length) await later.shift();
    while (jobs?.length) {
      const job = jobs.shift();
      for (let delivery = 1; delivery <= 4; delivery += 1) {
        try {
          await handlers.work(job, delivery);
          break;
        } catch { /* the queue hands it over again */ }
      }
    }
  };
  const typed = (text) => ({type: 'text', text: {body: text}});
  const make = (message) => { count += 1; last = {id: `wamid.${RUN}.${index}.${count}`, ...message}; return last; };

  start();
  if (scenario.student && scenario.student !== 'new') {
    await globalThis.fetch(`${BUDDY}/api/v1/agent/profile`, {
      method: 'PUT', headers: {'content-type': 'application/json'},
      body: JSON.stringify({session_id: sessionId(config, people[0]), name: 'Mahesh', ...(scenario.student === 'saved' && {phone: people[0].slice(2)})}),
    });
  }

  const problems = [];
  const lines = [];
  const talk = [];
  let standIn = 0;
  let introductions = 0;
  for (const [input, ...checks] of scenario.steps) {
    const before = sent.length;
    const [order, value] = typeof input === 'string' && input.startsWith('!') ? input.slice(1).split(' ') : [];
    if (order === 'forget') memory.clear(), start();
    else if (order === 'nocache') broken = true;
    else if (order === 'queue') jobs = [];
    else if (order === 'other') person = 1;
    else if (order in fail) fail[order] = Number(value ?? 1);
    else if (order === 'again') await deliver(last);
    else if (order === 'forged') await deliver(make(typed('gym')), {forged: true});
    else if (order === 'stranger') await deliver(make(typed('gym')), {from: '917000000000'});
    else if (Array.isArray(input)) await Promise.all(input.map((text) => deliver(make(typed(text)))));
    else if (typeof input === 'string' && /^[<>]/.test(input)) {
      const mine = sent.filter((one) => one.to === people[person]);
      const shown = input[0] === '>' ? mine.slice(-1) : mine;
      const wanted = input.slice(1);
      const option = shown.flatMap(optionsOf).find((one) => one.title.startsWith(wanted) || one.description?.startsWith(wanted));
      if (!option) problems.push(`${input}: no such option in ${JSON.stringify(shown.flatMap(optionsOf).map((one) => one.title))}`);
      else await deliver(make({type: 'interactive', interactive: {type: 'button_reply', button_reply: option}}));
    } else await deliver(make(typeof input === 'string' ? typed(input) : input));
    await settle();

    const replies = sent.slice(before);
    // What waits behind "More details" belongs to the answer too. Looking at it asks SRU Buddy nothing.
    const pages = [];
    for (let next = replies.at(-1), turn = 0; !broken && !jobs && next && turn < 8; turn += 1) {
      const more = optionsOf(next).find((one) => one.id.startsWith('v|'));
      if (!more) break;
      const from = sent.length;
      await deliver({id: `wamid.${RUN}.${index}.${count}.page${turn}`, type: 'interactive', interactive: {type: 'button_reply', button_reply: more}}, {from: next.to});
      await settle();
      const page = sent.splice(from);
      pages.push(...page);
      next = page.at(-1);
    }
    lines.push(...replies.filter((one) => one.type !== 'image').map((one) => linesOf(textOf(one))));
    const label = typeof input === 'string' ? input.slice(0, 60) : JSON.stringify(input).slice(0, 60);
    talk.push(`    > ${label}`, ...replies.map((one) => `    < ${textOf(one).replace(/\n+/g, ' / ') || one.image.link} ${optionsOf(one).map((option) => `[${option.title}]`).join('')}`));
    standIn += replies.filter((one) => STAND_IN.test(textOf(one))).length;
    for (const reply of [...replies, ...pages]) {
      problems.push(...faults(reply).map((what) => `${label}: ${what}`));
      if (!people.includes(reply.to)) problems.push(`${label}: sent to someone else`);
      if (reply.to === people[0] && /SRU Buddy from SR University/.test(textOf(reply))) introductions += 1;
    }
    if (!order && !replies.length && !checks.some((check) => 'count' in check)) problems.push(`${label}: no reply`);
    problems.push(...checks.map((check) => miss(check, replies, pages)).filter(Boolean).map((what) => `${label}: ${what}`));
  }
  if (introductions > 1) problems.push(`introduced itself ${introductions} times`);
  return {scenario, problems, talk, standIn, lines, messages: sent.length};
}

const chosen = scenarios.map((scenario, index) => [scenario, index]).filter(([{group, name}]) => `${group}: ${name}`.toLowerCase().includes(words));
const waiting = [...chosen];
const results = [];
const started = Date.now();
await Promise.all(Array.from({length: 12}, async () => {
  while (waiting.length) {
    const [scenario, index] = waiting.shift();
    try {
      results[index] = await play(scenario, index);
    } catch (error) {
      results[index] = {scenario, problems: [`the run broke: ${error.message}`], talk: [], standIn: 0, messages: 0};
    }
  }
}));

const all = results.filter(Boolean);
const groups = new Map();
for (const {scenario: {group, name}, problems, talk} of all) {
  const [passed, total] = groups.get(group) || [0, 0];
  groups.set(group, [passed + (problems.length ? 0 : 1), total + 1]);
  if (problems.length || process.argv.includes('--show')) console.log(`${problems.length ? 'FAILED' : 'ok'}  ${group}: ${name}\n${[...problems.map((one) => `    ! ${one}`), ...talk].join('\n')}\n`);
}
for (const [group, [passed, total]] of groups) console.log(`${String(passed).padStart(4)}/${total}  ${group}`);
const failed = all.filter((one) => one.problems.length).length;
const sum = (key) => all.reduce((total, one) => total + one[key], 0);
console.log(`\n${all.length - failed} of ${all.length} scenarios passed in ${Math.round((Date.now() - started) / 1000)} s. ${sum('messages')} replies, ${sum('standIn')} of them from a stand-in for the model.`);
const sizes = all.flatMap((one) => one.lines || []).sort((a, b) => a - b);
console.log(`Length on a phone: half of the replies take ${sizes[Math.floor(sizes.length / 2)]} lines or fewer, the longest ${sizes.at(-1)}.`);
process.exit(failed ? 1 : 0);
