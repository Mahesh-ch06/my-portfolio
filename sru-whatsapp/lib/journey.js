import {details} from './brief.js';
import {indianMobile, isConsent, isRefusal, isYes, languageOf} from './input.js';
import {topicOf} from './rules.js';
import {sessionId} from './store.js';
import {fill} from './strings.js';

/**
 * The steps from "I want to join CSE" to a scholarship estimate. They need no model: SRU Buddy finds the programme and
 * its own calculator gives every figure. Anything the student asks in between goes to SRU Buddy as always, and the
 * step waits. Only semester fees are shown here.
 */

const JOIN = /\b(?:join\w*|admissions?|admit|enrol\w*|in?t\w{0,3}rest\w*|study(?:ing)?|pursue|take|choose|want|wanna|looking for|prefer|kavali|kaavali|cheral\w*|chadav\w*|chaduv\w*|lena|karna|chahiye|padhna)\b|చేర|కావాలి|చదవ|ఆసక్తి|चाहिए|करना|लेना|पढ़|रुचि/iu;
const ASKS = /\?|\b(?:what|how|which|when|where|why|who|is|are|does|do you|can|about|details?|tell|explain|info\w*|syllabus|subjects?|compare|difference|vs|versus|better|best|available|list|types?|scope|career|future|seats?|intake|duration|years?|ela|enti|emiti|entha|eppudu|ekkada|kya|kaise|kitn\w*|kab|call|visit)\b|ఎలా|ఏమిటి|ఎంత|ఎప్పుడు|ఎక్కడ|గురించి|क्या|कैसे|कितन|कब|कहाँ|बारे/iu;
const FEE = /\b(?:fees?|fess|tuition|feez)\b|ఫీజు|फीस|फ़ीस/iu;
const SCHOLARSHIP = /scholar|స్కాలర్|स्कॉलर|छात्रवृत्ति/iu;
// These need more than the two figures the calculator has for everybody
const SPECIAL = /hostel|room|mess|bus|transport|loan|instal|emi\b|refund|sports?|ncc|single parent|orphan|defen[cs]e|girl|sibling|alumni|concession|waiver|exam|application fee|last date|deadline|compare|vs\b|year|annual|total|ph\.? ?d|document|renew|continue|rules?|types?|all\b|హాస్టల్|हॉस्टल/iu;
const CBSE = /\b(?:cbse|icse|isc)\b/i;
const WAITING = /\b(?:not (?:yet|out|released|known|announced)|wait\w*|awaiting|results?|pending|don.?t (?:know|have)|expect\w*|no marks|inka raledu|raaledu|abhi nahi|nahi aaya)\b|రాలేదు|తెలియదు|नहीं आ|पता नहीं/iu;

// How students write the programmes, besides SRU Buddy's own names for them
const USUAL = 'b tech btech m mtech sc bsc msc des com hons cs comp sci mech agri agriculture engg eng eee ece me biotech course branch degree group'.split(' ');
const wordsIn = (text) => text.toLowerCase().replace(/\([^)]*\)/g, ' ').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

const number = (text) => Number(text.replace(/,/g, ''));

/** {percent, board} from "92%", "940/1000", "940" or "92.5", 'wrong' when impossible, 'hint' when unclear, or null. */
export function marksFrom(text, {asked = false} = {}) {
  const board = CBSE.test(text) ? 'cbse' : undefined;
  const given = (percent) => (percent >= 0 && percent <= 100 ? {percent: Math.round(percent * 100) / 100, ...(board && {board})} : 'wrong');
  const outOf = /(\d{2,4}(?:\.\d+)?)\s*(?:\/|\bout of\b|\bof\b|\bki\b|\bmein se\b)\s*(\d{2,4})(?!\s*%)/i.exec(text);
  if (outOf) {
    const [a, b] = [number(outOf[1]), number(outOf[2])];
    return /\bki\b/i.test(outOf[0]) ? given((b / a) * 100) : given((a / b) * 100);
  }
  const percent = /(?<![\d.])(\d{1,3}(?:\.\d+)?)\s*(?:%|per ?cent(?:age)?|శాతం|प्रतिशत)/iu.exec(text)
    || /(?:per ?cent(?:age)?|శాతం|प्रतिशत)\D{0,12}(\d{1,3}(?:\.\d+)?)(?![\d.])/iu.exec(text);
  if (percent) return given(number(percent[1]));
  if (!asked) return null;
  if (/\b(?:cgpa|gpa|grade|pointer)\b/i.test(text)) return 'hint';
  const figures = text.match(/\d+(?:\.\d+)?/g) || [];
  if (figures.length === 1 && text.replace(/[\d.\s]/g, '').length <= 24) {
    const value = number(figures[0]);
    if (value > 10 && value <= 100) return given(value);
    if (value > 100 && value <= 1000) return given(value / 10); // Intermediate in Telangana and Andhra Pradesh is out of 1000
    return value > 1000 && !/^[6-9]\d{9}$/.test(figures[0]) ? 'wrong' : 'hint';
  }
  return null;
}

