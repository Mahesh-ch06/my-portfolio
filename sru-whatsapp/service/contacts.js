import {levelOf, nextSteps, summarise} from '../lib/rules.js';
import {filtersFrom, MAY_WRITE, where} from './audience.js';
import {found, is, pick, Refused} from './check.js';
import {APPLICATION, change, record, rescore, setApplication, setConsent, setStage, STAGES, waNumber} from './people.js';
import {readTable} from './sheets.js';

const LIST = `c.id, c.wa_id, c.name, c.profile_name, c.language, c.programme, c.specialisation, c.stage, c.application_status, c.application_id, c.consent, c.score, c.sentiment, c.tags,
  c.interests, c.state, c.district, c.academic_year, c.source, c.ai_enabled, c.handover, c.taken_by, c.lead_id, c.counsellor_name, c.last_message, c.last_direction, c.last_message_at, c.last_inbound_at, c.created_at`;
const SORT = {recent: 'c.last_message_at DESC NULLS LAST, c.id DESC', score: 'c.score DESC, c.id DESC', name: 'lower(c.name) NULLS LAST, c.id', new: 'c.id DESC'};
const maybe = (most) => is.text({most, empty: true});
const TAG = (name, value) => is.text({most: 40})(name, value).replace(/[,\s]+/g, ' ');

export const EXPORT = [
  ['Name', (c) => c.name || c.profile_name], ['WhatsApp number', (c) => `+${c.wa_id}`], ['Programme', (c) => c.programme], ['Language', (c) => c.language], ['Lead status', (c) => c.stage],
  ['Application', (c) => c.application_status], ['Application number', (c) => c.application_id], ['Consent', (c) => c.consent], ['Engagement', (c) => c.score], ['State', (c) => c.state],
  ['District', (c) => c.district], ['Academic year', (c) => c.academic_year], ['Tags', (c) => c.tags], ['Interests', (c) => c.interests], ['Counsellor', (c) => c.counsellor_name],
  ['Source', (c) => c.source], ['Last message', (c) => c.last_message_at], ['Added', (c) => c.created_at],
];

/** What a column of an uploaded list can hold, and the headings that usually mean it. */
export const COLUMNS = {
  phone: /^(?:whats ?app|mobile|phone|contact|cell)(?: ?(?:no|num|number))?\.?$|whatsapp|mobile|phone/i, name: /^(?:student|full|candidate)?\s*name$|name/i,
  programme: /programme?|course|branch/i, state: /^state$/i, district: /district/i, academic_year: /academic ?year|admission ?year|batch/i,
  application_id: /application ?(?:id|no|number)|app ?id/i, application_status: /application ?status/i, language: /language/i, counsellor_name: /counsell?or/i, tags: /^tags?$/i,
};

