import {FILTERS, where} from './audience.js';
import {found, is, pick, Refused} from './check.js';
import {messageField} from './messages.js';
import {requestPerson} from './people.js';
import {indianClock, isQuiet} from './preferences.js';
import {neededBy, VARIABLES} from './templates.js';

/** What can start an automation or end it. `choices` narrows it down. */
export const TRIGGERS = {
  first_message: {title: 'A student writes for the first time'},
  programme: {title: 'A student chooses a programme'},
  interest: {title: 'A student asks about a topic', field: 'topic', choices: ['scholarships', 'fees', 'placements', 'hostel', 'transport', 'application', 'eligibility', 'campus visit', 'events', 'programmes']},
  estimate: {title: 'A student gets a scholarship estimate'},
  application: {title: 'The application status changes', field: 'to', choices: ['started', 'incomplete', 'submitted', 'payment_due', 'paid', 'admitted']},
  stage: {title: 'The lead status changes', field: 'to', choices: ['contacted', 'counselled', 'interested', 'applied', 'enrolled']},
  person_requested: {title: 'A student asks for a counsellor'},
  call_requested: {title: 'A student requests a call'},
  campaign_reply: {title: 'A student replies to a campaign'},
  consent: {title: 'A student agrees to updates', field: 'to', choices: ['granted']},
  tagged: {title: 'Staff add a tag', field: 'tag'},
  resolved: {title: 'A chat is marked as resolved'},
  quiet: {title: 'A student has been quiet for a while', timed: true},
  message: {title: 'The student writes again', stopOnly: true},
};

const match = (name, value) => Object.fromEntries(Object.entries(value || {}).slice(0, 3).filter(([key, text]) => ['topic', 'to', 'tag'].includes(key) && typeof text === 'string' && text).map(([key, text]) => [key, text.slice(0, 60)]));
const trigger = is.object({event: is.oneOf(...Object.keys(TRIGGERS).filter((name) => !TRIGGERS[name].stopOnly)), match, filters: is.object(FILTERS), hours: is.whole({low: 1, high: 24 * 365}), again_days: is.whole({low: 0, high: 730})});
const step = (name, value) => pick(value, {
  type: is.oneOf('wait', 'condition', 'message', 'tag', 'untag', 'handover', 'reminder'),
  hours: is.whole({low: 1, high: 24 * 180}), at: (key, clock) => (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(clock) ? clock : (() => { throw new Refused(422, 'The time must look like 10:30.', {field: key}); })()),
  filters: is.object(FILTERS), otherwise: is.oneOf('stop', 'skip'), message: messageField, tag: is.text({most: 40}), text: is.text({most: 300}),
}, ['type']);
const stop = (name, value) => (/^[a-z_]+(?::[\w ]{1,60})?$/.test(value) && TRIGGERS[value.split(':')[0]] ? value : (() => { throw new Refused(422, 'One of the reasons to stop is not known.', {field: 'stops'}); })());

const FIELDS = {name: is.text({most: 100}), description: is.text({most: 400, empty: true}), trigger, steps: is.list(step, {most: 30}), stops: is.list(stop, {most: 20})};
const NEEDS = {wait: 'hours', condition: 'filters', message: 'message', tag: 'tag', untag: 'tag', handover: 'text', reminder: 'text'};

const fits = (wanted, event) => wanted.type === event.type && Object.entries(wanted.match || {}).every(([key, value]) => String(event.detail?.[key] ?? '').toLowerCase() === value.toLowerCase());
const asEvent = (text) => {
  const [type, value] = text.split(':');
  return {type, match: value ? {[TRIGGERS[type].field || 'to']: value} : {}};
};
/** When the students of a run may next be written to: not at night. */
function afterQuiet(settings, from = new Date()) {
  if (!isQuiet(settings, from)) return from;
  for (let minutes = 10; minutes <= 1440; minutes += 10) {
    const at = new Date(from.getTime() + minutes * 60_000);
    if (!isQuiet(settings, at)) return at;
  }
  return from;
}
const nextAt = (from, clock) => {
  for (let minutes = 0; minutes <= 1440; minutes += 1) {
    const at = new Date(from.getTime() + minutes * 60_000);
    if (indianClock(at) === clock) return at;
  }
  return from;
};

