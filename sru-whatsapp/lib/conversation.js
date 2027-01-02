import {log} from './config.js';
import {MAX_MESSAGE} from './buddy.js';
import {cardLink, cardOptions, cardPicture, cardText, isUnknown} from './cards.js';
import {toWhatsApp} from './format.js';
import {greetedIn, indianMobile, isConsent, isGreeting, isRefusal, isStop, isTopic, isYes, nameFrom, properName, read, scriptOf} from './input.js';
import {compose, openMenu} from './menu.js';
import {sessionId, turnKey} from './store.js';
import {fill, strings} from './strings.js';

const TYPING_MS = 20_000; // WhatsApp hides "typing…" after 25 seconds
const HOUR = 3_600_000;
const PER_HOUR = 60; // messages answered for one student, so that nobody uses up SRU Buddy's limit for everyone
const NAME_SAVED = {message: 'Name saved', source: 'button', extra: {contact_action: 'name_saved'}}; // as the website's form
const spaced = (phone) => `${phone.slice(0, 5)} ${phone.slice(5)}`;

/** The turn could not be finished now. The queue brings the message back a little later. */
class Later extends Error {
  name = 'Later';
}

/**
 * One chat turn. SRU Buddy decides every answer. This only carries the message over, shows the answer the WhatsApp
 * way, and does what its website does in the browser: it welcomes someone new, saves the name and asks a held question
 * again, sends the home state as a choice, collects consent for a call, and says when a counsellor takes it.
 */