export function createContacts({db, crm, log}) {
  const one = async (id) => found(await db.one('SELECT c.* FROM contacts c WHERE c.id = $1', [id]), 'This contact');

  async function addTag(t, ids, tag, actor) {
    await t.q(`WITH changed AS (UPDATE contacts SET tags = array_append(tags, $2) WHERE id = ANY($1) AND NOT $2 = ANY(tags) AND cardinality(tags) < 50 RETURNING id)
      INSERT INTO events (contact_id, type, detail, actor) SELECT id, 'tagged', jsonb_build_object('tag', $2::text), $3 FROM changed`, [ids, tag, actor]);
  }

  const contacts = {
    one,

    async list(filters, {page = 1, size = 50, sort = 'recent'} = {}) {
      const {sql, values} = where(filters);
      const [rows, total] = await Promise.all([
        db.q(`SELECT ${LIST} FROM contacts c WHERE ${sql} ORDER BY ${SORT[sort] || SORT.recent} LIMIT ${size} OFFSET ${(page - 1) * size}`, values),
        db.one(`SELECT count(*) AS total FROM contacts c WHERE ${sql}`, values),
      ]);
      return {items: rows.map((row) => ({...row, level: levelOf(row.score)})), total: total.total, page, size};
    },

    /** All rows for a download, in parts, so that a large list doesn't fill the memory at once. */
    async all(filters, most = 100_000) {
      const {sql, values} = where(filters);
      const rows = [];
      let after = 0;
      while (rows.length < most) {
        const part = await db.q(`SELECT ${LIST} FROM contacts c WHERE (${sql}) AND c.id > $${values.length + 1} ORDER BY c.id LIMIT 5000`, [...values, after]);
        rows.push(...part);
        if (part.length < 5000) break;
        after = part.at(-1).id;
      }
      return rows;
    },

    /** Everything about one student, for the profile and the panel beside a chat. */
    async profile(id) {
      const contact = await rescore(db, id) && await one(id);
      found(contact, 'This contact');
      const [events, notes, followUps, campaigns, talk, twins] = await Promise.all([
        db.q('SELECT id, type, detail, actor, at FROM events WHERE contact_id = $1 ORDER BY id DESC LIMIT 60', [id]),
        db.q('SELECT id, body, actor, created_at FROM notes WHERE contact_id = $1 ORDER BY id DESC LIMIT 50', [id]),
        db.q('SELECT id, due_at, kind, note, message, status, reason, created_by, created_at FROM follow_ups WHERE contact_id = $1 ORDER BY due_at DESC LIMIT 30', [id]),
        db.q(`SELECT c.id, c.name, r.status, r.reason, r.sent_at, r.replied_at, r.converted_at FROM campaign_recipients r JOIN campaigns c ON c.id = r.campaign_id
          WHERE r.contact_id = $1 ORDER BY r.sent_at DESC NULLS LAST LIMIT 20`, [id]),
        db.q(`SELECT body, insight FROM messages WHERE contact_id = $1 AND direction = 'in' AND insight->>'asked' = 'true' ORDER BY id DESC LIMIT 30`, [id]),
        contact.name ? db.q(`SELECT id, wa_id, name, programme FROM contacts WHERE id <> $1 AND lower(name) = lower($2) AND (programme IS NOT DISTINCT FROM $3 OR lead_id = $4) LIMIT 5`,
          [id, contact.name, contact.programme, contact.lead_id]) : [],
      ]);
      const count = (await db.one(`SELECT count(*) AS total FROM messages WHERE contact_id = $1 AND direction = 'in'`, [id])).total;
      const questions = talk.map((row) => row.body).filter(Boolean);
      const unanswered = talk.filter((row) => row.insight?.unanswered).map((row) => row.body).slice(0, 5);
      const dueFollowUp = followUps.find((row) => row.status === 'due') || null;
      const {memory: _, ...shown} = contact;
      return {
        ...shown, level: levelOf(contact.score), events, notes, follow_ups: followUps, campaigns, questions: questions.slice(0, 8), unanswered, possible_duplicates: twins,
        summary: summarise(contact, {questions, unanswered, messages: count}), next_steps: nextSteps(contact, {unanswered, dueFollowUp}), messages: count,
        reachable: contact.consent === 'granted' && !['do_not_contact', 'rejected', 'lost'].includes(contact.stage),
      };
    },

    async add(body, actor) {
      const given = pick(body, {phone: is.text({most: 30}), name: maybe(80), programme: maybe(160), consent: is.flag, consent_source: maybe(200)}, ['phone']);
      const waId = waNumber(given.phone);
      if (!waId) throw new Refused(422, 'This is not a full mobile number.', {field: 'phone'});
      if (given.consent && !given.consent_source) throw new Refused(422, 'Say how the student agreed to get messages.', {field: 'consent_source'});
      return db.tx(async (t) => {
        const row = await t.one(`INSERT INTO contacts (wa_id, name, programme, source) VALUES ($1, $2, $3, 'manual') ON CONFLICT (wa_id) DO NOTHING RETURNING *`, [waId, given.name || null, given.programme || null]);
        if (!row) throw new Refused(409, 'This number is already in the list.', {id: (await t.one('SELECT id FROM contacts WHERE wa_id = $1', [waId])).id});
        await record(t, row.id, 'added', {}, actor);
        if (given.consent) await setConsent(t, row.id, 'granted', given.consent_source, actor);
        return row;
      });
    },

    /** Corrections by staff. The stage goes to the CRM first, because the CRM is the central record. */
    async edit(id, body, {actor, token}) {
      const given = pick(body, {
        name: maybe(80), programme: maybe(160), specialisation: maybe(120), language: is.oneOf(null, 'en', 'te', 'hi', 'ta', 'kn', 'ml', 'mr', 'bn', 'gu', 'pa', 'ur', 'or'), district: maybe(80), state: maybe(80),
        academic_year: maybe(20), counsellor_name: maybe(80), hostel: is.any, transport: is.any, application_id: maybe(60), application_status: is.oneOf(...APPLICATION), stage: is.oneOf(...STAGES),
        tags: is.list(TAG, {most: 50}), consent: is.oneOf('granted', 'refused', 'withdrawn'), consent_source: maybe(200),
      });
      if (given.consent === 'granted' && !given.consent_source) throw new Refused(422, 'Say how the student agreed to get messages.', {field: 'consent_source'});
      for (const name of ['hostel', 'transport']) if (given[name] !== undefined && ![true, false, null].includes(given[name])) throw new Refused(422, 'Choose yes, no or not known.', {field: name});
      const before = await one(id);
      if (given.stage && given.stage !== before.stage) await crm.stage(token, before, given.stage, actor);
      await db.tx(async (t) => {
        const plain = Object.fromEntries(['name', 'programme', 'specialisation', 'language', 'district', 'state', 'academic_year', 'counsellor_name', 'hostel', 'transport']
          .filter((name) => given[name] !== undefined && given[name] !== before[name]).map((name) => [name, given[name]]));
        if (plain.programme !== undefined) plain.programme_key = null;
        if (plain.language !== undefined) plain.script = null;
        await change(t, id, plain);
        if (Object.keys(plain).length) {
          await record(t, id, 'corrected', {fields: Object.keys(plain)}, actor);
          // The chat uses the corrected name and course from the next message on
          await t.q(`UPDATE contacts SET memory = memory - $2::text[] WHERE id = $1`, [id, ['name', 'programme', 'language'].filter((name) => name in plain)]);
        }
        if (given.tags) {
          await t.q('UPDATE contacts SET tags = $2 WHERE id = $1', [id, [...new Set(given.tags)]]);
          for (const tag of new Set(given.tags.filter((one) => !before.tags.includes(one)))) await record(t, id, 'tagged', {tag}, actor);
        }
        if (given.application_status || given.application_id !== undefined) await setApplication(t, id, given.application_status || before.application_status, actor, given.application_id);
        if (given.consent) await setConsent(t, id, given.consent, given.consent_source || 'Changed by staff', actor);
        await rescore(t, id);
      });
      return contacts.profile(id);
    },

    async bulk(body, actor) {
      const given = pick(body, {ids: is.list(is.whole({low: 1}), {most: 5000}), add_tag: TAG, remove_tag: TAG, archive: is.flag}, ['ids']);
      await db.tx(async (t) => {
        if (given.add_tag) await addTag(t, given.ids, given.add_tag, actor);
        if (given.remove_tag) await t.q('UPDATE contacts SET tags = array_remove(tags, $2) WHERE id = ANY($1)', [given.ids, given.remove_tag]);
        if (given.archive !== undefined) await t.q('UPDATE contacts SET archived_at = CASE WHEN $2 THEN now() END WHERE id = ANY($1)', [given.ids, given.archive]);
      });
      log('contacts_changed', {count: given.ids.length, actor: Boolean(actor)});
      return {changed: given.ids.length};
    },

    /** Removes a student and their whole chat, for instance when they ask for it. Nothing of them stays but the counts. */
    async remove(id) {
      const row = await one(id);
      await db.tx(async (t) => {
        await t.q(`DELETE FROM jobs WHERE chat = $1`, [row.wa_id]);
        await t.q('DELETE FROM contacts WHERE id = $1', [id]);
      });
    },

    options: async () => {
      const values = async (column) => (await db.q(`SELECT ${column} AS value, count(*) AS count FROM contacts WHERE ${column} IS NOT NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 100`)).map((row) => row.value);
      const [programmes, states, districts, years, languages] = await Promise.all(['programme', 'state', 'district', 'academic_year', 'language'].map(values));
      const many = async (column) => (await db.q(`SELECT one AS value, count(*) AS count FROM contacts, unnest(${column}) one GROUP BY 1 ORDER BY 2 DESC LIMIT 200`)).map((row) => row.value);
      const [tags, interests] = await Promise.all([many('tags'), many('interests')]);
      return {programmes, states, districts, years, languages, tags, interests, stages: STAGES, applications: APPLICATION};
    },

    // ---- Lists from Excel or CSV ----

    /** Reads the file and guesses what its columns are. Nothing is added yet. */
    async upload(name, data, actor) {
      const {columns, rows} = await readTable(name, data);
      const used = new Set();
      const mapping = Object.fromEntries(Object.entries(COLUMNS).map(([field, pattern]) => {
        const index = columns.findIndex((title, at) => !used.has(at) && pattern.test(title));
        if (index >= 0) used.add(index);
        return [field, index >= 0 ? index : null];
      }));
      const row = await db.one('INSERT INTO imports (file, columns, rows, total, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING id, file, columns, total, status, created_at',
        [name.replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, '').slice(0, 120) || 'list', JSON.stringify(columns), JSON.stringify(rows), rows.length, actor]);
      return {...row, mapping, preview: rows.slice(0, 8), check: check(rows, mapping)};
    },

    async checkImport(id, body) {
      const row = found(await db.one(`SELECT * FROM imports WHERE id = $1 AND status = 'ready'`, [id]), 'This upload');
      return {check: check(row.rows, mappingFrom(body.mapping, row.columns))};
    },

    /** Adds the students. Consent is only noted when staff say how it was given: without it, no campaign reaches them. */
    async finishImport(id, body, actor) {
      const given = pick(body, {mapping: is.any, tag: TAG, consent: is.flag, consent_source: maybe(200)}, ['mapping']);
      if (given.consent && !given.consent_source) throw new Refused(422, 'Say how these students agreed to get messages.', {field: 'consent_source'});
      return db.tx(async (t) => {
        const row = found(await t.one(`SELECT * FROM imports WHERE id = $1 AND status = 'ready' FOR UPDATE`, [id]), 'This upload');
        const {good, result} = sorted(row.rows, mappingFrom(given.mapping, row.columns));
        const tag = given.tag || `import ${id}`;
        let added = 0;
        for (let at = 0; at < good.length; at += 1000) {
          const part = good.slice(at, at + 1000);
          const rows = await t.q(`INSERT INTO contacts AS c (wa_id, name, programme, state, district, academic_year, application_id, application_status, language, counsellor_name, tags, source)
            SELECT x.phone, x.name, x.programme, x.state, x.district, x.academic_year, x.application_id, coalesce(x.application_status, 'none'), x.language, x.counsellor_name, ARRAY[$2::text] || coalesce(x.tags, '{}'), 'import'
            FROM jsonb_to_recordset($1::jsonb) AS x(phone text, name text, programme text, state text, district text, academic_year text, application_id text, application_status text, language text, counsellor_name text, tags text[])
            ON CONFLICT (wa_id) DO UPDATE SET name = coalesce(c.name, excluded.name), programme = coalesce(c.programme, excluded.programme), state = coalesce(c.state, excluded.state),
              district = coalesce(c.district, excluded.district), academic_year = coalesce(excluded.academic_year, c.academic_year), application_id = coalesce(excluded.application_id, c.application_id),
              application_status = CASE WHEN excluded.application_status <> 'none' THEN excluded.application_status ELSE c.application_status END,
              language = coalesce(c.language, excluded.language), counsellor_name = coalesce(excluded.counsellor_name, c.counsellor_name),
              tags = (SELECT array_agg(DISTINCT one) FROM unnest(c.tags || excluded.tags) one), updated_at = now()
            RETURNING id, consent, xmax = 0 AS fresh`, [JSON.stringify(part), tag]);
          added += rows.filter((one) => one.fresh).length;
          // Someone who said no stays out, whatever a list says
          const agreeing = given.consent ? rows.filter((one) => one.consent === 'unknown').map((one) => one.id) : [];
          if (agreeing.length) {
            await t.q(`UPDATE contacts SET consent = 'granted', consent_at = now(), consent_source = $2 WHERE id = ANY($1)`, [agreeing, given.consent_source]);
            await t.q(`INSERT INTO events (contact_id, type, detail, actor) SELECT id, 'consent', $2, $3 FROM unnest($1::bigint[]) id`, [agreeing, {from: 'unknown', to: 'granted', source: given.consent_source}, actor]);
          }
        }
        const summary = {...result, added, updated: good.length - added, tag};
        await t.q(`UPDATE imports SET status = 'done', rows = NULL, result = $2 WHERE id = $1`, [id, summary]);
        return summary;
      });
    },

    imports: () => db.q('SELECT id, file, total, status, result, created_by, created_at FROM imports ORDER BY id DESC LIMIT 50'),

    /** Brings leads that agreed to be contacted over from the CRM, a page at a time. */
    async fromCrm(token, body, actor) {
      const given = pick(body, {program: maybe(160), status: maybe(40), home_state: maybe(80), search: maybe(100), date_from: maybe(10), date_to: maybe(10), page: is.whole({low: 1, high: 1000})});
      const {page = 1, ...filters} = given;
      const found_ = await crm.leads(token, filters, page);
      const result = {total: found_?.total ?? 0, page, added: 0, updated: 0, skipped: 0, more: false};
      const people = (found_?.items || []).map((lead) => ({lead, waId: waNumber(lead.phone)}));
      result.skipped = people.filter((one) => !one.waId).length;
      await db.tx(async (t) => {
        for (const {lead, waId} of people.filter((one) => one.waId)) {
          const row = await t.one(`INSERT INTO contacts AS c (wa_id, name, programme, state, stage, lead_id, lead_synced_at, source) VALUES ($1, $2, $3, $4, $5, $6, now(), 'crm')
            ON CONFLICT (wa_id) DO UPDATE SET name = coalesce(c.name, excluded.name), programme = coalesce(c.programme, excluded.programme), state = coalesce(c.state, excluded.state), stage = excluded.stage,
              lead_id = excluded.lead_id, lead_synced_at = now() RETURNING id, consent, xmax = 0 AS fresh`,
          [waId, lead.name || null, lead.program_interest || null, lead.home_state || null, STAGES.includes(lead.status) ? lead.status : 'new', lead.id]);
          result[row.fresh ? 'added' : 'updated'] += 1;
          if (row.consent === 'unknown') await setConsent(t, row.id, 'granted', 'Agreed on the SRU Buddy website (CRM lead)', actor);
        }
      });
      result.more = page * 200 < result.total;
      return result;
    },

    reachable: async (filters) => (await db.one(`SELECT count(*) AS total FROM contacts c WHERE ${MAY_WRITE} AND ${where(filters).sql}`, where(filters).values)).total,
    filtersFrom,
  };
  return contacts;
}

