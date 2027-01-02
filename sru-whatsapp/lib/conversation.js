import {log} from './config.js';
import {MAX_MESSAGE} from './buddy.js';
import {cardOptions, cardText, isUnknown} from './cards.js';
import {toWhatsApp} from './format.js';
import {compose, openMenu} from './menu.js';
import {sessionId, turnKey} from './store.js';
import {fill, strings} from './strings.js';

const TYPING_MS = 20_000; // WhatsApp hides "typing…" after 25 seconds

/** The ten digits of an Indian mobile number, or null. */
function indianMobile(text) {
  const digits = String(text || '').replace(/[\s()+-]/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}
// "Ok" or "yes please" under the button that offers the student's own WhatsApp number
const AGREES = /^(?:(?:ok(?:ay)?|k|yes|yeah|yep|ya|sure|fine|please|pls|go ahead|use (?:it|this|that)|(?:use |my |this |same )+number|same|avunu|sare|haa?n?|ji|theek hai|అవును|సరే|हाँ|हां|जी|ठीक है|ஆம்|சரி|👍)[\s,.!🙏🏻-🏿]*)+$/iu;
const NAMES_SELF = /\bmy name\b|\bcall me [a-z]+$|\bnaa? peru\b|\bmera naam\b|నా పేరు|मेरा नाम|என் பெயர்/i;
const spaced = (phone) => `${phone.slice(0, 5)} ${phone.slice(5)}`;

/** A WhatsApp profile name that can be offered as the student's name. Nicknames made of symbols can't. */
function properName(text) {
  const name = String(text || '').normalize('NFC').replace(/[^\p{L}\p{M}.' ]/gu, '').replace(/\s+/g, ' ').trim();
  return /^\p{L}[\p{L}\p{M}]/u.test(name) && name.length <= 40 && name === String(text).trim() ? name : null;
}

/** What the student did: {text}, {tap, title} or {unsupported}. Null means there is nothing to answer. */
export function read(message) {
  switch (message.type) {
    case 'text': return message.text?.body?.trim() ? {text: message.text.body.trim()} : null;
    case 'interactive': {
      const reply = message.interactive?.button_reply || message.interactive?.list_reply;
      return reply ? {tap: String(reply.id), title: String(reply.title)} : null;
    }
    case 'button': return message.button?.text ? {text: message.button.text} : null;
    case 'audio': return {unsupported: 'voice'};
    case 'image': case 'video': case 'document': {
      const caption = message[message.type]?.caption?.trim();
      return caption ? {text: caption} : {unsupported: 'media'};
    }
    case 'location': case 'contacts': return {unsupported: 'media'};
    default: return null; // reactions, stickers and system notices
  }
}

/**
 * One chat turn. SRU Buddy decides every answer. This only carries the message over, shows the answer the WhatsApp
 * way, and does the three things its website does in the browser: it asks a held question again once the name is
 * given, sends the home state as a choice, and collects consent for a call. WhatsApp shares the student's name, so
 * SRU Buddy is told it and never has to stop the chat to ask.
 */
export function createConversation({config, store, buddy, whatsapp}) {
  const queues = new Map();

  async function turn(chat, {message, source, extra, part}) {
    const result = await buddy.ask({
      session: chat.session, conversation: chat.state.conversation, message, source, extra, key: turnKey(chat.messageId, part),
    });
    if (result.conversation) chat.state.conversation = result.conversation;
    if (result.done?.language) chat.state.language = result.done.language;
    return result;
  }

  const wording = (chat) => strings(chat.state.language);
  const say = (chat, text) => compose(text, [], wording(chat), chat.state);

  /** "call me Ravi" corrects it at any time. A name SRU Buddy doesn't accept is asked for as usual. */
  function introduce(chat) {
    chat.state.introduced = true;
    return turn(chat, {message: `My name is ${chat.name}`, source: 'typed', part: 'name'});
  }

  async function ask(chat, request) {
    if (chat.first && chat.name && !NAMES_SELF.test(request.message)) {
      chat.greet = (await introduce(chat)).done?.profile?.name;
    }
    let result = await turn(chat, request);
    let form = contactForm(result.done);
    let held = chat.state.held;
    const hold = () => { held = chat.state.held = {message: request.message, source: request.source, extra: request.extra}; };
    if (form && form !== result.done.name_invitation && form.missing?.[0] === 'name' && chat.name && !chat.state.introduced) {
      if (form.held) hold();
      result = await introduce(chat);
      form = contactForm(result.done);
    }
    let lead = '';
    if (form?.held) {
      hold();
    } else if (result.done && !form) {
      delete chat.state.held;
      if (held && result.done.profile?.name) {
        // SRU Buddy has only greeted them by name. The question it put aside still needs its answer.
        const greeting = toWhatsApp(result.done.answer).split(/(?<=[.!।])\s|\n/)[0];
        lead = greeting.includes('?') ? '' : greeting;
        result = await turn(chat, {...held, part: 'held'});
      }
    }
    return show(chat, result, lead);
  }

  const contactForm = (done) => (done?.cards || []).find((card) => card?.type === 'contact_details_form')
    || done?.name_invitation;

  function show(chat, {done, notice}, lead) {
    const words = wording(chat);
    if (notice) return say(chat, toWhatsApp(notice));
    if (!done) return say(chat, words.unavailable);

    const cards = (done.cards || []).filter(Boolean);
    for (const card of cards.filter(isUnknown)) log('card_not_shown', {type: String(card.type).replace(/\W/g, '').slice(0, 40)});
    let answer = done.answer || '';
    if (chat.first) {
      lead = fill(words.intro, {name: chat.greet ? ` ${chat.greet}` : ''});
      answer = answer.replace(/^(?:hello|hi|hey)\b[^\n.?]{0,20}!?\s*(?:\n|$)/i, '');
    }
    const parts = [lead, toWhatsApp(answer), ...cards.map((card) => toWhatsApp(cardText(card, answer)))];
    if (cards.some((card) => card.type === 'counsellor_connect')) parts.push(words.connecting);

    const update = cards.find((card) => card.type === 'counsellor_update');
    if (update) return offerCall(chat, callOffer(chat, update, done), parts);

    const form = contactForm(done);
    const compulsory = cards.includes(form); // the name and number come before anything else
    let options = compulsory ? [] : cards.flatMap((card) => cardOptions(card, words));
    if (!options.length && !compulsory) options = chips(done);
    if (form) {
      if (form.prompt && !answer.includes(form.prompt)) parts.push(toWhatsApp(form.prompt));
      const [missing] = form.missing || [];
      const phone = indianMobile(chat.waId);
      // Beside the question "may I know your name?", the name comes first and only a couple of topics follow.
      if (missing === 'name' && chat.name) options = [{label: chat.name, id: `y|${chat.name}`}, ...options.slice(0, 2)];
      if (missing === 'phone' && phone) {
        parts.push(words.privacy);
        options.unshift({label: fill(words.useNumber, {number: spaced(phone)}), id: `y|${phone}`});
        chat.state.numberOffered = true;
      }
    }
    const text = parts.filter(Boolean).join('\n\n');
    if (!text && !options.length) return say(chat, words.unavailable);
    const preview = cards.some((card) => card.type === 'video_recommendations');
    return compose(text, options, words, chat.state, {preview});
  }

  const chips = (done) => (done.suggestions || []).map((send) => ({label: done.suggestion_labels?.[send] || send, id: `t|${send}`}));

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
    const finish = (extra, options) => compose([...parts, ...extra].filter(Boolean).join('\n\n'), options, words, chat.state);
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
    return finish([fill(offer.question ? words.checkOn : words.callOn, {last4}), details], [
      {label: words.request, id: `c|${agreed}`}, dismiss, {label: words.change, id: `e|${offer.id}`},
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
      case 't': return ask(chat, {message: rest, source: 'button'});
      case 'y': return ask(chat, {message: rest, source: 'typed'});
      case 'm': {
        const menu = chat.state.menus?.[first];
        return menu ? openMenu(menu, words, chat.state) : ask(chat, {message: second || title, source: 'typed'});
      }
      case 'h': return ask(chat, first
        ? {message: `My home state: ${second}`, source: 'button', extra: {home_state: {choice: 'select', state_code: first}}}
        : {message: words.later, source: 'button', extra: {home_state: {choice: 'later'}}});
      case 'c': {
        delete chat.state.offer;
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
    if (input.unsupported) return say(chat, wording(chat)[input.unsupported]);
    const {numberOffered} = chat.state;
    delete chat.state.numberOffered;
    if (numberOffered && AGREES.test(input.text)) return ask(chat, {message: indianMobile(chat.waId), source: 'typed'});
    if (input.tap) return tap(chat, input.tap, input.title);
    return callDetail(chat, input.text) || ask(chat, {message: input.text.slice(0, MAX_MESSAGE), source: 'typed'});
  }

  async function handle(waId, profileName, message) {
    const input = read(message);
    if (!input || !(await store.claim(message.id))) return;
    whatsapp.typing(message.id);
    const typing = setInterval(() => whatsapp.typing(message.id), TYPING_MS);
    const started = Date.now();
    try {
      const session = sessionId(config, waId);
      const chat = {waId, session, messageId: message.id, name: properName(profileName), state: await store.load(waId)};
      if (!chat.state) {
        const known = await buddy.recover(session);
        chat.state = {conversation: known.conversation || null};
        chat.first = !known.returning;
      }
      const replies = await answer(chat, input);
      await store.save(waId, chat.state);
      clearInterval(typing);
      let sent = 0;
      for (const reply of replies) if (await whatsapp.send(waId, reply)) sent += 1;
      log(sent === replies.length ? 'answered' : 'not_answered', {
        kind: input.tap ? 'tap' : input.unsupported || 'text', messages: `${sent}/${replies.length}`, ms: Date.now() - started,
      });
    } catch (error) {
      log('turn_failed', {reason: error.name});
      await whatsapp.send(waId, {type: 'text', text: {body: strings().error}});
    } finally {
      clearInterval(typing);
    }
  }

  /** Answers one student's messages in the order they arrived. Two at once would start two conversations. */
  return function receive(waId, profileName, message) {
    const next = (queues.get(waId) || Promise.resolve()).then(() => handle(waId, profileName, message));
    queues.set(waId, next);
    return next.finally(() => { if (queues.get(waId) === next) queues.delete(waId); });
  };
}
