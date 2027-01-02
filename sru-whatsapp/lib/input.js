// What a student's message is, before SRU Buddy reads it. Only the few things WhatsApp itself needs are recognised
// here: a greeting that opens a chat, a name or number that was just asked for, "ok" to a button, and "stop".

/** The ten digits of an Indian mobile number, or null. */
export function indianMobile(text) {
  const digits = String(text || '').replace(/[\s()+-]/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** A WhatsApp profile name that can be offered as the student's name. Nicknames made of symbols can't. */
export function properName(text) {
  const name = String(text || '').normalize('NFC').replace(/[^\p{L}\p{M}.' ]/gu, '').replace(/\s+/g, ' ').trim();
  return /^\p{L}[\p{L}\p{M}]/u.test(name) && name.length <= 40 && name === String(text).trim() ? name : null;
}

const END = '[\\s,.!?…🙏👋👍🏻-🏿]*$';
const GREETING = new RegExp('^(?:(?:hi+|hello+|hey+|hai+|helo|hlo|namaste|namaskara?m?|vanakkam|good (?:morning|afternoon|evening)|start'
  + '|హాయ్|హలో|నమస్తే|నమస్కారం|नमस्ते|नमस्कार|हाय|हेलो|हैलो|வணக்கம்)[\\s,.!]*)+'
  + `(?:sru(?: buddy)?|buddy|sir|madam|mam|there|everyone|andi)?${END}`, 'iu');
// "Ok" or "yes please" under the button that offers the student's own WhatsApp number
const AGREES = /^(?:(?:ok(?:ay)?|k|yes|yeah|yep|ya|sure|fine|please|pls|go ahead|use (?:it|this|that)|(?:use |my |this |same )+number|same|avunu|sare|haa?n?|ji|theek hai|అవును|సరే|हाँ|हां|जी|ठीक है|ஆம்|சரி|👍)[\s,.!🙏🏻-🏿]*)+$/iu;
// The last two are the button on the Telugu and Hindi templates
const STOPS = new RegExp(`^(?:stop|unsubscribe|opt[ -]?out|stop (?:messages?|messaging me)|మెసేజ్‌లు ఆపండి|मैसेज बंद करें)${END}`, 'iu');

// A call is only asked for on a clear yes. "Ok" can just mean "I see".
const CONSENTS = new RegExp(`^(?:(?:yes|yeah|yep|sure|confirm(?: request)?|(?:please )?(?:request (?:a |the )?call|call me)|send it|avunu|haan|అవును|हाँ|हां|ஆம்)(?:[\\s,.!]+(?:please|pls|sir|madam|andi|ji))?[\\s,]*)+${END}`, 'iu');
const REFUSES = new RegExp(`^(?:no|nope|not now|no,? (?:thanks|thank you)|later|don[’']?t call(?: me)?|vaddu|nahi|వద్దు|नहीं|வேண்டாம்)${END}`, 'iu');

export const isConsent = (text) => CONSENTS.test(text);
export const isRefusal = (text) => REFUSES.test(text);
export const isGreeting = (text) => GREETING.test(text);
export const isYes = (text) => AGREES.test(text);
export const isStop = (text) => STOPS.test(text);

/** The language of a greeting, where its script leaves no doubt. SRU Buddy works it out for everything else. */
export function greetedIn(text) {
  if (/\p{Script=Telugu}/u.test(text)) return {language: 'te', script: 'Telu'};
  if (/\p{Script=Devanagari}/u.test(text)) return {language: 'hi', script: 'Deva'};
  return null;
}

const SCRIPTS = ['Telu', 'Deva', 'Taml', 'Knda', 'Mlym', 'Beng', 'Gujr', 'Guru', 'Orya', 'Arab'];
const WRITTEN = SCRIPTS.map((code) => [code, new RegExp(`\\p{Script=${code}}`, 'u')]);

/** The script a message is written in. Null when a word or two of English letters ("CSE", "ok") doesn't tell. */
export function scriptOf(text) {
  const [code] = WRITTEN.find(([, letter]) => letter.test(text)) || [];
  return code || (text.trim().split(/\s+/).filter((word) => /[a-z]/i.test(word)).length > 2 ? 'Latn' : null);
}

const SAYS_NAME = /^(?:(?:hi|hello|hey)[\s,!.]+)?(?:my name(?: is|'s|’s)?|i am|i'm|i’m|im|this is|it's|it’s|call me|you can call me|naa? peru|mera naam|నా పేరు|मेरा नाम)\s+/iu;
// Words that open a question about the university. SRU Buddy refuses most others that are not names.
const TOPIC = /^(?:about|hostel\w*|fees?|adm\w+|apply\w*|b|branch\w*|bus\w*|campus\w*|career\w*|clubs?|compan\w+|compare\w*|counsel\w+|courses?|cut\w*|degree\w*|deadline\w*|details?|documents?|education|engineering|events?|exams?|explore|facult\w+|facilit\w+|food|gym|how|info\w*|intern\w*|jobs?|labs?|last|library|loans?|location|m|mess|packages?|photos?|placements?|prog\w+|rank\w*|recruit\w+|research|results?|rooms?|sch\w+|seats?|sports?|stud\w+|syllabus|talk|tech|tell|telugu|hindi|english|tamil|timings?|tour|transport\w*|tuition|university|sru?|videos?|visit|website|ela|entha|kitna|kaise)$/iu;

/** The name in an answer to "How can I address you?", or null when the student wrote about something else. */
export function nameFrom(text) {
  const said = SAYS_NAME.test(text);
  const name = properName(text.replace(SAYS_NAME, '').replace(/\s+(?:here|hai|hoon|hu|है|andi)$/iu, '').replace(/[.!\s]+$/, ''));
  if (!name || name.split(' ').length > 3) return null;
  return said || !name.split(' ').some((word) => TOPIC.test(word)) ? name : null;
}

/** "Events" or "campus photos": a short question that could pass for a name where a name was asked for. */
export function isTopic(text) {
  const words = (properName(text.trim()) || '').split(' ');
  return words.length <= 3 && words.some((word) => TOPIC.test(word));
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
