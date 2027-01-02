/** An answer for the CRM that is not a fault of ours. Its message is shown to the staff member as it is. */
export class Refused extends Error {
  constructor(status, message, more = {}) {
    super(message);
    this.status = status;
    this.more = more;
  }
}

const label = (name) => name.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
const bad = (name, what) => { throw new Refused(422, `${label(name)} ${what}.`, {field: name}); };

/** Checks of one value each. They give the cleaned value back. */
export const is = {
  text: ({most = 200, least = 1, empty = false} = {}) => (name, value) => {
    if (empty && (value === null || value === '')) return null;
    if (typeof value !== 'string' || value.trim().length < least) bad(name, 'is needed');
    if (value.trim().length > most) bad(name, `can have at most ${most} characters`);
    return value.trim().normalize('NFC');
  },
  oneOf: (...choices) => (name, value) => (choices.includes(value) ? value : bad(name, `must be one of: ${choices.filter(Boolean).join(', ')}`)),
  flag: (name, value) => (typeof value === 'boolean' ? value : bad(name, 'must be on or off')),
  whole: ({low = 0, high = Number.MAX_SAFE_INTEGER, empty = false} = {}) => (name, value) => {
    if (empty && value === null) return null;
    return Number.isInteger(value) && value >= low && value <= high ? value : bad(name, `must be a whole number from ${low} to ${high}`);
  },
  amount: (name, value) => (value === null ? null : Number.isFinite(value) && value >= 0 && value <= 1e9 ? value : bad(name, 'must be an amount in rupees')),
  time: ({empty = true, future = false} = {}) => (name, value) => {
    if (empty && (value === null || value === '')) return null;
    const at = new Date(value);
    if (typeof value !== 'string' || Number.isNaN(at.getTime())) bad(name, 'must be a date and time');
    if (future && at.getTime() < Date.now() - 60_000) bad(name, 'must be in the future');
    return at;
  },
  list: (each, {most = 100} = {}) => (name, value) => {
    if (!Array.isArray(value) || value.length > most) bad(name, `must be a list of at most ${most}`);
    return value.map((one, index) => each(`${name} ${index + 1}`, one));
  },
  object: (fields) => (name, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) bad(name, 'is not complete');
    return pick(value, fields);
  },
  any: (_, value) => value,
};

/** Takes only the known fields from a request. A field that is missing is left out, unless it is `needed`. */
export function pick(body, fields, needed = []) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Refused(400, 'The request is not complete.');
  const known = {};
  for (const [name, test] of Object.entries(fields)) {
    if (body[name] !== undefined) known[name] = test(name, body[name]);
    else if (needed.includes(name)) bad(name, 'is needed');
  }
  return known;
}

export const found = (row, what = 'This') => row || (() => { throw new Refused(404, `${what} no longer exists.`); })();
export const rowId = (text) => (/^\d{1,15}$/.test(text || '') ? Number(text) : found(null));

/** A time range for reports, in whole days in India. At most two years. */
export function period(query, days = 30) {
  const DAY = 86_400_000;
  const IST = 5.5 * 3_600_000;
  const day = (text) => (/^\d{4}-\d\d-\d\d$/.test(text || '') ? Date.parse(`${text}T00:00:00+05:30`) : NaN);
  const today = Math.floor((Date.now() + IST) / DAY) * DAY - IST;
  let to = day(query.to);
  let from = day(query.from);
  to = Number.isNaN(to) ? today : to;
  from = Number.isNaN(from) ? to - (days - 1) * DAY : from;
  if (from > to) throw new Refused(422, 'The first day must be before the last day.');
  if (to - from > 731 * DAY) throw new Refused(422, 'Choose at most two years.');
  return {from: new Date(from), until: new Date(to + DAY), days: Math.round((to - from) / DAY) + 1};
}