export function createConversation({config, store, buddy, whatsapp, wait = (ms) => new Promise((done) => setTimeout(done, ms))}) {
  const queues = new Map();

  async function turn(chat, {message, source, extra, part}) {
    const started = Date.now();
    if (source === 'typed') await followScript(chat, message);
    const result = await buddy.ask({
      session: chat.session, conversation: chat.state.conversation, message, source, extra, key: turnKey(chat.messageId, part),
    });
    chat.buddyMs += Date.now() - started;
    chat.unreachable = !result.done && !result.notice;
    if (result.conversation) chat.state.conversation = result.conversation;
    if (result.done?.language) chat.state.language = result.done.language;
    return result;
  }

  /** Telugu typed in Telugu letters is answered in Telugu letters, and "fee entha?" in English letters. */
  async function followScript(chat, message) {
    const script = scriptOf(message);
    if (!script || script === (chat.state.script || 'Latn')) return;
    if (await buddy.writeIn(chat.session, script)) chat.state.script = script;
  }

  const wording = (chat) => strings(chat.state.language);
  const say = (chat, text, options = []) => compose(text, options, wording(chat), chat.state);

  // ---- Someone new ----

  /** The answer to a first "hi". The student can tap the name WhatsApp shares, type another, or just ask something. */
  function welcome(chat, text) {
    chat.state.language = greetedIn(text);
    chat.state.naming = true;
    const words = wording(chat);
    return say(chat, `${words.welcome}\n\n${words.askName}`, chat.name ? [{label: chat.name, id: `n|${chat.name}`}] : []);
  }

  /** Null when SRU Buddy doesn't accept it as a name, so the message is answered like any other. */
  async function meet(chat, name) {
    const saved = await buddy.saveName(chat.session, name);
    if (!saved) return null;
    const words = wording(chat);
    // SRU Buddy takes the language of typed messages only, so these count as typed
    return say(chat, fill(words.met, {name: saved}), [
      {label: words.programmes, id: `y|${words.programmesAsk}`},
      {label: words.fees, id: `y|${words.feesAsk}`},
      {label: words.placements, id: `y|${words.placementsAsk}`},
    ]);
  }

  // ---- Questions ----

  async function ask(chat, request) {
    let result = await turn(chat, request);
    let form = contactForm(result.done);
    const nameless = form && form !== result.done.name_invitation && form.missing?.[0] === 'name';
    if (nameless && chat.name && !chat.state.introduced) {
      // SRU Buddy has asked for the name in passing and now waits for it. WhatsApp knows it, so the answer comes at
      // once. "Call me Ravi" corrects it at any time.
      chat.state.introduced = true;
      if (await buddy.saveName(chat.session, chat.name)) {
        result = await turn(chat, form.held ? {...request, part: 'named'}
          : {...NAME_SAVED, part: 'named'});
        form = contactForm(result.done);
      }
    }
    const {held} = chat.state;
    let lead = '';
    if (form?.held) {
      chat.state.held = {message: request.message, source: request.source, extra: request.extra};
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

  /** Facts go above the question an answer ends with, so that the question and its buttons stay together. */
  function weave(answer, facts) {
    const at = answer.lastIndexOf('\n\n');
    const asks = at > 0 && /\?(?:\s|$)/.test(answer.slice(at)) && !answer.slice(at + 2).includes('\n');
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
      lead = words.intro;
      answer = answer.replace(/^(?:hello|hi|hey)\b[^\n.?]{0,20}!?\s*(?:\n|$)/i, '');
    }

    const form = contactForm(done);
    const compulsory = cards.includes(form); // the name and number come before anything else
    let options = compulsory ? [] : cards.flatMap((card) => cardOptions(card, words));
    if (!options.length && !compulsory) options = chips(done);
    const update = cards.find((card) => card.type === 'counsellor_update');
    // WhatsApp allows one link button, and none beside reply buttons. Then the link stays in the text.
    const link = !options.length && !form && !update && cards.map((card) => cardLink(card, words)).find(Boolean);

    const facts = cards.map((card) => toWhatsApp(cardText(card, answer, {words, button: link?.url})));
    const parts = [lead, ...weave(toWhatsApp(answer), facts)];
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
      const [missing] = form.missing || [];
      const phone = indianMobile(chat.waId);
      // Beside the question "may I know your name?", the name comes first and only a couple of topics follow.
      if (missing === 'name') chat.state.nameAsked = true;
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
    return [...pictures, ...compose(text, options, words, chat.state, {preview, link})];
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
      case 't': return ask(chat, {message: rest, source: 'button'});
      case 'y': return ask(chat, {message: rest, source: 'typed'});
      case 'n': return (await meet(chat, rest)) || ask(chat, {message: rest, source: 'typed'});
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
    const words = wording(chat);
    if (input.unsupported) return say(chat, words[input.unsupported]);
    const {naming, numberOffered, confirming, nameAsked} = chat.state;
    for (const question of ['naming', 'numberOffered', 'confirming', 'nameAsked']) delete chat.state[question];
    if (input.tap) return tap(chat, input.tap, input.title);
    if (isStop(input.text)) return say(chat, words.stopped);
    if (chat.first && isGreeting(input.text)) return welcome(chat, input.text);
    const name = naming && nameFrom(input.text);
    const met = name && await meet(chat, name);
    if (met) return met;
    if (confirming && isConsent(input.text)) return tap(chat, confirming);
    if (confirming && isRefusal(input.text)) return tap(chat, `d|${chat.state.offer.id}`);
    if (nameAsked && chat.name && isTopic(input.text) && await buddy.saveName(chat.session, chat.name)) {
      // SRU Buddy waits for a name and would greet "Events". The WhatsApp name settles that, and then it can answer.
      await turn(chat, {...NAME_SAVED, part: 'settled'});
    }
    if (numberOffered && isYes(input.text)) return ask(chat, {message: indianMobile(chat.waId), source: 'typed'});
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
    const session = sessionId(config, waId);
    const chat = {waId, session, messageId, name: properName(profileName), state: await store.load(waId), buddyMs: 0};
    if (!chat.state) {
      const known = await buddy.recover(session);
      chat.state = {conversation: known.conversation || null};
      chat.first = !known.returning;
    }
    return chat;
  }

  /** `last` and `lastSend` are false while the queue can bring the message back, so a passing fault is waited out. */
  async function handle({waId, name, message}, {delivery = 1, last = true, lastSend = last} = {}) {
    const input = read(message);
    if (!input) return null;
    const ref = store.ref(message.id);
    if (!(await store.claim(message.id, delivery > 1))) return log('duplicate', {ref});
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

      const wanted = replies.filter((one) => !one.extra).length;
      let sent = 0;
      for (const {extra, ...reply} of replies) {
        const outcome = await whatsapp.send(waId, reply, ref);
        if (outcome === 'busy' && !extra && !sent && !lastSend) throw new Later('WhatsApp');
        if (outcome === 'sent' && !extra) sent += 1;
      }
      await store.save(waId, chat.state);
      await store.finish(message.id);
      log(sent === wanted ? 'submitted' : 'not_submitted', {ref, messages: `${sent}/${wanted}`, ms: Date.now() - started});
      return chat.call?.status === 'waiting' ? () => followCall(chat, ref) : null;
    } catch (error) {
      const again = !last || (error instanceof Later && !lastSend);
      log(again ? 'will_retry' : 'turn_failed', {ref, delivery, reason: error instanceof Later ? error.message.replace(' ', '_') : error.name});
      if (again) throw error;
      await whatsapp.send(waId, {type: 'text', text: {body: strings().error}}, ref);
      return null;
    } finally {
      clearInterval(typing);
      await unlock();
    }
  }

  /** "Talk to a counsellor" rings in SRU Buddy's staff console. Says whether someone took it, as the website does. */
  async function followCall(chat, ref) {
    const words = wording(chat);
    for (let tries = Math.ceil(((chat.call.wait_seconds || 30) + 15) / 4); tries > 0; tries -= 1) {
      await wait(4000);
      const call = await buddy.call(chat.session, chat.call.request_id);
      if (!call || call.status === 'waiting') continue;
      const last4 = call.phone_last4 || chat.call.phone_last4 || '';
      const text = call.status === 'accepted'
        ? fill(call.counsellor ? words.callingNamed : words.calling, {last4, counsellor: call.counsellor})
        : fill(words.allBusy, {last4});
      await whatsapp.send(chat.waId, {type: 'text', text: {body: text}}, ref);
      return log('call_update', {ref, status: String(call.status).replace(/\W/g, '').slice(0, 20)});
    }
    return null;
  }

  /** Answers one student's messages in the order they arrived. Two at once would start two conversations. */
  return function receive(job, options) {
    const before = queues.get(job.waId) || Promise.resolve();
    const next = before.catch(() => {}).then(() => handle(job, options));
    queues.set(job.waId, next);
    const clear = () => { if (queues.get(job.waId) === next) queues.delete(job.waId); };
    next.then(clear, clear);
    return next.then((after) => after?.());
  };
}