function mappingFrom(mapping, columns) {
  if (!mapping || typeof mapping !== 'object') throw new Refused(422, 'Say which column holds what.');
  const clean = Object.fromEntries(Object.keys(COLUMNS).map((field) => [field, Number.isInteger(mapping[field]) && mapping[field] >= 0 && mapping[field] < columns.length ? mapping[field] : null]));
  if (clean.phone === null) throw new Refused(422, 'Choose the column with the mobile numbers.', {field: 'phone'});
  return clean;
}

const LANGUAGE = {english: 'en', telugu: 'te', hindi: 'hi', tamil: 'ta', kannada: 'kn', malayalam: 'ml', marathi: 'mr'};

/** Splits a list into numbers that can be used, numbers that can't, and numbers that are in it twice. */
function sorted(rows, mapping) {
  const seen = new Set();
  const good = [];
  const result = {total: rows.length, invalid: 0, repeated: 0, examples: []};
  rows.forEach((row, index) => {
    const cell = (field) => (mapping[field] === null ? null : row[mapping[field]] || null);
    const phone = waNumber(cell('phone'));
    if (!phone) {
      result.invalid += 1;
      if (result.examples.length < 10) result.examples.push({row: index + 2, value: String(cell('phone') || '').slice(0, 30)});
      return;
    }
    if (seen.has(phone)) { result.repeated += 1; return; }
    seen.add(phone);
    const status = String(cell('application_status') || '').toLowerCase().trim().replace(/\s+/g, '_');
    const language = String(cell('language') || '').toLowerCase().trim();
    good.push({
      phone, name: cell('name')?.slice(0, 80), programme: cell('programme')?.slice(0, 160), state: cell('state')?.slice(0, 80), district: cell('district')?.slice(0, 80), academic_year: cell('academic_year')?.slice(0, 20),
      application_id: cell('application_id')?.slice(0, 60), application_status: APPLICATION.includes(status) ? status : null, language: LANGUAGE[language] || (/^[a-z]{2}$/.test(language) ? language : null),
      counsellor_name: cell('counsellor_name')?.slice(0, 80), tags: (cell('tags') || '').split(/[,;]/).map((one) => one.trim().slice(0, 40)).filter(Boolean).slice(0, 10),
    });
  });
  return {good, result: {...result, usable: good.length}};
}
const check = (rows, mapping) => (mapping.phone === null ? null : sorted(rows, mapping).result);
