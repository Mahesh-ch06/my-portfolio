/**
 * How SRU Buddy speaks on WhatsApp. The facts are SRU Buddy's own, word for word; what changes is everything around
 * them: a short title, times as a list, one thought per paragraph, and no sentences that belong to the website.
 */

const FILLER = /^(?:(?:happy|glad) to help(?: you)?(?: with (?:that|this))?|(?:sure|certainly|of course|absolutely)(?: thing)?|(?:great|good) question|no problem)\s*[.!,:]+\s*/i;
const FILLED = /^(?:who|what|when|where|why|which|how|is|are|can|do|does|did|will|should|tell|show|explore|check|calculate|talk|compare|view|apply|give|i|my|yes|no)\b|[?\d]/i;
/** Typed topics in these words are spelt well enough to stand as a title. */
const TOPIC_WORDS = new Set(`library timings timing hours placement placements internship internships recruiter recruiters record records package packages highest average training hostel
  hostels room rooms facilities facility fee fees structure scholarship scholarships campus life club clubs sports gym transport bus buses routes ranking rankings accreditation nirf naac
  research innovation startup incubation admission admissions process eligibility syllabus curriculum subjects labs lab faculty events festivals alumni leadership location address contact details
  food mess canteen medical health security wifi programmes programs courses undergraduate postgraduate engineering management agriculture design pg ug phd mba mca bba bca cse ece eee btech mtech
  bsc msc and of the for at in sru university documents dates calendar exams attendance holidays certificate certificates international study abroad`.split(/\s+/));

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const SMALL = new Set(['and', 'of', 'the', 'for', 'at', 'in']);
const NAMES = /^(?:nirf|naac|pg|ug|mba|mca|bba|bca|cse|ece|eee|sru)$/;

/** The title over an answer: the topic the student named, when it reads as one. A question is simply answered. */
export function titleFor(asked, source) {
  const text = String(asked || '').trim().replace(/[.!]+$/, '');
  if (!text || text.length > 40 || FILLED.test(text)) return '';
  const words = text.split(/\s+/);
  if (words.length > 5) return '';
  if (words.length < 2) return '';
  if (source === 'button') return capital(text);
  if (!words.every((word) => TOPIC_WORDS.has(word.toLowerCase()))) return '';
  return capital(words.map((word) => word.toLowerCase()).map((word) => (NAMES.test(word) ? word.toUpperCase() : SMALL.has(word) ? word : word === 'phd' ? 'PhD' : word === 'btech' ? 'B.Tech' : word === 'mtech' ? 'M.Tech' : word)).join(' '));
}

/** "The Library is open **8 to 8** on weekdays and **10 to 4** on Sundays." reads better as a small list. */
function openingHours(paragraph) {
  const found = [...paragraph.matchAll(/(?:^|(?<=[.!]\s))(?:The )?([A-Z][\w&' -]{2,40}?) (?:is|are) open \*\*([^*]+)\*\*(?: on ([^*.]+?))?(?:,? and \*\*([^*]+)\*\* on ([^*.]+?))?\.(?=\s|$)/g)];
  if (!found.length || found.map((one) => one[0]).join(' ').length < paragraph.trim().length - 2) return null;
  return found.map(([, place, first, days, second, others]) => (days || second
    ? [`**${place}**`, `- ${capital(days || 'Daily')}: **${first}**`, second && `- ${capital(others)}: **${second}**`].filter(Boolean).join('\n')
    : `**${place}**\n- **${first}**`)).join('\n\n');
}

const SENTENCE = /(?<=[a-z\d%)*’'"]{2}[.!?]\**)\s+(?=[A-Z*“])/;
const HONORIFIC = /(?:\b(?:Dr|Prof|Sri|Smt|Mr|Mrs|Ms|No|vs|approx|Rs|B|M|St|Inc|Ltd|etc)\.)$/i;
function sentences(text) {
  return text.split(SENTENCE).reduce((all, one) => {
    if (all.length && HONORIFIC.test(all.at(-1))) all[all.length - 1] += ` ${one}`;
    else all.push(one);
    return all;
  }, []);
}

const isProse = (paragraph) => !/^\s*(?:[-*•+]\s|\d+[.)]\s|#|\||>|\*\*[^*\n]+\*\*\s*$)/m.test(paragraph) && !paragraph.includes('\n');

/** Long prose becomes paragraphs of at most two sentences, which is what fits a phone. */
function shortParagraphs(paragraph) {
  if (!isProse(paragraph) || paragraph.length < 220) return paragraph;
  const all = sentences(paragraph);
  const parts = [];
  for (const one of all) {
    if (parts.length && parts.at(-1).length + one.length < 170) parts[parts.length - 1] += ` ${one}`;
    else parts.push(one);
  }
  return parts.join('\n\n');
}

/** "Books or online? I can show you the journals or the timings." The buttons below already offer that. */
function closing(paragraph, buttons) {
  if (!buttons || !isProse(paragraph) || !paragraph.includes('?')) return paragraph;
  const all = sentences(paragraph);
  const at = all.findIndex((one) => /\?\**$/.test(one));
  if (at < 0) return paragraph;
  return all.filter((one, index) => index <= at || !/^(?:I can|I could|I’ll|I'll|Here are|You can (?:also )?(?:ask|choose|pick|tap|see))\b/.test(one)).join(' ');
}

/** True when an answer is only an opener and a question, so the card's own facts have to be written out. */
export const saysNothing = (answer) => !sentences(String(answer || '').replace(FILLER, '').replace(/\n+/g, ' ')).some((one) => one.trim() && !/\?\**$/.test(one.trim()) && !/^I can\b/.test(one.trim()));

const SITE = [
  [/\b(?:Enter|Type) (your|the) ([^.\n]{3,60}?) below\./g, 'Please type $1 $2 here.'],
  [/\s*(?:,\s*)?or open (?:\*\*)?My details(?:\*\*)? from the menu/gi, ''],
  [/\b(them|it|options?|buttons?|links?|cards?|form|details|one|choices?|programmes?) (?:given |shown )?below(?=[\s.,;:!?)]|$)/gi, '$1 here'],
  [/\b(?:click|press) (?:on )?(?=the\b|\*\*|“|")/gi, 'tap '],
  [/\b(?:on|in) (?:the )?(?:card|panel|chart) (?:above|below|here)\b/gi, 'here'],
];

/**
 * @param markdown SRU Buddy's answer
 * @param options.buttons whether buttons follow it
 * @param options.title   from titleFor()
 * @param options.latin   false when it is in Telugu or Hindi letters: then only the layout is touched
 */
export function speak(markdown, {buttons = false, title = '', latin = true} = {}) {
  let text = String(markdown || '').replace(/\r\n?/g, '\n').trim();
  if (latin) {
    text = text.replace(FILLER, '');
    for (const [from, to] of SITE) text = text.replace(from, to);
  }
  const paragraphs = text.split(/\n{2,}/).filter((one) => one.trim());
  const shaped = paragraphs.map((one, index) => {
    const last = index === paragraphs.length - 1;
    return (latin && openingHours(one)) || shortParagraphs(last ? closing(one, buttons) : one);
  });
  const body = shaped.join('\n\n');
  const titled = /^(?:#+\s|\*\*[^*\n]+\*\*\s*(?:\n|$))/.test(body);
  const worth = body.length > 140 || /^\s*[-*•\d]/m.test(body);
  return title && !titled && worth ? `**${title}**\n\n${body}` : capital(body);
}
