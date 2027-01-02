import {found, is, pick, Refused} from './check.js';
import {APPLICATION, STAGES} from './people.js';

const words = is.list(is.text({most: 200}), {most: 60});
/** What a list of students can be narrowed down by. Segments, campaigns, automations and the contact list all use it. */
export const FILTERS = {
  search: is.text({most: 100, empty: true}),
  programmes: words, stages: is.list(is.oneOf(...STAGES), {most: 9}), applications: is.list(is.oneOf(...APPLICATION), {most: 7}),
  consent: is.list(is.oneOf('unknown', 'granted', 'refused', 'withdrawn'), {most: 4}),
  languages: words, states: words, districts: words, years: words, tags: words, without_tags: words, interests: words,
  sources: is.list(is.oneOf('whatsapp', 'crm', 'import', 'manual'), {most: 4}),
  score_from: is.whole({high: 100}), active_days: is.whole({low: 1, high: 730}), quiet_days: is.whole({low: 1, high: 730}), new_days: is.whole({low: 1, high: 730}),
  has_estimate: is.flag, asked_scholarship: is.flag, wants_hostel: is.flag, wants_transport: is.flag, wants_person: is.flag, no_programme: is.flag,
  campaign: is.object({id: is.whole({low: 1}), did: is.oneOf('received', 'read', 'not_read', 'replied', 'not_replied', 'failed')}),
  ids: is.list(is.whole({low: 1}), {most: 20_000}),
};
export const filtersFrom = (body) => pick(body || {}, FILTERS);

const like = (text) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;
const REACHED = `r.status IN ('sent', 'delivered', 'read')`;
const DID = {
  received: REACHED, read: `r.status = 'read'`, not_read: `r.status IN ('sent', 'delivered')`, replied: 'r.replied_at IS NOT NULL',
  not_replied: `${REACHED} AND r.replied_at IS NULL`, failed: `r.status = 'failed'`,
};

/** The SQL for some filters, on a contact called `c`. `values` is the list of parameters it adds to. */
export function where(filters, values = []) {
  const tests = [];
  const add = (sql, value) => { values.push(value); tests.push(sql.replaceAll('?', `$${values.length}`)); };
  const f = filters || {};
  if (f.search) {
    const digits = f.search.replace(/\D/g, '');
    if (digits.length >= 4 && digits.length >= f.search.length - 6) add('c.wa_id LIKE ?', like(digits));
    else add(`(c.name ILIKE ? OR c.profile_name ILIKE ? OR c.programme ILIKE ? OR c.application_id ILIKE ?)`, like(f.search));
  }
  const lists = {programmes: 'programme', stages: 'stage', applications: 'application_status', consent: 'consent', languages: 'language', states: 'state', districts: 'district', years: 'academic_year', sources: 'source'};
  for (const [name, column] of Object.entries(lists)) {
    if (f[name]?.length) add(name === 'programmes' ? '(c.programme = ANY(?) OR c.programme_key = ANY(?))' : `c.${column} = ANY(?)`, f[name]);
  }
  if (f.tags?.length) add('c.tags && ?::text[]', f.tags);
  if (f.without_tags?.length) add('NOT c.tags && ?::text[]', f.without_tags);
  if (f.interests?.length) add('c.interests && ?::text[]', f.interests);
  if (f.score_from) add('c.score >= ?', f.score_from);
  if (f.active_days) add('c.last_inbound_at > now() - make_interval(days => ?)', f.active_days);
  if (f.quiet_days) add('c.last_inbound_at < now() - make_interval(days => ?)', f.quiet_days);
  if (f.new_days) add('c.created_at > now() - make_interval(days => ?)', f.new_days);
  if (f.ids?.length) add('c.id = ANY(?::bigint[])', f.ids);
  if (f.has_estimate !== undefined) tests.push(`${f.has_estimate ? '' : 'NOT '}(c.scholarship ? 'sem1')`);
  if (f.asked_scholarship) tests.push(`('scholarships' = ANY(c.interests) OR c.scholarship ? 'sem1')`);
  if (f.wants_hostel) tests.push('c.hostel');
  if (f.wants_transport) tests.push('c.transport');
  if (f.wants_person) tests.push(`c.handover = 'requested'`);
  if (f.no_programme) tests.push('c.programme IS NULL');
  if (f.campaign) add(`EXISTS (SELECT FROM campaign_recipients r WHERE r.contact_id = c.id AND r.campaign_id = ? AND ${DID[f.campaign.did || 'received']})`, f.campaign.id);
  return {sql: tests.length ? tests.join(' AND ') : 'true', values};
}

/** Who may get a message that the student did not just ask for. */
export const MAY_WRITE = `c.consent = 'granted' AND c.stage NOT IN ('do_not_contact', 'rejected', 'lost')`;

/** How many students a list holds, and how many of them may be written to. */
export const sizeOf = (db, filters) => {
  const {sql, values} = where(filters);
  return db.one(`SELECT count(*) AS total, count(*) FILTER (WHERE ${MAY_WRITE}) AS reachable, count(*) FILTER (WHERE c.consent = 'unknown') AS unknown,
    count(*) FILTER (WHERE c.consent IN ('refused', 'withdrawn')) AS opted_out FROM contacts c WHERE ${sql}`, values);
};

export function createSegments(db) {
  const fields = {name: is.text({most: 80}), description: is.text({most: 300, empty: true}), filters: is.object(FILTERS)};
  const taken = (error) => { throw error.code === '23505' ? new Refused(409, 'There is already a segment with this name.', {field: 'name'}) : error; };
  const segments = {
    async list() {
      const rows = await db.q('SELECT * FROM segments ORDER BY name LIMIT 300');
      return Promise.all(rows.map(async (row) => ({...row, size: await sizeOf(db, row.filters)})));
    },
    get: async (id) => found(await db.one('SELECT * FROM segments WHERE id = $1', [id]), 'This segment'),
    async create(body, actor) {
      const {name, description = null, filters} = pick(body, fields, ['name', 'filters']);
      return db.one('INSERT INTO segments (name, description, filters, created_by) VALUES ($1, $2, $3, $4) RETURNING *', [name, description, filters, actor]).catch(taken);
    },
    async change(id, body) {
      const next = {...await segments.get(id), ...pick(body, fields)};
      return db.one('UPDATE segments SET name = $2, description = $3, filters = $4, updated_at = now() WHERE id = $1 RETURNING *', [id, next.name, next.description, next.filters]).catch(taken);
    },
    async remove(id) {
      const used = await db.one(`SELECT name FROM campaigns WHERE (audience->>'segment_id')::bigint = $1 AND status IN ('draft', 'scheduled', 'preparing') LIMIT 1`, [id]);
      if (used) throw new Refused(409, `The campaign “${used.name}” uses this segment.`);
      found(await db.one('DELETE FROM segments WHERE id = $1 RETURNING id', [id]), 'This segment');
    },
  };
  return segments;
}