/** What a typed message wants from these steps: 'join', 'bare' (only a name like "CSE"), 'fees', 'scholarship' or null. */
export function wantOf(text) {
  const words = text.trim().split(/\s+/).length;
  if (words > 16 || text.length > 160) return null;
  if (SCHOLARSHIP.test(text)) return words <= 10 && !SPECIAL.test(text) && !/\b(?:what|which|how many|are there|tell me|view|show|details?|results?)\b/i.test(text) ? 'scholarship' : null;
  if (FEE.test(text)) return words <= 9 && !SPECIAL.test(text) && !/\d/.test(text) ? 'fees' : null;
  if (ASKS.test(text) || SPECIAL.test(text)) return null;
  if (!['programmes', 'eligibility', null].includes(topicOf(text))) return null;
  if (JOIN.test(text)) return 'join';
  return words <= 4 && /^[\p{L}\p{M}.&()\s-]{2,40}$/u.test(text) ? 'bare' : null;
}

/** "B.Tech Computer Science & Engineering (CSE)" -> its full name, and "CSE" for short. */
export function courseNames(program) {
  const [, short] = /\(([A-Z]{2,6})\)$/.exec(program) || [];
  const name = program.replace(/ & /g, ' and ').replace(/\s*\([A-Z]{2,6}\)$/, '');
  const [, degree = ''] = /^((?:B|M)\.\s?[A-Z][a-z]+)/.exec(program) || [];
  return {name, course: short || name.replace(/^(?:B|M)\.\s?[A-Z][a-z]+\.?\s+(?:\(Hons\.\)\s+)?(?:in\s+)?/, ''), ask: short ? `${degree} ${short}`.trim() : program};
}

