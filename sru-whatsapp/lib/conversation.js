import {log} from './config.js';
import {MAX_MESSAGE} from './buddy.js';
import {cardLink, cardOptions, cardPicture, cardText, isUnknown} from './cards.js';
import {toWhatsApp} from './format.js';
import {speak, titleFor} from './voice.js';
import {
  greetedIn, indianMobile, isConsent, isGreeting, isRefusal, isSomeoneElse, isStart, isStop, isThanks, isTopic, nameFrom, properName, read, scriptOf,
} from './input.js';
import {createJourney, wantOf} from './journey.js';
import {compose, openMenu, rememberPage} from './menu.js';
import {brief, linesOf, MOST_LINES} from './brief.js';
import {isUpset, sentimentOf, topicOf, wasUnanswered} from './rules.js';
import {sessionId, turnKey} from './store.js';
import {fill, strings} from './strings.js';

const TYPING_MS = 20_000; // WhatsApp hides "typing…" after 25 seconds
const HOUR = 3_600_000;
const AWAY = 12 * HOUR; // after this long, "hi" is a return and not part of the same chat
const PER_HOUR = 60; // messages answered for one student, so that nobody uses up SRU Buddy's limit for everyone
const NAME_SAVED = {message: 'Name saved', source: 'button', extra: {contact_action: 'name_saved'}}; // as the website's form
const WANTS_MORE = /^(?:(?:show|tell|give|send)(?: me)? )?(?:more|full)(?: details| info(?:rmation)?)?[.!]*$|^(?:read more|inka(?: details)?|aur(?: details)?|ఇంకా|और)$/iu;
const OWN_NAME = /^(?:(?:hi|hello|hey)[\s,!.]+)?(?:my name(?: is|'s|’s)?|naa? peru|mera naam|నా పేరు|मेरा नाम)\s+/iu;
const ASKS_NAME = /\b(?:why|what for|enduku|kyu?n|kyon)\b.{0,30}\b(?:name|peru|naam)\b|\b(?:name|peru|naam)\b.{0,15}\b(?:why|enduku|kyu?n|kyon|necessary|needed|compulsory|mandatory)\b|పేరు\s+ఎందుకు|ఎందుకు.{0,20}పేరు|नाम\s+क्यों|क्यों.{0,20}नाम/iu;
const ASKS_NUMBER = /\b(?:how|where|why|who)\b.{0,25}\b(?:get|got|have|know|find|gave|store|sav\w+)\b.{0,15}\bmy (?:phone |mobile |whatsapp )?(?:number|contact)\b|\bna number\b.{0,20}\b(?:ela|ekkada)\b|నా నంబర్.{0,20}(?:ఎలా|ఎక్కడ)|मेरा नंबर.{0,20}(?:कैसे|कहाँ|कहां)/iu;
const SKIPS = /^(?:skip|skip (?:it|this)|i (?:do ?n[o'’]?t|don.t|won.t|will not) (?:want to |wish to )?(?:tell|say|share|give)\b.{0,20}|no name|later|cheppanu|చెప్పను|नहीं बताऊ\S*)[\s.!]*$/iu;
const spaced = (phone) => `${phone.slice(0, 5)} ${phone.slice(5)}`;

/** The turn could not be finished now. The queue brings the message back a little later. */
class Later extends Error {
  name = 'Later';
}

/**
 * One chat turn. SRU Buddy decides every answer. This only carries the message over, shows the answer the WhatsApp
 * way, and does what its website does in the browser: it welcomes someone new, saves the name and asks a held question
 * again, sends the home state as a choice, collects consent for a call, and says when a counsellor takes it. The steps
 * from a course to a scholarship estimate are in journey.js.
 *
 * The store may also have `silent(waId)` (a person answers this chat now), `learn(waId, facts)` (what this turn showed
 * about the student) and `forget(waId)` (the number has changed hands).
 */
export function createConversation({config, store, buddy, whatsapp, wait = (ms) => new Promise((done) => setTimeout(done, ms)), follow = null}) {
  const queues = new Map();
  const silent = async (waId) => Boolean(await store.silent?.(waId));

  /**
   * WhatsApp already shows whose number this is, so it goes onto the student's SRU Buddy profile before the first
   * question. The chat never asks for it. Saving it requests no call and agrees to nothing.
   */
  async function shareNumber(chat) {
    const phone = indianMobile(chat.waId);
    if (!chat.state.numbered && phone && await buddy.savePhone(chat.session, phone)) chat.state.numbered = true;
  }

  async function turn(chat, {message, source, extra, part}) {
    const started = Date.now();
    await shareNumber(chat);
    if (source === 'typed') await followScript(chat, message);
    const result = await buddy.ask({
      session: chat.session, conversation: chat.state.conversation, message, source, extra, key: turnKey(chat.messageId, part),
    });
    chat.buddyMs += Date.now() - started;
    chat.unreachable = !result.done && !result.notice;
    if (result.conversation) chat.state.conversation = result.conversation;
    if (result.done?.language) chat.state.language = result.done.language;
    if (result.done?.profile?.name) chat.state.name = result.done.profile.name;
    return result;
  }

  /** Telugu typed in Telugu letters is answered in Telugu letters, and "fee entha?" in English letters. */
  async function followScript(chat, message) {
    const script = scriptOf(message);
    if (!script || script === (chat.state.script || 'Latn')) return;
    if (await buddy.writeIn(chat.session, script)) chat.state.script = script;
  }

  const wording = (chat) => strings(chat.state.language);
  const say = (chat, text, options = []) => reply(chat, text, options);

  /** Every reply goes through here, so that none is too long for a phone. The rest of a long one is a tap away. */
  function reply(chat, text, options, {link = null, preview = false, keep = ''} = {}) {
    const words = wording(chat);
    const {now, rest, label} = brief(text, MOST_LINES - linesOf(keep) - (link ? 2 : 0));
    if (!rest) return compose([now, keep].filter(Boolean).join('\n\n'), options, words, chat.state, {link, preview});
    const few = options.length <= 3 && options.every((one) => one.id && !one.detail);
    const more = {label: words[label], id: rememberPage(chat.state, rest, options, chat.asked)};
    return compose([now, link && `${link.label}: ${link.url}`, keep].filter(Boolean).join('\n\n'), [more, ...(few ? options.slice(0, 2) : options)], words, chat.state, {preview});
  }

  /** The next part of a long answer, for its button or for a typed "more". */
  function nextPage(chat, key = Object.keys(chat.state.pages || {}).at(-1)) {
    const page = chat.state.pages?.[key];
    return page ? reply(chat, page.text, page.options) : null;
  }

  /** The first reply of all says who is answering, whatever the student began with. */
  const opening = (chat, text, options) => say(chat, chat.first && !/SRU Buddy/.test(text) ? `${wording(chat).intro}\n\n${text}` : text, options);

  const journey = createJourney({config, buddy, say: opening, wording, shareNumber});

  // ---- Greetings and names ----

  const starters = (words) => [
    {label: words.programmes, id: `y|${words.programmesAsk}`},
    {label: words.fees, id: 'j|fees'},
    {label: words.placements, id: `y|${words.placementsAsk}`},
  ];

  /** The answer to a first "hi": who this is, and where to begin. The name is asked for once it is useful. */
  function welcome(chat, text) {
    chat.state.language = greetedIn(text) || chat.state.language;
    const words = wording(chat);
    return say(chat, fill(words.hello, {name: chat.state.name ? ` ${chat.state.name}` : ''}), starters(words));
  }

  /** "Hi" from someone who was here before. It picks up where the chat stopped. */
  function welcomeBack(chat, text) {
    chat.state.language = greetedIn(text) || chat.state.language;
    const words = wording(chat);
    const {name, topic, programme} = chat.state;
    const greeting = {name: name ? `, ${name}` : ''};
    if (!topic && !programme) return say(chat, fill(words.backPlain, greeting), starters(words));
    const own = ['scholarships', 'fees', 'placements', 'eligibility', 'application'].includes(topic);
    const about = programme && (own || !topic || topic === 'programmes')
      ? [programme.course, own && (topic === 'application' ? words.topics.application.replace(/^your /, '') : words.topics[topic])].filter(Boolean).join(' ')
      : words.topics[topic] || topic;
    return say(chat, fill(words.back, {...greeting, topic: about}), [
      {label: words.continueIt, id: 'j|continue'},
      {label: words.exploreCourses, id: `y|${words.programmesAsk}`},
      {label: words.counsellor, id: 't|Talk to a counsellor'},
    ]);
  }

  /** Goes on with what the chat was last about. */
  async function resume(chat) {
    const {topic, programme, estimated} = chat.state;
    if (programme && estimated !== programme.key && (!topic || ['scholarships', 'programmes', 'eligibility'].includes(topic))) return journey.begin(chat, 'scholarship');
    const about = [programme?.ask, topic !== 'programmes' && topic].filter(Boolean).join(' ') || 'SR University';
    return ask(chat, {message: `Tell me more about ${about}`, source: 'button'});
  }

  /** Null when SRU Buddy doesn't accept it as a name, so the message is answered like any other. */
  async function meet(chat, name) {
    const saved = await buddy.saveName(chat.session, name);
    if (!saved) return null;
    chat.state.name = saved;
    chat.facts.name = saved;
    const met = fill(wording(chat).met, {name: saved});
    const {waiting} = chat.state;
    if (!waiting) return (await journey.introduced(chat)) || opening(chat, met, starters(wording(chat)));
    // A question was put aside for the name. It is answered now, without having to be asked again.
    delete chat.state.waiting;
    delete chat.state.step;
    const {held, ...request} = waiting;
    const result = await withNumber(chat, await turn(chat, held ? {...request, part: 'held'} : {...NAME_SAVED, part: 'named'}));
    chat.asked = request.message;
    return show(chat, result, saved && result.done?.answer?.includes(saved) ? '' : met.split('\n\n')[0]);
  }

  /** "Why do you need my name?" and "how do you have my number?" get a straight answer, and "skip" is respected. */
  function aboutDetails(chat, text) {
    const words = wording(chat);
    if (ASKS_NUMBER.test(text)) return say(chat, words.whyNumber);
    if (chat.state.step !== 'name') return null;
    if (ASKS_NAME.test(text)) return say(chat, words.whyName, nameTap(chat));
    if (!SKIPS.test(text) && !isRefusal(text)) return null;
    for (const open of ['step', 'then', 'waiting']) delete chat.state[open];
    return say(chat, words.noName, starters(words).filter((one) => one.id !== 'j|fees'));
  }

  const nameTap = (chat) => (chat.name ? [{label: chat.name, id: `n|${chat.name}`}] : []);

  /** SRU Buddy needs the number for this after all, for instance because it was asleep before. It gets it unasked. */
  async function withNumber(chat, result) {
    const phone = indianMobile(chat.waId);
    // With a number saved, the question is for another one: "change my number"
    return phone && contactForm(result.done)?.missing?.[0] === 'phone' && !result.done.profile?.phone ? turn(chat, {message: phone, source: 'typed', part: 'number'}) : result;
  }

  /** The phone has a new owner, or is shared. The next person starts with a clean page. */
  async function someoneElse(chat) {
    await buddy.forget(chat.session);
    const {language, script} = chat.state;
    chat.state = {language, script, step: 'name'};
    chat.forgotten = true;
    return say(chat, wording(chat).newPerson);
  }

  // ---- Questions ----

  async function ask(chat, request) {
    const result = await withNumber(chat, await turn(chat, request));
    const form = contactForm(result.done);
    chat.done = result.done || null;
    chat.asked = request.message;
    chat.source = request.source;
    if (form?.missing?.[0] === 'name' && (form.held || form !== result.done.name_invitation)) {
      // SRU Buddy answers this once it knows the name. One short question, and the answer follows by itself.
      const {message, source, extra} = request;
      Object.assign(chat.state, {step: 'name', waiting: {message, source, ...(extra && {extra}), held: Boolean(form.held)}});
      const words = wording(chat);
      return opening(chat, words.own ? words.askNameFirst : toWhatsApp([result.done.answer, form.prompt].filter(Boolean).join('\n\n')), nameTap(chat));
    }
    if (result.done?.profile?.name) delete chat.state.waiting;
    return show(chat, result, chat.upset ? wording(chat).sorry : '');
  }

  const contactForm = (done) => (done?.cards || []).find((card) => card?.type === 'contact_details_form')
    || done?.name_invitation;

  /** An answer without the opening sentences whose facts the card below it shows anyway. */
  function untold(answer, shown) {
    const [first, ...rest] = answer.split(/\n{2,}/);
    const facts = [...first.matchAll(/\*\*([^*]+)\*\*/g)].map((one) => one[1]);
    const covered = facts.length > 0 && !/[\d₹]/.test(first) && facts.every((one) => shown.toLowerCase().includes(one.toLowerCase().replace(/^paid /, '')));
    return covered && rest.length ? rest.join('\n\n') : answer;
  }

  /** Facts go above the question an answer ends with, so that the question and its buttons stay together. */
  function weave(answer, facts) {
    const at = answer.lastIndexOf('\n\n');
    const asks = at > 0 && /\?(?:\s|$)/.test(answer.slice(at)) && !answer.slice(at + 2).includes('\n');
    if (at < 0 && /\?$/.test(answer) && !answer.includes('\n')) return [...facts, answer];
    return asks ? [answer.slice(0, at), ...facts, answer.slice(at + 2)] : [answer, ...facts];
  }

  function show(chat, {done, notice}, lead) {
    const words = wording(chat);
    if (notice) return say(chat, toWhatsApp(notice));
    if (!done) return say(chat, words.unavailable);

    const cards = (done.cards || []).filter(Boolean);
    for (const card of cards.filter(isUnknown)) log('card_not_shown', {type: String(card.type).replace(/\W/g, '').slice(0, 40)});
    let answer = done.answer || '';
    if (chat.first && !/SRU Buddy/.test(answer)) {
      lead = [words.intro, lead].filter(Boolean).join('\n\n');
      answer = answer.replace(/^(?:hello|hi|hey)\b[^\n.?]{0,20}!?\s*(?:\n|$)/i, '');
    }

    const form = contactForm(done);
    const compulsory = cards.includes(form); // SRU Buddy needs this detail before anything else
    let options = compulsory ? [] : cards.flatMap((card) => cardOptions(card, words));
    if (!options.length && !compulsory) options = chips(done);
    const update = cards.find((card) => card.type === 'counsellor_update');
    // WhatsApp allows one link button, and none beside reply buttons. Then the link stays in the text.
    const link = !options.length && !form && !update && cards.map((card) => cardLink(card, words)).find(Boolean);

    const texts = cards.map((card) => cardText(card, answer, {words, button: link?.url}));
    // Facts a card lists in full are not told twice
    const told = texts.join('\n').length > 120 ? untold(answer, JSON.stringify(cards)) : answer;
    const spoken = speak(told, {buttons: Boolean(options.length), title: lead ? '' : titleFor(chat.asked, chat.source), latin: !/[\u0900-\u0dff]/.test(answer)});
    const parts = [lead, ...weave(toWhatsApp(spoken), texts.map(toWhatsApp))];
    const live = cards.find((card) => card.type === 'counsellor_connect');
    if (live) {
      parts.push(words.connecting);
      chat.call = live.data;
    }
    const picture = cards.map((card) => cardPicture(card, config.siteUrl)).find(Boolean);
    const pictures = [];
    if (picture && !chat.state.pictures?.includes(picture)) {
      chat.state.pictures = [...(chat.state.pictures || []), picture].slice(-20);
      pictures.push({type: 'image', image: {link: picture}, extra: true});
    }
    if (update) {
      // The website's own button for this has another name
      return offerCall(chat, callOffer(chat, update, done), parts.map((part) => part?.replace('Confirm request', words.request)));
    }

    if (form) {
      if (form.prompt && !answer.includes(form.prompt)) parts.push(toWhatsApp(form.prompt));
      // Beside the question "may I know your name?", the name comes first and only a couple of topics follow.
      if (form.missing?.[0] === 'name') chat.state.nameAsked = true;
      if (form.missing?.[0] === 'name' && chat.name) options = [{label: chat.name, id: `y|${chat.name}`}, ...options.slice(0, 2)];
    }
    if (chat.upset && !form && !live && options.length < 3) options = [...options, {label: words.counsellor, id: 't|Talk to a counsellor'}];
    const text = parts.filter(Boolean).join('\n\n');
    if (!text && !options.length) return say(chat, words.unavailable);
    const preview = cards.some((card) => card.type === 'video_recommendations');
    return [...pictures, ...reply(chat, text, options, {preview, link})];
  }

  // "Continue my fee estimate" is the website's own way back into its form
  const chips = (done) => (done.suggestions || []).filter((send) => !/^↩/.test(send)).map((send) => ({label: done.suggestion_labels?.[send] || send, id: `t|${send}`}));

  // ---- A call from a counsellor. Nothing is requested until the student has seen the name, number and question. ----

  const callOffer = (chat, card, done) => {
    const missing = card.missing || [];
    return {
      id: card.offer_id, last4: card.phone_last4 || '', question: card.callback_only ? '' : card.question || '',
      needs: missing, name: missing.includes('name') ? chat.name : done.profile?.name,
      phone: missing.includes('phone') ? indianMobile(chat.waId) : null,
    };
  };

  function offerCall(chat, offer, parts = []) {
    const words = wording(chat);
    chat.state.offer = offer;
    delete chat.state.awaiting;
    const finish = (extra, options) => reply(chat, parts.filter(Boolean).join('\n\n'), options, {keep: extra.join('\n\n')});
    const dismiss = {label: words.dismiss, id: `d|${offer.id}`};
    if (offer.needs.includes('name') && !offer.name) {
      chat.state.awaiting = 'name';
      return finish([words.askName], [dismiss]);
    }
    if (offer.needs.includes('phone') && !offer.phone) {
      chat.state.awaiting = 'phone';
      return finish([words.askPhone], [dismiss]);
    }
    const last4 = offer.phone?.slice(-4) || offer.last4;
    const details = [
      offer.name && `${words.name}: *${offer.name}*`,
      offer.phone && `${words.mobile}: *${spaced(offer.phone)}*`,
      offer.question && `${words.question}: ${offer.question}`,
    ].filter(Boolean).join('\n');
    // The button itself carries the details shown above it, so what is sent is always what was agreed to.
    const agreed = [offer.id, offer.last4, offer.needs.includes('name') ? offer.name : '', offer.phone || ''].join('|');
    chat.state.confirming = `c|${agreed}`;
    return finish([fill(offer.question ? words.checkOn : words.callOn, {last4}), details], [
      {label: words.request, id: chat.state.confirming}, dismiss, {label: words.change, id: `e|${offer.id}`},
    ]);
  }

  /** A name or number typed for the call. Null when the student has moved on to something else. */
  function callDetail(chat, text) {
    const {awaiting, offer} = chat.state;
    if (!awaiting || !offer) return null;
    if (awaiting === 'name') {
      const name = properName(text.replace(/^(?:my name is|i am|i'm|this is)\s+/i, ''));
      if (name && name.split(' ').length <= 4) return offerCall(chat, {...offer, name});
    } else {
      const phone = indianMobile(text);
      if (phone) return offerCall(chat, {...offer, phone});
      if (/^[\d\s()+-]+$/.test(text)) return say(chat, wording(chat).badPhone);
    }
    delete chat.state.awaiting;
    return null;
  }

  // ---- Taps ----

  async function tap(chat, id, title) {
    const [kind, first = '', second = '', third = '', fourth = ''] = id.split('|');
    const rest = id.slice(2);
    const words = wording(chat);
    switch (id[1] === '|' ? kind : '') {
      case 't': return (/^(?:calculate|check)\b/i.test(rest) && wantOf(rest) === 'scholarship' && await journey.typed(chat, rest)) || ask(chat, {message: rest, source: 'button'});
      case 'y': return ask(chat, {message: rest, source: 'typed'});
      case 'n': return (await meet(chat, rest)) || ask(chat, {message: rest, source: 'typed'});
      case 'j': return first === 'continue' ? resume(chat)
        : (await journey.tap(chat, first)) || ask(chat, {message: first === 'fees' ? 'Fees and scholarships' : 'Check my scholarship', source: 'button'});
      case 'o': return journey.agree(chat, first === 'yes');
      case 'm': {
        const menu = chat.state.menus?.[first];
        return menu ? openMenu(menu, words, chat.state) : ask(chat, {message: second || title, source: 'typed'});
      }
      case 'v': return nextPage(chat, first) || ask(chat, {message: second ? `Tell me more about ${second}` : title, source: 'typed'});
      case 'h': return ask(chat, first
        ? {message: `My home state: ${second}`, source: 'button', extra: {home_state: {choice: 'select', state_code: first}}}
        : {message: words.later, source: 'button', extra: {home_state: {choice: 'later'}}});
      case 'c': {
        delete chat.state.offer;
        chat.facts.call = true;
        return ask(chat, {
          message: 'Request a counsellor update', source: 'button',
          extra: {counsellor_update: {
            offer_id: first, consent: true, phone_last4: second || null, ...(third && {name: third}), ...(fourth && {phone: fourth}),
          }},
        });
      }
      case 'd': {
        delete chat.state.offer;
        delete chat.state.awaiting;
        await buddy.decline({session: chat.session, conversation: chat.state.conversation, offer: first});
        return say(chat, words.declined);
      }
      case 'e':
        if (chat.state.offer?.id !== first) return ask(chat, {message: 'Request a call', source: 'typed'});
        chat.state.awaiting = 'phone';
        return say(chat, words.askPhone);
      default: return ask(chat, {message: title, source: 'typed'}); // a button sent before this version
    }
  }

  async function answer(chat, input) {
    const words = wording(chat);
    if (input.unsupported) return say(chat, words[input.unsupported]);
    if (input.tap?.startsWith('v|')) return tap(chat, input.tap, input.title); // reading on answers no question
    const {step, confirming, nameAsked} = chat.state;
    for (const question of ['confirming', 'nameAsked']) delete chat.state[question];
    if (input.tap) return tap(chat, input.tap, input.title);
    const {text} = input;
    if (isStop(text)) {
      chat.state.consent = 'withdrawn';
      chat.facts.consent = 'withdrawn';
      delete chat.state.step;
      return say(chat, words.stopped);
    }
    if (isStart(text) && (['refused', 'withdrawn'].includes(chat.state.consent) || !isGreeting(text))) return journey.agree(chat, true);
    if (isSomeoneElse(text, chat.state.name)) return someoneElse(chat);
    if (isGreeting(text)) {
      if (chat.first) return welcome(chat, text);
      if (chat.away) return welcomeBack(chat, text);
    }
    const more = !step && !confirming && WANTS_MORE.test(text) && nextPage(chat);
    if (more) return more;
    const told = aboutDetails(chat, text);
    if (told) return told;
    const name = (step === 'name' || OWN_NAME.test(text)) && nameFrom(text);
    if (name && OWN_NAME.test(text)) chat.state.language = greetedIn(text) || chat.state.language;
    const met = name && await meet(chat, name);
    if (met) return met;
    if (step === 'name') delete chat.state.step;
    delete chat.state.waiting;
    if (isThanks(text) && !step && !confirming && !chat.state.asked && chat.state.name && (chat.state.consent || 'unknown') === 'unknown') {
      return journey.updates(chat, fill(words.youAreWelcome, {name: chat.state.name}));
    }
    if (confirming && isConsent(input.text)) return tap(chat, confirming);
    if (confirming && isRefusal(input.text)) return tap(chat, `d|${chat.state.offer.id}`);
    // SRU Buddy waits for a name and would greet "Events". As a sentence it is a question again.
    if (nameAsked && isTopic(text)) return ask(chat, {message: `Tell me about ${text}`, source: 'typed'});
    const stepped = confirming || nameAsked || chat.state.awaiting ? null : await journey.typed(chat, text);
    if (stepped) return stepped;
    chat.upset = isUpset(text) && Date.now() - (chat.state.sorryAt || 0) > 6 * HOUR;
    if (chat.upset) chat.state.sorryAt = Date.now();
    return callDetail(chat, input.text) || ask(chat, {message: input.text.slice(0, MAX_MESSAGE), source: 'typed'});
  }

  /** Null once a student has sent more in an hour than anyone types. They are told once. */
  function paced(chat) {
    const {state} = chat;
    const now = Date.now();
    const recent = (state.times || []).filter((time) => now - time < HOUR);
    if (recent.length >= PER_HOUR) {
      const told = state.slowed;
      state.slowed = true;
      return told ? [] : say(chat, wording(chat).slow);
    }
    state.times = [...recent, now];
    delete state.slowed;
    return null;
  }

  // ---- One message, from start to finish ----

  async function open(waId, profileName, messageId) {
    const state = await store.load(waId);
    const session = sessionId(config, waId, state?.epoch);
    const chat = {waId, session, messageId, name: properName(profileName), state, buddyMs: 0, facts: {}, tells: [], topic: null};
    if (!state || (!state.conversation && !state.lastAt)) {
      // Nothing is kept about this chat. SRU Buddy may still know the student, for instance from before this service.
      const [known, {name, phone}] = await Promise.all([buddy.recover(session), buddy.known(session)]);
      chat.state = {...state, conversation: known.conversation || null, ...(name && {name}), ...(phone && {numbered: true})};
      chat.first = !known.returning;
    }
    chat.away = !chat.first && Date.now() - (chat.state.lastAt || 0) > AWAY;
    return chat;
  }

  /** What this turn showed about the student, for the CRM and the reports. Nothing here changes the answer. */
  function lesson(chat, input) {
    const said = input.text || input.title || '';
    const profile = chat.done?.profile || {};
    const topic = chat.topic || topicOf(chat.asked || said, chat.done?.cards);
    if (topic && !isGreeting(said)) chat.state.topic = topic;
    return {
      ...chat.facts, topic, profile, language: chat.state.language || null, sentiment: input.tap ? null : sentimentOf(said),
      asked: Boolean(chat.asked), unanswered: Boolean(chat.asked) && wasUnanswered(chat.done), forgotten: Boolean(chat.forgotten),
      person: topic === 'counsellor' && Boolean(chat.asked) && (/counsell?or|call me|talk to/i.test(chat.asked) || Boolean(chat.call)),
    };
  }

  /** `last` and `lastSend` are false while the queue can bring the message back, so a passing fault is waited out. */
  async function handle({waId, name, message}, {delivery = 1, last = true, lastSend = last} = {}) {
    const input = read(message);
    if (!input) return null;
    const ref = store.ref(message.id);
    if (!(await store.claim(message.id, delivery > 1))) return log('duplicate', {ref});
    if (await silent(waId)) {
      await store.finish(message.id);
      return log('left_to_staff', {ref});
    }
    const started = Date.now();
    whatsapp.typing(message.id);
    const typing = setInterval(() => whatsapp.typing(message.id), TYPING_MS);
    const unlock = await store.lock(waId);
    try {
      const chat = await open(waId, name, message.id);
      const replies = paced(chat) || await answer(chat, input);
      if (chat.unreachable && !last) throw new Later('SRU Buddy');
      const kind = input.tap ? 'tap' : input.unsupported || 'text';
      log('reply_ready', {ref, kind, delivery, buddy_ms: chat.buddyMs, ms: Date.now() - started});
      clearInterval(typing);
      if (await silent(waId)) { // someone took the chat over while the answer was being written
        await store.finish(message.id);
        return log('left_to_staff', {ref});
      }

      const wanted = replies.filter((one) => !one.extra).length;
      let sent = 0;
      for (const [part, {extra, ...reply}] of replies.entries()) {
        const outcome = await whatsapp.send(waId, reply, ref, {messageId: message.id, part});
        if (outcome === 'busy' && !extra && !sent && !lastSend) throw new Later('WhatsApp');
        if (outcome === 'sent' && !extra) sent += 1;
      }
      const facts = lesson(chat, input);
      chat.state.lastAt = Date.now();
      await store.save(waId, chat.state);
      await store.learn?.(waId, facts, message.id);
      await store.finish(message.id);
      log(sent === wanted ? 'submitted' : 'not_submitted', {ref, messages: `${sent}/${wanted}`, ms: Date.now() - started});
      for (const [index, one] of chat.tells.entries()) await tell(chat, one, index);
      if (chat.call?.status !== 'waiting') return null;
      const call = {waId, session: chat.session, language: chat.state.language || null, call: chat.call, ref};
      return follow ? follow(call) : () => followCall(call);
    } catch (error) {
      const again = !last || (error instanceof Later && !lastSend);
      log(again ? 'will_retry' : 'turn_failed', {ref, delivery, reason: error instanceof Later ? error.message.replace(' ', '_') : error.name});
      if (again) throw error;
      await whatsapp.send(waId, {type: 'text', text: {body: strings().error}}, ref, {messageId: message.id, part: 'error'});
      await store.finish(message.id);
      return null;
    } finally {
      clearInterval(typing);
      await unlock();
    }
  }

  /** Tells SRU Buddy what the student gave in a step of ours. Its answer is not shown: the student has had theirs. */
  async function tell(chat, {message, source}, index) {
    const {done, conversation} = await buddy.ask({
      session: chat.session, conversation: chat.state.conversation, message, source, key: turnKey(chat.messageId, `told${index}`),
    });
    if (!done && !conversation) return;
    chat.state.conversation = conversation || chat.state.conversation;
    await store.save(chat.waId, chat.state);
  }

  /** "Talk to a counsellor" rings in SRU Buddy's staff console. The words for how it went, or null while it rings. */
  async function callUpdate({session, language, call: {request_id: request, phone_last4: last = ''}}) {
    const call = await buddy.call(session, request);
    if (!call || call.status === 'waiting') return null;
    const words = strings(language);
    const last4 = call.phone_last4 || last;
    return {status: String(call.status).replace(/\W/g, '').slice(0, 20), text: call.status === 'accepted'
      ? fill(call.counsellor ? words.callingNamed : words.calling, {last4, counsellor: call.counsellor})
      : fill(words.allBusy, {last4})};
  }

  /** Says whether someone took the call, as the website does. */
  async function followCall(job) {
    for (let tries = Math.ceil(((job.call.wait_seconds || 30) + 15) / 4); tries > 0; tries -= 1) {
      await wait(4000);
      const update = await callUpdate(job);
      if (!update) continue;
      await whatsapp.send(job.waId, {type: 'text', text: {body: update.text}}, job.ref, {messageId: job.ref, part: 'call'});
      return log('call_update', {ref: job.ref, status: update.status});
    }
    return null;
  }

  /** Answers one student's messages in the order they arrived. Two at once would start two conversations. */
  function receive(job, options) {
    const before = queues.get(job.waId) || Promise.resolve();
    const next = before.catch(() => {}).then(() => handle(job, options));
    queues.set(job.waId, next);
    const clear = () => { if (queues.get(job.waId) === next) queues.delete(job.waId); };
    next.then(clear, clear);
    return next.then((after) => (typeof after === 'function' ? after() : undefined));
  }
  return Object.assign(receive, {callUpdate});
}
