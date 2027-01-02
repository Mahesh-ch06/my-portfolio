/**
 * What the reports know about a message. Plain rules, so that every label can be explained. They are for the staff's
 * overview only and never decide about admission or a scholarship.
 */

const TOPICS = [
  ['scholarships', /scholar|concession|waiver|merit|స్కాలర్|छात्रवृत्ति|स्कॉलर/i],
  ['fees', /\bfees?\b|\bfess\b|tuition|\bcost\b|payment|loan|ఫీజు|फीस|kitna (?:fees|lagega)/i],
  ['hostel', /hostel|\brooms?\b|\bmess\b|accommodation|warden|హాస్టల్|हॉस्टल|छात्रावास/i],
  ['transport', /\bbus(?:es)?\b|transport|బస్|बस/i],
  ['placements', /placement|package|recruit|\bjobs?\b|salary|compan(?:y|ies)|internship|ప్లేస్‌?మెంట్|प्लेसमेंट|नौकरी/i],
  ['application', /\bapply|application|registration form|last date|deadline|documents?|admission process|దరఖాస్తు|आवेदन/i],
  ['eligibility', /eligib|cut ?off|\bmarks\b|percentage|\brank\b|eapcet|eamcet|\bjee\b|అర్హత|पात्र/i],
  ['campus visit', /campus (?:visit|tour)|visit (?:the )?campus|come to (?:the )?(?:campus|college|university)/i],
  ['events', /\bevents?\b|\bfests?\b|\bclubs?\b|cultural|hackathon|sports?\b/i],
  ['campus life', /campus|library|\blabs?\b|facilit|\bgym\b|food|canteen|wi-?fi/i],
  ['counsellor', /counsell?or|call me|talk to (?:someone|a person|staff)|human|phone number|contact|కౌన్సెలర్|काउंसलर/i],
  ['programmes', /b\.? ?tech|m\.? ?tech|\bbba\b|\bmba\b|\bbca\b|\bmca\b|b\.? ?sc|ph\.? ?d|\bcse\b|\bece\b|\beee\b|mech|civil|agri|branch|course|programme?s?\b|specialis|కోర్సు|कोर्स/i],
];
const CARD_TOPICS = {
  calculate_fee: 'fees', fee_summary: 'fees', fee_schedule: 'fees', fee_breakdown: 'fees', fee_plan: 'fees', get_special_concessions: 'scholarships',
  counsellor_board_selection: 'scholarships', academic_details_form: 'scholarships', placement_highlights: 'placements', hostel_facilities: 'hostel',
  programme_catalogue: 'programmes', course_selection: 'programmes', school_selection: 'programmes', comparison: 'programmes', curriculum: 'programmes',
  event_highlights: 'events', library_showcase: 'campus life', campus_tour: 'campus life', campus_visit_contact: 'campus visit',
  counsellor_update: 'counsellor', counsellor_connect: 'counsellor', get_contact_and_apply_links: 'application',
};

const UPSET = /\b(?:worst|useless|waste|stupid|idiot|pathetic|horrible|terrible|fed up|frustrat\w*|angry|annoy\w*|cheat\w*|fraud|scam|not (?:help(?:ing|ful)|working|satisfied)|no (?:use|response)|same (?:answer|thing|reply)|(?:already|many times) (?:told|asked|said)|don.?t understand me|chetta|bokka|bekar|bakwas)\b|చెత్త|बेकार|बकवास|[?!]{3,}/iu;
const UNSURE = /\b(?:confus\w*|not sure|don.?t (?:know|understand)|no idea|what do you mean|explain (?:again|clearly)|ardham (?:kaledu|kaaledu|kavatledu)|samajh (?:nahi|nhi))\b|అర్థం కా|समझ नहीं/iu;
const PLEASED = /\b(?:thank(?:s| ?you)?|thx|tq|great|awesome|nice|super|excellent|helpful|good|perfect|bagundi|dhanyavad\w*|shukriya)\b|ధన్యవాద|अच्छा|धन्यवाद|शुक्रिया|👍|❤|😊|🙏/iu;

export function topicOf(text, cards = []) {
  const said = TOPICS.find(([, words]) => words.test(text || ''))?.[0];
  return said || cards.map((card) => CARD_TOPICS[card?.type]).find(Boolean) || null;
}

export const isUpset = (text) => UPSET.test(text || '');

export function sentimentOf(text) {
  if (isUpset(text)) return 'unhappy';
  if (UNSURE.test(text || '')) return 'unsure';
  return PLEASED.test(text || '') ? 'positive' : 'neutral';
}

/** True when SRU Buddy had to pass a question on, or could not be reached. Those questions are worth a look. */
export const wasUnanswered = (done) => !done || Boolean(done.telemetry?.fallback_decision)
  || (done.cards || []).some((card) => card?.type === 'counsellor_update');