export function createJourney({config, buddy, say, wording, shareNumber}) {
  const guide = sessionId(config, 'programme-finder');
  let list = null;
  const programmes = async () => {
    if (!list?.length) list = await buddy.programmes();
    return list;
  };

  /** True when a short text is a programme's name and nothing else. "Faculty of CSE" is a question about it. */
  async function onlyName(text) {
    const known = new Set([...USUAL, 'and', 'in', ...(await programmes()).flatMap((one) => [...wordsIn(one.name), ...one.key.split('_')])]);
    return !/[a-z]/i.test(text) || wordsIn(text).every((word) => known.has(word));
  }

  /** The programme a text names, as SRU Buddy understands it, or null. */
  async function find(text) {
    let found = await buddy.estimate(guide, {program: text});
    if (found?.status === 'details_needed' && await buddy.introduce(guide)) found = await buddy.estimate(guide, {program: text});
    if (found?.status !== 'ok') return null;
    const known = (await programmes()).find((one) => one.key === found.program_key) || {};
    return {key: found.program_key, ...courseNames(found.program), level: known.level || 'ug', minimum: known.minimum_percent ?? null};
  }

  const name = (chat) => chat.state.name || '';
  const plain = (text) => text.replace(/^, /, '').replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
  const unnamed = (text) => text.replace(/,? ?\{name\}/, '');
  const named = (chat, text, values) => plain(fill(name(chat) ? text : unnamed(text), {name: name(chat), ...values}));
  const hello = (chat) => fill(wording(chat).met, {name: name(chat)}).split('\n\n')[0];
  const nameTap = (chat) => (chat.name ? [{label: chat.name, id: `n|${chat.name}`}] : []);

  function askName(chat, text, then) {
    Object.assign(chat.state, {step: 'name', then});
    return say(chat, text, nameTap(chat));
  }

  const offerButtons = (chat) => {
    const words = wording(chat);
    const explore = fill(words.explore, {course: chat.state.programme.course});
    return [
      {label: words.checkIt, id: 'j|marks'},
      {label: explore.length <= 20 ? explore : words.exploreAny, id: `t|Tell me about ${chat.state.programme.ask}`},
      {label: words.maybeLater, id: 'j|later'},
    ];
  };

  function offer(chat, text) {
    chat.state.step = 'offer';
    const {programme} = chat.state;
    return say(chat, named(chat, text, {programme: programme.name, course: programme.course}), offerButtons(chat));
  }

  const row = ({item, amount}) => `• ${item}: ${amount}`;
  /** Both totals. What they are made of is behind the "Fee breakup" button. */
  const semesters = (chat, found) => {
    const both = [found.semester_1, found.semester_2].map((one, index) => [`*${fill(wording(chat).semester, {number: index + 1, total: one.total})}*`, ...(one.items || []).map(row)]);
    return `${both.map(([total]) => total).join('\n')}\n\n${details(both.map((one) => one.join('\n')).join('\n\n'), 'feeBreakup')}`;
  };

  /** The published fees for each semester, and the offer to check the scholarship. */
  async function fees(chat, met) {
    const {programme} = chat.state;
    const words = wording(chat);
    const found = await withDetails(chat, {program: programme.key});
    if (!found?.semester_1) return null;
    chat.state.step = 'offer';
    chat.topic = 'fees';
    return say(chat, [met && hello(chat), fill(words.feesOf, {programme: programme.name, year: found.academic_year}), semesters(chat, found), words.feeOffer].filter(Boolean).join('\n\n'), offerButtons(chat));
  }

  /** SRU Buddy gives figures only to a student with a name and a mobile number. WhatsApp has shown us the number. */
  async function withDetails(chat, request) {
    await shareNumber(chat);
    let found = await buddy.estimate(chat.session, request);
    if (found?.status === 'details_needed' && name(chat)) {
      delete chat.state.numbered; // SRU Buddy has lost the details, so it gets both again
      await buddy.saveName(chat.session, name(chat));
      await shareNumber(chat);
      found = await buddy.estimate(chat.session, request);
    }
    return found?.status === 'ok' ? found : null;
  }

  function askMarks(chat, met) {
    const words = wording(chat);
    chat.state.step = 'marks';
    chat.topic = 'scholarships';
    const question = chat.state.programme.level === 'ug' ? words.askMarks : words.askDegree;
    return say(chat, met ? `${hello(chat)}\n\n${plain(unnamed(question))}` : named(chat, question));
  }

  async function estimate(chat, {percent, board}) {
    const {programme} = chat.state;
    const words = wording(chat);
    const found = await withDetails(chat, {program: programme.key, percent, board});
    if (!found?.semester_1) return null;
    const level = programme.level === 'ug' ? (board ? 'inCbse' : 'inInter') : 'inDegree';
    const score = fill(words[level], {percent});
    const from = /starts at (\d+)%/.exec((found.scores_considered || []).map((one) => one.note).join(' '))?.[1];
    const parts = [
      plain(found.scholarship_percent > 0 ? fill(words.award, {score, course: programme.course, percent: found.scholarship_percent})
        : fill(from ? words.noAward : words.noAwardPlain, {score, course: programme.course, from})),
      programme.minimum && percent < programme.minimum && fill(words.minimum, {minimum: programme.minimum}),
      semesters(chat, found),
      fill(words.estimated, {year: found.academic_year}),
      programme.key.startsWith('btech') ? (board ? words.entrance : words.refine) : programme.level === 'ug' && !board && words.cbse,
    ];
    delete chat.state.step;
    delete chat.state.marks;
    chat.topic = 'scholarships';
    chat.state.estimated = programme.key;
    chat.state.given = {percent, ...(board && {board})};
    chat.facts.academic = {percent, ...(board && {board: 'CBSE/ICSE'}), level: programme.level};
    chat.facts.scholarship = {
      programme: programme.name, percent: found.scholarship_percent, sem1: found.semester_1.total, sem2: found.semester_2.total,
      year: found.academic_year, at: new Date().toISOString(),
    };
    // SRU Buddy's own memory of the student has to know this too, so that it never asks for the marks again.
    const exam = programme.level === 'ug' ? (board ? 'CBSE 12th' : 'Intermediate') : 'my degree';
    chat.tells.push({message: `I got ${percent}% in ${exam} and I am interested in ${programme.ask}.`, source: 'typed'});
    return say(chat, parts.filter(Boolean).join('\n\n'), [
      {label: words.howToApply, id: `t|${fill(words.howToApplyAsk, {programme: programme.ask})}`},
      {label: words.concessions, id: 't|Special category concessions'},
      {label: words.counsellor, id: 't|Talk to a counsellor'},
    ]);
  }

  /** What was wanted, now that the programme and the name are known. */
  async function go(chat, want, met = false) {
    delete chat.state.then;
    if (want === 'fees') return fees(chat, met);
    if (chat.state.marks) return estimate(chat, chat.state.marks);
    return want === 'scholarship' ? askMarks(chat, met) : offer(chat, met ? wording(chat).metOffer : wording(chat).offer);
  }

  async function begin(chat, want) {
    if (!chat.state.programme) {
      Object.assign(chat.state, {step: 'programme', then: want});
      return say(chat, wording(chat).whichCourse);
    }
    return name(chat) ? go(chat, want) : askName(chat, wording(chat).askNameFirst, want);
  }

  function later(chat) {
    delete chat.state.step;
    return updates(chat, named(chat, wording(chat).noProblem));
  }

  /** Asks once whether SR University may write first. Without a yes, no campaign ever reaches this student. */
  function updates(chat, before) {
    const words = wording(chat);
    if (chat.state.asked || ['granted', 'refused', 'withdrawn'].includes(chat.state.consent) || config.askConsent === false) return say(chat, before);
    Object.assign(chat.state, {asked: true, step: 'updates'});
    return say(chat, `${before}\n\n${words.askUpdates}`, [{label: words.yesUpdates, id: 'o|yes'}, {label: words.noUpdates, id: 'o|no'}]);
  }

  async function agree(chat, yes) {
    const words = wording(chat);
    delete chat.state.step;
    chat.state.consent = yes ? 'granted' : 'refused';
    chat.facts.consent = chat.state.consent;
    const phone = indianMobile(chat.waId);
    if (yes && phone && name(chat)) chat.facts.lead = await buddy.share(chat.session, {name: name(chat), phone, conversation: chat.state.conversation});
    return say(chat, yes ? words.updatesOn : words.updatesOff);
  }

  return {
    find, begin, updates, agree, offer, named,

    /** A typed message that belongs to these steps. Null leaves it to SRU Buddy. */
    async typed(chat, text) {
      const {state} = chat;
      const {step} = state;
      state.language = languageOf(text) || state.language;
      if (step === 'updates') {
        delete state.step;
        if (isYes(text) || isConsent(text)) return agree(chat, true);
        if (isRefusal(text)) return agree(chat, false);
      }
      if (step === 'offer') {
        if (isYes(text) || isConsent(text)) return begin(chat, 'scholarship');
        if (isRefusal(text) || /^(?:maybe )?later\b/i.test(text)) return later(chat);
      }
      if (step === 'marks' || step === 'offer') {
        const marks = marksFrom(text, {asked: step === 'marks' || /^\d[\d.\s/%]*$/.test(text)});
        const words = wording(chat);
        if (marks === 'wrong') return say(chat, words.marksWrong);
        if (marks === 'hint') return say(chat, words.marksHint);
        if (marks && !ASKS.test(text.replace(/\bis\b/i, ''))) return estimate(chat, marks);
        if (step === 'marks' && WAITING.test(text) && !text.includes('?')) return say(chat, named(chat, words.marksWait));
      }
      if (!step && state.estimated && state.estimated === state.programme?.key && text.split(/\s+/).length <= 8 && !ASKS.test(text.replace(/\bis\b/i, ''))) {
        // "It is CBSE" or "sorry, 96%" after the estimate: the same calculation with what was added
        const marks = marksFrom(text);
        if (marks?.percent !== undefined) return estimate(chat, marks);
        if (CBSE.test(text) && state.given) return estimate(chat, {...state.given, board: 'cbse'});
      }
      const want = wantOf(text);
      if (!want && step !== 'programme') return null;
      if (want === 'bare' && !(await onlyName(text))) return null;
      const programme = await find(text);
      if (!programme) {
        // "What about scholarships?" means the programme they chose before
        if (want === 'scholarship' && /\b(?:my|check|am i|eligib\w*|apply|get)\b/i.test(text)) return begin(chat, want);
        return null;
      }
      const again = state.programme?.key === programme.key;
      state.programme = programme;
      chat.facts.programme = programme;
      // So that "placements" means CSE placements from now on. SRU Buddy answers this tap without its model.
      if (!again) chat.tells.push({message: `I am interested in ${programme.ask}`, source: 'button'});
      const marks = marksFrom(text);
      if (marks?.percent !== undefined) state.marks = marks;
      const aim = step === 'programme' && ['join', 'bare', null].includes(want) ? state.then : want;
      if (['fees', 'scholarship'].includes(aim)) return begin(chat, aim);
      if (again && want === 'bare' && state.estimated === programme.key) return null; // they have been through this already
      if (name(chat)) return go(chat, 'join');
      const words = wording(chat);
      return askName(chat, fill(want === 'bare' ? words.chosenAsk : words.chosen, {programme: programme.name}), 'join');
    },

    /** Right after the name was given: what it was asked for, or null when nothing waits. */
    async introduced(chat) {
      const {then, programme} = chat.state;
      delete chat.state.step;
      delete chat.state.then;
      if (!programme || !then) return null;
      return go(chat, then, true);
    },

    /** Taps on these steps' own buttons. */
    async tap(chat, what) {
      switch (what) {
        case 'marks': case 'check': return begin(chat, 'scholarship');
        case 'fees': return begin(chat, 'fees');
        case 'later': return later(chat);
        default: return null;
      }
    },
  };
}
