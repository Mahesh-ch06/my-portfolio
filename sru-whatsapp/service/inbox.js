import {createHash} from 'node:crypto';
import {brief} from '../lib/brief.js';
import {toWhatsApp} from '../lib/format.js';
import {sessionId} from '../lib/store.js';
import {speak} from '../lib/voice.js';
import {FILTERS, where} from './audience.js';
import {found, is, pick, Refused} from './check.js';
import {LANE} from './jobs.js';
import {messageField} from './messages.js';
import {record, requestPerson, resumeBuddy, takeOver} from './people.js';

const VIEWS = {
  open: 'c.archived_at IS NULL AND c.resolved_at IS NULL', unread: 'c.unread > 0 AND c.archived_at IS NULL', person: `c.handover = 'requested' AND c.archived_at IS NULL`,
  taken: 'NOT c.ai_enabled AND c.archived_at IS NULL', buddy: 'c.ai_enabled AND c.archived_at IS NULL', resolved: 'c.resolved_at IS NOT NULL AND c.archived_at IS NULL', archived: 'c.archived_at IS NOT NULL',
};
const WINDOW_MS = 23.8 * 3_600_000;
const SHOWN = `m.id, m.direction, m.author, m.actor, m.kind, m.body, m.payload, m.media_id, m.status, m.error, m.error_code, m.answers, m.campaign_id, m.automation_id, m.category, m.insight, m.created_at, m.sent_at, m.delivered_at, m.read_at`;

