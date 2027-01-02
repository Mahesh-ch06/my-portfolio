/**
 * SRU Buddy's website draws some facts and choices as cards. Here they become text (Markdown, like the answers) and
 * menu options. A card the answer already puts into words is left out, as it is in the website's chat bubble.
 */
import {details} from './brief.js';
import {saysNothing} from './voice.js';

const list = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);
const tap = (send, label = send, detail) => ({label, detail, id: `t|${send}`});

/** The two totals, unless the answer gives them, with what they are made of one tap away. */
const semesters = (items, answer = '') => {
  const found = list(items).filter((one) => one.total);
  const totals = found.every((one) => answer.includes(one.total)) ? '' : found.map((one) => `**Semester ${one.semester}: ${one.total}**`).join('\n');
  const parts = found.filter((one) => list(one.items).length)
    .map((one) => [`**Semester ${one.semester}: ${one.total}**`, ...one.items.map((item) => `- ${item.item}: ${item.amount}`)].join('\n')).join('\n\n');
  return [totals, details(parts, 'feeBreakup')].filter(Boolean).join('\n\n');
};

const TEXT = {
  calculate_fee: ({data = {}}, answer) => semesters([{semester: 1, ...data.semester_1}, {semester: 2, ...data.semester_2}], answer),

  fee_schedule: (card, answer) => TEXT.fee_summary(card, answer),
  // Fees are shown by semester on WhatsApp, so the cards' yearly totals are left out.
  fee_summary: ({data = {}}, answer) => semesters(data.semesters, answer),

  fee_breakdown: ({title, items, semesters: split, scholarship_note: note}) => [
    `**${title}**`,
    list(split).length && semesters(split),
    !list(split).length && list(items).map((item) => `- ${item.category}: **${item.amount}**${item.frequency ? ` ${item.frequency.toLowerCase()}` : ''}`).join('\n'),
    note,
  ].filter(Boolean).join('\n\n'),

  /** The website's table, cut down to what helps a student choose on a phone. What is the same for all is said once. */
  comparison: ({columns}) => {
    const all = list(columns);
    const same = all.length > 1 && all.every((one) => one.eligibility === all[0].eligibility) && all[0].eligibility;
    const about = (title, read) => (all.some(read) ? [`**${title}**`, ...all.filter(read).map((one) => `- ${one.name}: ${read(one)}`)].join('\n') : '');
    return [
      ...all.map((one) => [`**${one.name}**`, one.careers && `- You can become: ${one.careers.split(', ').slice(0, 2).join(', ')}`, one.eligibility && !same && `- Eligibility: ${one.eligibility}`].filter(Boolean).join('\n')),
      same && `**Eligibility for ${all.length === 2 ? 'both' : 'all'}:** ${same}`,
      details([
        about('Career options', (one) => (one.careers?.split(', ').length > 2 ? one.careers.replace(/\.$/, '') : '')),
        about('What you study', (one) => one.focus?.replace(/\.$/, '')), about('Strengths', (one) => one.key_advantage?.replace(/\.$/, '')),
      ].filter(Boolean).join('\n\n')),
    ].filter(Boolean).join('\n\n');
  },

  library_showcase: ({hours, stats}) => {
    const times = list(hours).filter((one) => one.label && one.value);
    // "Reading Hall open till 10 PM" among the figures repeats the Reading Hall's hours
    const figures = list(stats).filter((one) => one.label && one.value
      && !times.some((time) => String(one.label).toLowerCase().startsWith(String(time.label).toLowerCase())));
    return [...times, ...figures].map((one) => `- **${one.label}:** ${one.value}`).join('\n');
  },

  placement_highlights: ({top_mnc_offers: offers}, answer) => {
    const top = list(offers).filter((one) => one.company && Number(one.offers) > 0)
      .sort((a, b) => b.offers - a.offers).slice(0, 5);
    if (!top.length || top.every((one) => answer.includes(one.company))) return '';
    return `**Most offers by company** (as reported by SRU)\n${top.map((one) => `- ${one.company}: ${Number(one.offers).toLocaleString('en-IN')}`).join('\n')}`;
  },

  /** The figures on the website's placement card. Hostel cards only repeat what the answer describes. */
  campus_guide: ({topic, highlights: found = {}, groups}, answer, {words}) => {
    if (topic !== 'placements') {
      // The answer normally describes these. When it says nothing, the card's own list does.
      if (!saysNothing(answer)) return '';
      return list(groups).map((group) => [`**${group.label}**`, ...list(group.items).slice(0, 5).map((one) => `- ${one.title || one}`)].join('\n')).join('\n\n');
    }
    const best = list(found.years).find((one) => one.package === found.highest);
    const years = found.highest ? [] : list(found.years).map((one) => [one.year, one.package, one.company && ` (${one.company})`]);
    const figures = [
      ...years,
      [words.highest, found.highest, best && ` (${best.company}, ${best.year})`], [words.average, found.average],
      [words.offers, found.offers], [words.recruiters, found.recruiters], [words.internships, found.internships],
    ].filter(([, value]) => value && !answer.includes(value)).map(([label, value, more]) => `- ${label}: **${value}**${more || ''}`);
    const names = list(list(groups)[0]?.items).slice(0, 5);
    return [
      figures.length && `**${words.highlights}**\n${figures.join('\n')}`,
      names.length && names.some((name) => !answer.includes(name)) && `**${words.topPackages}:** ${names.join(', ')}`,
      figures.length && found.includes_internships && `*${words.withInternships}*`,
    ].filter(Boolean).join('\n\n');
  },

  video_recommendations: ({videos}, answer) => list(videos).filter((one) => one.url && !answer.includes(one.url)).slice(0, 2)
    .map((one) => `▶️ ${one.title}\n${one.url}`).join('\n\n'),

  curriculum: ({title, structure}) => [title && `**${title}**`, ...list(structure).map((one) => [
    `**${[String(one.category).replace(/\s*\([^()]*\)$/, ''), one.credits].filter(Boolean).join(' · ')}**`,
    list(one.courses).join(', '),
  ].join('\n'))].filter(Boolean).join('\n\n'),

  event_highlights: ({items}, answer) => list(items).filter((one) => one.title && !answer.includes(one.title)).slice(0, 5)
    .map((one) => [`**${one.title}**${one.when ? ` · ${one.when}` : ''}`, one.summary, one.video_url && `▶️ ${one.video_url}`]
      .filter(Boolean).join('\n')).join('\n\n'),

  fee_plan: ({data = {}}) => data.share_text,

  find_faculty: ({data = {}}, answer) => list(data.faculty).filter((one) => !answer.includes(one.name)).slice(0, 6)
    .map((one) => `**${one.name}**\n${[one.position || one.designation, one.profile_url].filter(Boolean).join('\n')}`).join('\n\n'),

  get_contact_and_apply_links: ({data = {}}, answer, {button}) => [
    data.apply_online && data.apply_online !== button && !answer.includes(data.apply_online) && `Apply: ${data.apply_online}`,
    data.phone && !answer.includes(data.phone) && `Admissions: ${data.phone}`,
  ].filter(Boolean).join('\n'),

  home_state_form: ({description}, answer) => (answer.includes(description) ? '' : description),
  home_away_card: ({message}) => message,

  campus_visit_contact: ({phone, visit_page: page, address}, answer, {button}) => [
    phone && !answer.includes(phone) && `Campus visits: ${phone}`,
    page && page !== button && !answer.includes(page) && page,
    address && !answer.includes(address) && address,
  ].filter(Boolean).join('\n'),
};

