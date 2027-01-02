/** The settings staff can change in the CRM, with their starting values and what is allowed. */
const number = (low, high, whole = true) => (value) => (typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high && (!whole || Number.isInteger(value)) ? null : `must be ${whole ? 'a whole number' : 'a number'} from ${low} to ${high}`);
const text = (most) => (value) => (typeof value === 'string' && value.length <= most ? null : `must be text of at most ${most} characters`);
const clock = (value) => (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) ? null : 'must be a time such as 09:00');
const onOff = (value) => (typeof value === 'boolean' ? null : 'must be on or off');
const website = (value) => (value === '' || /^https:\/\/[^\s]{4,400}$/.test(value) ? null : 'must be a full https:// address');
const nothingOr = (test) => (value) => (value === null ? null : test(value));
const webLink = (value) => website(value) || (value === '' ? 'is needed' : null);

const FIELDS = {
  // Sending
  sendRate: [10, number(1, 60)], // campaign messages a second. Meta allows 80 in all, and replies need room.
  dailyLimit: [250, number(1, 1_000_000)], // students a campaign may reach in 24 hours. 250 is Meta's first step.
  quietFrom: ['20:00', clock],
  quietTo: ['09:00', clock],
  automationGap: [12, number(0, 720)], // hours between an automatic message and the last one from a campaign or another automation
  // Money, in rupees and without tax
  monthlyBudget: [0, number(0, 100_000_000)], // 0 means that no paid campaign can start
  campaignLimit: [0, number(0, 100_000_000)], // the most one campaign may cost; 0 means only the month's budget counts
  alertAt: [80, number(10, 100)], // percent of the budget
  rateMarketing: [0.8631, number(0, 1000, false)],
  rateUtility: [0.115, number(0, 1000, false)],
  rateAuthentication: [0.115, number(0, 1000, false)],
  rateService: [0.115, number(0, 1000, false)],
  freeService: [1000, number(0, 1_000_000)], // free replies a month for each number
  ratesFrom: ['India rate card for January 2027, as published by WhatsApp providers', text(200)],
  ratesCheckedOn: ['2027-01-02', (value) => (/^\d{4}-\d\d-\d\d$/.test(value) ? null : 'must be a date')],
  hostingCost: [0, number(0, 10_000_000, false)], // what Render charges a month, entered from its bill
  aiCost: [null, nothingOr(number(0, 10_000, false))], // rupees per SRU Buddy answer; empty while it is not known
  // Personal details in messages
  applyLink: ['https://admission.sru.edu.in/', webLink],
  paymentLink: ['', website], // the university's own payment page; empty switches payment buttons off
  admissionYear: ['2027', (value) => (/^20\d\d(?:-\d\d)?$/.test(value) ? null : 'must be a year such as 2027 or 2027-28')],
  // Chats
  askConsent: [true, onOff],
  keepMessages: [730, number(30, 3650)], // days
  quickReplies: [[
    {title: 'We will call you', text: 'Thank you, {{student_name}}. Our admissions counsellor will call you shortly.'},
    {title: 'Application link', text: 'You can apply online here: {{application_link}}'},
    {title: 'Ask for marks', text: 'Could you share your Intermediate marks or percentage? I can then check your scholarship.'},
  ], (value) => (Array.isArray(value) && value.length <= 50 && value.every((one) => one && typeof one.title === 'string' && one.title.trim() && one.title.length <= 60
    && typeof one.text === 'string' && one.text.trim() && one.text.length <= 1000) ? null : 'must each have a title and a text')],
};

export const DEFAULTS = Object.fromEntries(Object.entries(FIELDS).map(([name, [value]]) => [name, value]));

export function createPreferences(db) {
  let kept = null;
  let until = 0;
  const prefs = {
    /** `fresh` reads them anew: another server may have changed them a moment ago. Money is always decided that way. */
    async get({fresh = false} = {}) {
      if (!fresh && kept && Date.now() < until) return kept;
      const rows = await db.q('SELECT name, value FROM settings');
      kept = {...DEFAULTS, ...Object.fromEntries(rows.filter((row) => row.name in FIELDS).map((row) => [row.name, row.value]))};
      until = Date.now() + 5000;
      return kept;
    },
    /** What is wrong with the given values, by name. Empty when they can be saved. */
    faults: (changes) => Object.fromEntries(Object.entries(changes)
      .map(([name, value]) => [name, FIELDS[name] ? FIELDS[name][1](value) : 'is not a setting']).filter(([, fault]) => fault)),
    async save(changes, actor) {
      await db.tx(async (t) => {
        for (const [name, value] of Object.entries(changes)) {
          await t.q(`INSERT INTO settings (name, value, updated_by) VALUES ($1, $2, $3)
            ON CONFLICT (name) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = now()`, [name, JSON.stringify(value), actor]);
        }
      });
      kept = null;
      return prefs.get();
    },
  };
  return prefs;
}

/** The time of day in India, as "HH:MM". */
export const indianClock = (at = new Date()) => new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(at);

/** True when campaigns should wait, so that nobody gets one at night. */
export function isQuiet({quietFrom, quietTo}, at = new Date()) {
  if (quietFrom === quietTo) return false;
  const now = indianClock(at);
  return quietFrom > quietTo ? now >= quietFrom || now < quietTo : now >= quietFrom && now < quietTo;
}