const DAY = 86_400_000;
const RULES = [
  [20, 'Asked for a counsellor', (c) => c.handover === 'requested' || c.handover === 'taken' || c.interests.includes('counsellor')],
  [20, 'Started or finished an application', (c) => c.application_status !== 'none'],
  [15, 'Asked how to apply', (c) => c.interests.includes('application')],
  [15, 'Chose a programme', (c) => Boolean(c.programme)],
  [15, 'Shared marks', (c) => Object.keys(c.academic || {}).length > 0],
  [10, 'Has a scholarship estimate', (c) => Boolean(c.scholarship?.sem1)],
  [5, 'Asked about fees, hostel or transport', (c) => ['fees', 'hostel', 'transport'].some((one) => c.interests.includes(one))],
  [5, 'Agreed to receive updates', (c) => c.consent === 'granted'],
  [10, 'Wrote in the last three days', (c) => c.last_inbound_at && Date.now() - new Date(c.last_inbound_at) < 3 * DAY],
  [-15, 'No message for 30 days', (c) => c.last_inbound_at && Date.now() - new Date(c.last_inbound_at) > 30 * DAY],
];

/** How engaged a student is, from 0 to 100, with the reasons. It says nothing about their marks or chances. */
export function engagement(contact) {
  const met = RULES.filter(([, , test]) => test(contact));
  return {score: Math.max(0, Math.min(100, met.reduce((sum, [points]) => sum + points, 0))), reasons: met.map(([points, text]) => ({points, text}))};
}

export const levelOf = (score) => (score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low');

/** What staff could do next for one student, most useful first. */
export function nextSteps(contact, {unanswered = [], dueFollowUp = null} = {}) {
  const steps = [];
  const open = contact.last_inbound_at && Date.now() - new Date(contact.last_inbound_at) < DAY;
  if (contact.handover === 'requested') steps.push('Call or reply: the student asked for a counsellor.');
  if (dueFollowUp) steps.push('A follow-up is due.');
  if (unanswered.length) steps.push(`Answer the open question: “${unanswered[0]}”`);
  if (contact.sentiment === 'unhappy') steps.push('The student sounded unhappy. A personal reply may help.');
  if (contact.stage === 'do_not_contact' || ['refused', 'withdrawn'].includes(contact.consent)) {
    steps.push('Do not send campaigns: the student does not want updates.');
    return steps.slice(0, 4);
  }
  if (contact.programme && !Object.keys(contact.academic || {}).length) steps.push(`Ask for Intermediate marks to estimate the ${contact.programme} scholarship.`);
  if (contact.scholarship?.sem1 && contact.application_status === 'none') steps.push('Send the application link: the student has seen a scholarship estimate.');
  if (['started', 'incomplete'].includes(contact.application_status)) steps.push('Help the student finish the application.');
  if (contact.consent === 'unknown' && open) steps.push('Ask whether SR University may send updates.');
  return steps.slice(0, 4);
}

const LANGUAGES = {en: 'English', te: 'Telugu', hi: 'Hindi', ta: 'Tamil', kn: 'Kannada', ml: 'Malayalam', mr: 'Marathi', bn: 'Bengali', or: 'Odia', gu: 'Gujarati', pa: 'Punjabi', ur: 'Urdu'};
export const languageName = (code) => LANGUAGES[code] || code || 'Not known';

/** A short account of the chat, from what the student gave and asked. Nothing in it is guessed. */
export function summarise(contact, {questions = [], unanswered = [], messages = 0} = {}) {
  const who = contact.name || 'The student';
  const lines = [];
  const about = contact.interests.filter((one) => one !== 'programmes');
  lines.push(`${who} ${contact.programme ? `is interested in ${contact.programme}` : 'has not chosen a programme yet'}${about.length ? ` and asked about ${about.slice(0, 5).join(', ')}` : ''}.`);
  const marks = contact.academic || {};
  if (marks.percent) lines.push(`Shared ${marks.percent}% in ${marks.level === 'pg' ? 'the qualifying degree' : 'Intermediate'}.`);
  if (contact.scholarship?.sem1) lines.push(`Estimate from the calculator: ${contact.scholarship.percent}% merit scholarship, semester 1 ${contact.scholarship.sem1}, semester 2 ${contact.scholarship.sem2}.`);
  if (contact.application_status !== 'none') lines.push(`Application: ${contact.application_status.replace('_', ' ')}.`);
  if (contact.handover === 'requested') lines.push(`Asked for a counsellor${contact.handover_reason ? ` (${contact.handover_reason})` : ''}.`);
  if (unanswered.length) lines.push(`Still open: “${unanswered[0]}”`);
  if (questions.length) lines.push(`Last asked: “${questions[0]}”`);
  lines.push(`${messages} message${messages === 1 ? '' : 's'} from the student${contact.language ? `, mostly in ${languageName(contact.language)}` : ''}.`);
  return lines;
}