export function createAutomations({db, prefs, writer, money, log}) {
  const one = async (id) => found(await db.one('SELECT * FROM automations WHERE id = $1', [id]), 'This automation');
  const COUNTS = `(SELECT count(*) FROM automation_runs r WHERE r.automation_id = a.id AND r.status = 'waiting') AS waiting, (SELECT count(*) FROM automation_runs r WHERE r.automation_id = a.id) AS runs,
    (SELECT count(*) FROM automation_runs r WHERE r.automation_id = a.id AND r.status = 'done') AS done, (SELECT count(*) FROM automation_runs r WHERE r.automation_id = a.id AND r.status = 'stopped') AS stopped,
    (SELECT count(*) FROM messages m WHERE m.automation_id = a.id AND m.status IN ('sent', 'delivered', 'read')) AS sent`;

  async function checked(given) {
    for (const [index, each] of (given.steps || []).entries()) {
      if (each[NEEDS[each.type]] === undefined) throw new Refused(422, `Step ${index + 1} is not complete.`, {field: 'steps', step: index});
      if (each.type === 'message') each.message = await writer.check(each.message);
    }
    if (given.trigger?.event === 'quiet' && !given.trigger.hours) throw new Refused(422, 'Say after how many hours without a message it starts.', {field: 'trigger'});
    if (given.trigger?.event === 'tagged' && !given.trigger.match?.tag) throw new Refused(422, 'Say which tag starts it.', {field: 'trigger'});
    return given;
  }

  /** What would go wrong if this were switched on now. */
  async function problems(row) {
    const list = [];
    if (!row.steps.some((each) => each.type !== 'wait')) list.push('Add at least one step that does something.');
    for (const [index, each] of row.steps.entries()) {
      if (each.type !== 'message') continue;
      const fault = await writer.check(each.message).then(() => null, (error) => error.message);
      if (fault) list.push(`Step ${index + 1}: ${fault}`);
      if (fault || each.message.kind !== 'template') continue;
      const template = await db.one('SELECT name, status, content FROM templates WHERE id = $1', [each.message.template_id]);
      const open = neededBy(template.content).find((name) => !VARIABLES[name] && !each.message.variables?.[name]?.text && !VARIABLES[each.message.variables?.[name]?.use]);
      if (open) list.push(`Step ${index + 1}: enter the ${open.replace(/_/g, ' ')} for the message.`);
      if (template.status !== 'APPROVED') list.push(`Step ${index + 1}: Meta has not approved the template “${template.name}” yet.`);
    }
    const {monthlyBudget} = await prefs.get();
    if (!monthlyBudget && row.steps.some((each) => each.message?.kind === 'template')) list.push('No monthly budget is set, so its template messages could not be sent.');
    return list;
  }

  const end = (on, id, status, reason) => on.q('UPDATE automation_runs SET status = $2, reason = $3, finished_at = now() WHERE id = $1', [id, status, reason]);

  async function start(row, contactId) {
    const {filters, again_days: days = 30} = row.trigger;
    const {sql, values} = where(filters || {});
    values.push(contactId, row.id, days);
    return db.count(`INSERT INTO automation_runs (automation_id, contact_id) SELECT $${values.length - 1}, c.id FROM contacts c
      WHERE c.id = $${values.length - 2} AND ${sql} AND c.consent NOT IN ('refused', 'withdrawn') AND c.stage NOT IN ('do_not_contact', 'rejected', 'lost')
        AND NOT EXISTS (SELECT FROM automation_runs r WHERE r.automation_id = $${values.length - 1} AND r.contact_id = c.id AND (r.status = 'waiting' OR r.started_at > now() - make_interval(days => $${values.length})))
      ON CONFLICT DO NOTHING`, values);
  }

  /** One message of a run. Gives back when to try again, or why the run ends, or nothing when it went well. */
  async function write(run, contact, each, index, settings) {
    const open = contact.last_inbound_at && Date.now() - new Date(contact.last_inbound_at) < 23.8 * 3_600_000;
    const paid = each.message.kind === 'template';
    if (!contact.ai_enabled) return {stop: 'A person has taken over this chat.'};
    if (paid ? contact.consent !== 'granted' : ['refused', 'withdrawn'].includes(contact.consent)) return {stop: 'The student has not agreed to updates.'};
    if (!paid && !open) return {stop: 'More than 24 hours since the student’s last message. A template is needed for this.'};
    if (isQuiet(settings) && (paid || Date.now() - new Date(contact.last_inbound_at) > 30 * 60_000)) return {later: afterQuiet(settings)};
    // Several automations at once must not flood anyone
    const recent = await db.one(`SELECT max(sent_at) AS at FROM messages WHERE contact_id = $1 AND author IN ('automation', 'campaign') AND automation_id IS DISTINCT FROM $2 AND status IN ('sent', 'delivered', 'read')`, [contact.id, run.automation_id]);
    const next = recent.at && settings.automationGap ? new Date(new Date(recent.at).getTime() + settings.automationGap * 3_600_000) : null;
    if (next > new Date()) return {later: next};
    if (paid) {
      const [budget, room, template] = [await money.budget(), await money.room(), await db.one('SELECT category FROM templates WHERE id = $1', [each.message.template_id])];
      if (budget.left < await money.rate(template?.category)) return {stop: 'This month’s budget is used up, or none is set.'};
      if (room.left < 1) return {later: new Date(Date.now() + 3_600_000)};
    }
    const {outcome, reason} = await writer.send(each.message, contact, {author: 'automation', actor: run.name, ref: `a-${run.id}-${index}`, automation: run.automation_id});
    if (outcome === 'busy') return {later: new Date(Date.now() + 5 * 60_000)};
    return outcome === 'refused' ? {stop: reason || 'WhatsApp did not take the message.'} : null;
  }

  async function advance(run) {
    const settings = await prefs.get();
    for (let index = run.step; index < run.steps.length; index += 1) {
      const each = run.steps[index];
      const contact = await db.one('SELECT * FROM contacts WHERE id = $1', [run.contact_id]);
      if (['do_not_contact', 'rejected', 'lost'].includes(contact.stage)) return end(db, run.id, 'stopped', 'The lead is closed.');
      if (each.type === 'wait') {
        const due = new Date(Date.now() + each.hours * 3_600_000);
        return db.q(`UPDATE automation_runs SET step = $2, due_at = $3 WHERE id = $1 AND status = 'waiting'`, [run.id, index + 1, each.at ? nextAt(due, each.at) : due]);
      }
      if (each.type === 'condition') {
        const {sql, values} = where(each.filters);
        const yes = await db.one(`SELECT 1 AS yes FROM contacts c WHERE c.id = $${values.push(contact.id)} AND ${sql}`, values);
        if (!yes && each.otherwise !== 'skip') return end(db, run.id, 'done', `Step ${index + 1}: the condition was not met.`);
        if (!yes) index += 1; // leaves out the one step after it
      } else if (each.type === 'message') {
        const result = await write(run, contact, each, index, settings);
        if (result?.later) return db.q(`UPDATE automation_runs SET step = $2, due_at = $3 WHERE id = $1 AND status = 'waiting'`, [run.id, index, result.later]);
        if (result?.stop) return end(db, run.id, 'stopped', result.stop);
      } else if (each.type === 'tag') await db.q('UPDATE contacts SET tags = array_append(tags, $2) WHERE id = $1 AND NOT $2 = ANY(tags)', [contact.id, each.tag]);
      else if (each.type === 'untag') await db.q('UPDATE contacts SET tags = array_remove(tags, $2) WHERE id = $1', [contact.id, each.tag]);
      else if (each.type === 'handover') await requestPerson(db, contact.id, each.text, run.name);
      else if (each.type === 'reminder') await db.q(`INSERT INTO follow_ups (contact_id, due_at, kind, note, status, created_by) VALUES ($1, now(), 'reminder', $2, 'due', $3)`, [contact.id, each.text, run.name]);
      // Each step is noted at once, so that a restart goes on behind it
      await db.q(`UPDATE automation_runs SET step = $2 WHERE id = $1`, [run.id, index + 1]);
    }
    return end(db, run.id, 'done', null);
  }

  const automations = {
    one,
    list: () => db.q(`SELECT a.*, ${COUNTS} FROM automations a ORDER BY a.enabled DESC, a.name LIMIT 200`),
    async get(id) {
      const row = found(await db.one(`SELECT a.*, ${COUNTS} FROM automations a WHERE a.id = $1`, [id]), 'This automation');
      const runs = await db.q(`SELECT r.id, r.contact_id, c.name, c.profile_name, c.wa_id, r.step, r.status, r.reason, r.due_at, r.started_at, r.finished_at FROM automation_runs r JOIN contacts c ON c.id = r.contact_id
        WHERE r.automation_id = $1 ORDER BY r.id DESC LIMIT 50`, [id]);
      return {...row, recent: runs, problems: await problems(row)};
    },
    async create(body, actor) {
      const given = await checked(pick(body, FIELDS, ['name', 'trigger', 'steps']));
      const row = await db.one('INSERT INTO automations (name, description, trigger, steps, stops, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', [given.name, given.description || null, given.trigger, JSON.stringify(given.steps), given.stops || [], actor]);
      return automations.get(row.id);
    },
    async change(id, body) {
      const before = await one(id);
      const given = await checked(pick(body, FIELDS));
      const next = {...before, ...given};
      // Runs that are waiting would go on in the middle of other steps
      const changed = given.steps && JSON.stringify(given.steps) !== JSON.stringify(before.steps);
      await db.tx(async (t) => {
        await t.q('UPDATE automations SET name = $2, description = $3, trigger = $4, steps = $5, stops = $6, updated_at = now() WHERE id = $1', [id, next.name, next.description, next.trigger, JSON.stringify(next.steps), next.stops]);
        if (changed) await t.q(`UPDATE automation_runs SET status = 'stopped', reason = 'The automation was changed.', finished_at = now() WHERE automation_id = $1 AND status = 'waiting'`, [id]);
      });
      return automations.get(id);
    },
    async enable(id, on) {
      const row = await one(id);
      if (on) {
        const list = await problems(row);
        if (list.length) throw new Refused(409, list[0], {problems: list});
      }
      await db.tx(async (t) => {
        await t.q('UPDATE automations SET enabled = $2, updated_at = now() WHERE id = $1', [id, on]);
        if (!on) await t.q(`UPDATE automation_runs SET status = 'stopped', reason = 'The automation was switched off.', finished_at = now() WHERE automation_id = $1 AND status = 'waiting'`, [id]);
      });
      return automations.get(id);
    },
    async duplicate(id, actor) {
      const row = await one(id);
      return automations.create({name: `Copy of ${row.name}`.slice(0, 100), description: row.description, trigger: row.trigger, steps: row.steps, stops: row.stops}, actor);
    },
    async remove(id) {
      if ((await one(id)).enabled) throw new Refused(409, 'Switch the automation off before you delete it.');
      await db.q('DELETE FROM automations WHERE id = $1', [id]);
    },

    /** The next step of every student who is in an automation. */
    waiting: () => db.q(`SELECT r.id, r.automation_id, a.name, r.contact_id, c.name AS student, c.profile_name, c.wa_id, r.step, r.due_at FROM automation_runs r JOIN automations a ON a.id = r.automation_id JOIN contacts c ON c.id = r.contact_id
      WHERE r.status = 'waiting' ORDER BY r.due_at LIMIT 200`),

    // ---- The engine. Only one server at a time runs these. ----

    /** Looks at what has happened since the last time. It starts automations, and ends those that are no longer needed. */
    async react() {
      const cursor = (await db.one(`SELECT value FROM settings WHERE name = 'automation_cursor'`))?.value ?? (await db.one('SELECT coalesce(max(id), 0) AS id FROM events')).id;
      // Events of a transaction that is still open can have lower numbers, so the newest few seconds wait
      const events = await db.q(`SELECT id, contact_id, type, detail FROM events WHERE id > $1 AND at < now() - interval '3 seconds' ORDER BY id LIMIT 500`, [cursor]);
      const active = events.length ? await db.q('SELECT * FROM automations WHERE enabled') : [];
      for (const event of events) {
        for (const row of active) {
          if (row.stops.some((text) => fits(asEvent(text), event))) {
            await db.q(`UPDATE automation_runs SET status = 'stopped', reason = $3, finished_at = now() WHERE automation_id = $1 AND contact_id = $2 AND status = 'waiting'`, [row.id, event.contact_id, `No longer needed: ${TRIGGERS[event.type]?.title.toLowerCase() || event.type}.`]);
          }
          if (fits({type: row.trigger.event, match: row.trigger.match}, event)) await start(row, event.contact_id);
        }
      }
      await db.q(`INSERT INTO settings (name, value) VALUES ('automation_cursor', $1) ON CONFLICT (name) DO UPDATE SET value = excluded.value, updated_at = now()`, [JSON.stringify(events.at(-1)?.id ?? cursor)]);
      return events.length;
    },

    /** Students who have been quiet for as long as an automation waits for. */
    async quiet() {
      const active = await db.q(`SELECT * FROM automations WHERE enabled AND trigger->>'event' = 'quiet'`);
      for (const row of active) {
        const people = await db.q(`SELECT c.id FROM contacts c WHERE c.last_inbound_at BETWEEN now() - make_interval(hours => $1 + 48) AND now() - make_interval(hours => $1)
          AND NOT EXISTS (SELECT FROM automation_runs r WHERE r.automation_id = $2 AND r.contact_id = c.id AND r.started_at > c.last_inbound_at) LIMIT 500`, [row.trigger.hours, row.id]);
        for (const {id} of people) await start(row, id);
      }
    },

    async run(most = 50) {
      const due = await db.q(`UPDATE automation_runs r SET due_at = now() + interval '5 minutes' FROM (SELECT r.id FROM automation_runs r WHERE status = 'waiting' AND due_at <= now() ORDER BY due_at LIMIT $1 FOR UPDATE SKIP LOCKED) n
        WHERE r.id = n.id RETURNING r.id`, [most]);
      if (!due.length) return 0;
      const runs = await db.q(`SELECT r.*, a.steps, a.name, a.enabled FROM automation_runs r JOIN automations a ON a.id = r.automation_id WHERE r.id = ANY($1)`, [due.map((row) => row.id)]);
      await Promise.all(runs.map((run) => (run.enabled ? advance(run) : end(db, run.id, 'stopped', 'The automation was switched off.')).catch(async (error) => {
        log('automation_failed', {run: run.id, reason: error.code || error.name});
        await end(db, run.id, 'failed', error instanceof Refused ? error.message : 'Something went wrong in this step.');
      })));
      return runs.length;
    },
  };
  return automations;
}