// Most students come from these states. Any other can simply be typed.
const NEARBY = ['TG', 'AP', 'MH', 'KA', 'TN', 'OD', 'CG', 'KL', 'BR'];
const choices = ({options}) => list(options).map((one) => tap(one.value || one.label, one.label, one.desc));
const concession = ({category, per_year: amount}) => tap(`Apply the "${category}" concession to my fee`, category, amount && `${amount} a year`);

const OPTIONS = {
  counsellor_board_selection: choices,
  counsellor_stage_selection: choices,
  counsellor_route_selection: choices,
  counsellor_choice: choices,
  counsellor_program_selection: ({programs}) => list(programs).map((one) => tap(one.value || one.name, one.name)),
  school_selection: ({schools}) => list(schools).map((one) => tap(one.name)),
  course_selection: ({programs_ug: ug, programs_pg: pg}) => [...list(ug), ...list(pg)].map((one) => tap(one.name)),

  programme_catalogue: ({groups, switch: other}) => [
    ...list(groups).map(({label, programs}) => {
      const options = list(programs).map((one) => tap(one.message || one.label || one.name, one.label || one.name));
      return options.length === 1 ? options[0] : {label, options};
    }),
    other?.message && tap(other.message),
  ].filter(Boolean),

  get_special_concessions: ({data = {}}) => [
    ...(list(data.groups).length
      ? data.groups.map((group) => ({label: group.title, detail: group.hint, options: list(group.items).map(concession)}))
      : list(data.all_categories).map(concession)),
    tap('None of these apply'),
  ],

  home_state_form: ({options}, words) => [
    ...list(options).filter((one) => NEARBY.includes(one.code)).sort((a, b) => NEARBY.indexOf(a.code) - NEARBY.indexOf(b.code))
      .map((one) => ({label: one.name, id: `h|${one.code}|${one.name}`})),
    {label: words.later, id: 'h||'},
  ],

  home_away_card: ({actions}) => list(actions).filter((one) => one.prompt || one.message)
    .map((one) => tap(one.prompt || one.message, one.title, one.description)),
};

// The answer already says what these show, or they only decorate it.
const COVERED = new Set([
  'fee_tuition', 'fee_structure_detailed', 'concession_fee', 'counsellor_marks_input', 'contact_details_form',
  'counsellor_update', 'counsellor_connect', 'hostel_facilities', 'campus_tour', 'campus_links',
  'agent_plan', 'programs_offered', 'application_ad', 'welcome_actions', 'profile',
]);

/** A card type this file doesn't know yet, worth a line in the log. */
export const isUnknown = (card) => !TEXT[card.type] && !OPTIONS[card.type] && !COVERED.has(card.type);
export const cardText = (card, answer, context = {}) => TEXT[card.type]?.(card, answer, context) || '';
export const cardOptions = (card, words) => OPTIONS[card.type]?.(card, words) || [];

const secure = (url) => (/^https:\/\/\S+$/i.test(url) && url.length <= 2000 ? url : null);
const LINKS = {
  get_contact_and_apply_links: ({data = {}}, words) => ({label: words.apply, url: data.apply_online}),
  campus_visit_contact: ({visit_page: url}, words) => ({label: words.planVisit, url}),
};

/** The page a card's main button opens, for WhatsApp's own link button. */
export function cardLink(card, words) {
  const link = LINKS[card.type]?.(card, words);
  return link && secure(link.url) ? link : null;
}

/** The poster on a card. WhatsApp shows only JPEG and PNG pictures. */
export function cardPicture(card, site) {
  const path = String(card.poster?.image_url || '');
  return /\.(?:png|jpe?g)$/i.test(path) ? secure(path.startsWith('/') ? site + path : path) : null;
}