export function createInbox({db, config, buddy, writer, outbox, jobs, contacts, meta}) {
  /** A message as the chat shows it. Meta's own ids and our references stay here. */
  const shown = ({payload, ...row}) => {
    const {interactive, template, shown: seen, media, mime, name, latitude, longitude, location, tapped} = payload || {};
    return {
      ...row, tapped: Boolean(tapped), template: template?.name || null, shown: seen || null, file: media ? {mime, name} : null,
      place: location || (latitude !== undefined ? {latitude, longitude, name} : null),
      options: interactive?.action?.buttons?.map((one) => one.reply.title) || interactive?.action?.sections?.flatMap((one) => one.rows.map((each) => each.title)) || [],
      link: interactive?.action?.parameters || null,
    };
  };
  const windowOf = (contact) => (contact.last_inbound_at ? new Date(new Date(contact.last_inbound_at).getTime() + WINDOW_MS) : null);

  const inbox = {
    async list(body = {}) {
      const given = pick(body, {view: is.oneOf(...Object.keys(VIEWS)), filters: is.object(FILTERS), page: is.whole({low: 1, high: 10_000}), size: is.whole({low: 1, high: 100})});
      const {view = 'open', filters = {}, page = 1, size = 40} = given;
      const {sql, values} = where(filters);
      const rows = await db.q(`SELECT c.id, c.wa_id, c.name, c.profile_name, c.programme, c.stage, c.language, c.unread, c.ai_enabled, c.handover, c.handover_reason, c.taken_by, c.sentiment, c.score, c.consent,
          c.last_message, c.last_direction, c.last_message_at, c.last_inbound_at, c.resolved_at, c.archived_at, c.tags
        FROM contacts c WHERE c.last_message_at IS NOT NULL AND ${filters.search ? 'true' : VIEWS[view]} AND ${sql} ORDER BY c.last_message_at DESC, c.id DESC LIMIT ${size + 1} OFFSET ${(page - 1) * size}`, values);
      return {items: rows.slice(0, size), more: rows.length > size, page};
    },

    /** Small numbers the CRM asks for every few seconds, to know when to look again. */
    pulse: () => db.one(`SELECT (SELECT count(*) FROM contacts WHERE unread > 0 AND archived_at IS NULL) AS unread, (SELECT count(*) FROM contacts WHERE handover = 'requested' AND archived_at IS NULL) AS person,
      (SELECT count(*) FROM contacts WHERE NOT ai_enabled AND archived_at IS NULL) AS taken, (SELECT count(*) FROM follow_ups WHERE status = 'due') AS due, (SELECT coalesce(max(id), 0) FROM messages) AS newest`),

    async messages(id, {before = null, size = 40} = {}) {
      const contact = await contacts.one(id);
      const rows = await db.q(`SELECT ${SHOWN}, g.name AS campaign, f.name AS media_name, f.mime AS media_mime, f.kind AS media_kind FROM messages m LEFT JOIN campaigns g ON g.id = m.campaign_id LEFT JOIN media f ON f.id = m.media_id
        WHERE m.contact_id = $1 AND ($2::bigint IS NULL OR m.id < $2) ORDER BY m.id DESC LIMIT $3`, [id, before, size + 1]);
      return {items: rows.slice(0, size).reverse().map(shown), more: rows.length > size, window_until: windowOf(contact), ai_enabled: contact.ai_enabled, taken_by: contact.taken_by, handover: contact.handover, unread: contact.unread};
    },
    seen: (id) => db.q('UPDATE contacts SET unread = 0 WHERE id = $1 AND unread > 0', [id]),

    /**
     * A message from staff. Writing it takes the chat over, so that SRU Buddy and a person never answer the same
     * question. It waits its turn behind a reply that is being sent. `key` comes from the browser: a double click or a
     * repeated request sends nothing twice.
     */
    async send(id, body, actor) {
      const given = pick(body, {message: messageField, key: is.text({most: 80, least: 8})}, ['message', 'key']);
      const message = await writer.check(given.message);
      const contact = await contacts.one(id);
      if (['refused', 'withdrawn'].includes(contact.consent) && message.kind === 'template') throw new Refused(409, 'This student has asked for no messages. You can answer when they write.');
      if (message.kind !== 'template' && !(windowOf(contact) > new Date())) throw new Refused(409, 'More than 24 hours since the student’s last message. WhatsApp allows only an approved template now.', {template: true});
      if (message.kind === 'template' && contact.consent !== 'granted' && !(windowOf(contact) > new Date())) throw new Refused(409, 'This student has not agreed to updates yet, so a first message is not allowed.');
      const made = await writer.make(message, contact);
      if (made.refused) throw new Refused(409, made.refused);
      if (made.missing) throw new Refused(422, `Not known for this student: ${made.missing.join(', ').replace(/_/g, ' ')}.`, {missing: made.missing});
      const row = await db.tx(async (t) => {
        await takeOver(t, id, actor);
        const written = await outbox.write(t, id, {message: made.message, author: 'staff', actor, ref: `s-${createHash('sha256').update(`${id}:${given.key}`).digest('hex').slice(0, 24)}`, category: made.category, media: made.media});
        if (written) {
          if (made.rate) await t.q('UPDATE messages SET cost = $2 WHERE id = $1', [written.id, made.rate]);
          await t.q('UPDATE contacts SET unread = 0 WHERE id = $1', [id]);
          await jobs.add('send', {id: written.id}, {on: t, lane: LANE.staff, chat: contact.wa_id, key: `send:${written.id}`});
        }
        return written;
      });
      return row ? shown(row) : {existed: true};
    },

    /** An answer SRU Buddy would give to the last question. Nothing is sent: staff can change it or leave it. */
    async suggest(id) {
      const contact = await contacts.one(id);
      const last = await db.one(`SELECT id, body FROM messages WHERE contact_id = $1 AND direction = 'in' AND kind IN ('text', 'interactive', 'button') ORDER BY id DESC LIMIT 1`, [id]);
      if (!last?.body) throw new Refused(409, 'There is no question to answer yet.');
      const result = await buddy.ask({session: sessionId(config, `draft:${contact.wa_id}`, contact.epoch), conversation: null, message: last.body, source: 'typed', key: sessionId(config, `draft:${last.id}:${Date.now()}`)});
      const text = result.done?.answer && brief(toWhatsApp(speak(result.done.answer)));
      if (!text?.now) throw new Refused(503, 'SRU Buddy could not suggest an answer just now.');
      return {question: last.body, text: text.now, more: text.rest || null};
    },

    async control(id, body, actor) {
      const given = pick(body, {action: is.oneOf('take_over', 'resume', 'resolve', 'reopen', 'archive', 'unarchive', 'request', 'unread'), reason: is.text({most: 200, empty: true})}, ['action']);
      const contact = await contacts.one(id);
      await db.tx(async (t) => {
        switch (given.action) {
          case 'take_over': return takeOver(t, id, actor);
          case 'resume': return resumeBuddy(t, id, actor);
          case 'request': return requestPerson(t, id, given.reason || 'Staff asked for a counsellor', actor);
          case 'resolve':
            await resumeBuddy(t, id, actor); // the next question is SRU Buddy's again
            await t.q(`UPDATE contacts SET resolved_at = now(), unread = 0, handover = CASE WHEN handover IS NULL THEN NULL ELSE 'resolved' END WHERE id = $1`, [id]);
            return record(t, id, 'resolved', {}, actor);
          case 'reopen': return t.q('UPDATE contacts SET resolved_at = NULL WHERE id = $1', [id]);
          case 'archive': return t.q('UPDATE contacts SET archived_at = now(), unread = 0 WHERE id = $1', [id]);
          case 'unarchive': return t.q('UPDATE contacts SET archived_at = NULL WHERE id = $1', [id]);
          default: return t.q('UPDATE contacts SET unread = greatest(unread, 1) WHERE id = $1', [id]);
        }
      });
      const now = await contacts.one(contact.id);
      return {ai_enabled: now.ai_enabled, taken_by: now.taken_by, handover: now.handover, resolved_at: now.resolved_at, archived_at: now.archived_at, unread: now.unread};
    },

    async note(id, body, actor) {
      await contacts.one(id);
      return db.one('INSERT INTO notes (contact_id, body, actor) VALUES ($1, $2, $3) RETURNING id, body, actor, created_at', [id, pick(body, {body: is.text({most: 2000})}, ['body']).body, actor]);
    },
    removeNote: async (id) => found(await db.one('DELETE FROM notes WHERE id = $1 RETURNING contact_id', [id]), 'This note'),

    // ---- Follow-ups ----

    async followUp(id, body, actor) {
      await contacts.one(id);
      const given = pick(body, {due_at: is.time({empty: false, future: true}), kind: is.oneOf('reminder', 'message'), note: is.text({most: 300, empty: true}), message: messageField}, ['due_at', 'kind']);
      const message = given.kind === 'message' ? await writer.check(given.message) : null;
      if (given.kind === 'reminder' && !given.note) throw new Refused(422, 'Write what there is to do.', {field: 'note'});
      return db.one('INSERT INTO follow_ups (contact_id, due_at, kind, note, message, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [id, given.due_at, given.kind, given.note || null, message, actor]);
    },
    followUps: ({status = ['pending', 'due'], size = 200} = {}) => db.q(`SELECT f.*, c.name, c.profile_name, c.wa_id, c.programme FROM follow_ups f JOIN contacts c ON c.id = f.contact_id WHERE f.status = ANY($1) ORDER BY f.due_at LIMIT $2`, [status, size]),
    finishFollowUp: async (id, status) => found(await db.one(`UPDATE follow_ups SET status = $2, finished_at = now() WHERE id = $1 AND status IN ('pending', 'due') RETURNING *`, [id, status]), 'This follow-up'),

    /** Plans whose time has come: a reminder shows up in the CRM, a message goes out if it still may. */
    async runFollowUps() {
      const due = await db.q(`UPDATE follow_ups SET status = CASE WHEN kind = 'reminder' THEN 'due' ELSE status END, due_at = CASE WHEN kind = 'message' THEN now() + interval '5 minutes' ELSE due_at END
        WHERE id IN (SELECT id FROM follow_ups WHERE status = 'pending' AND due_at <= now() ORDER BY due_at LIMIT 50 FOR UPDATE SKIP LOCKED) RETURNING *`);
      for (const plan of due.filter((one) => one.kind === 'message')) {
        const contact = await db.one('SELECT * FROM contacts WHERE id = $1', [plan.contact_id]);
        const open = windowOf(contact) > new Date();
        const refused = ['refused', 'withdrawn'].includes(contact.consent) ? 'The student has asked for no messages.'
          : plan.message.kind === 'template' ? (contact.consent !== 'granted' && !open && 'The student has not agreed to updates.') : !open && 'More than 24 hours since the student’s last message. Use a template.';
        const {outcome, reason} = refused ? {outcome: 'refused', reason: refused} : await writer.send(plan.message, contact, {author: 'staff', actor: plan.created_by, ref: `f-${plan.id}`}).catch((error) => ({outcome: 'refused', reason: error.message}));
        if (outcome === 'busy') continue; // it is looked at again in five minutes
        await db.q('UPDATE follow_ups SET status = $2, reason = $3, finished_at = now() WHERE id = $1', [plan.id, outcome === 'refused' ? 'failed' : 'done', reason || null]);
      }
      return due.length;
    },

    /** A photo, file or voice note from a student, straight from Meta. */
    async media(messageId) {
      const row = found(await db.one(`SELECT payload FROM messages WHERE id = $1 AND direction = 'in'`, [messageId]), 'This file');
      return found(row.payload?.media ? await meta.incoming(row.payload.media) : null, 'This file');
    },
  };
  return inbox;
}
