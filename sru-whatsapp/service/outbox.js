import {createHash} from 'node:crypto';
import {mayChat} from '../lib/config.js';
import {languageName} from '../lib/rules.js';

const WINDOW = "interval '23 hours 50 minutes'"; // Meta takes ordinary messages for 24 hours after the student's last one
const RANK = "array_position(ARRAY['queued', 'sending', 'sent', 'delivered', 'read'], ";

/** The words of a message, for the inbox and the reports. */
export function wordsOf(message) {
  switch (message.type) {
    case 'text': return message.text.body;
    case 'interactive': return message.interactive.body?.text || '';
    case 'template': return message.shown?.body || message.template.name;
    case 'image': case 'video': case 'document': return message[message.type].caption || message[message.type].filename || '';
    case 'location': return message.location.name || 'Location';
    default: return '';
  }
}

/** One place through which everything to WhatsApp goes. Each message is written down before it is sent. */
export function createOutbox({db, meta, config, canSend, prefs, log}) {
  const price = async (category) => {
    const rates = await prefs.get();
    return {marketing: rates.rateMarketing, utility: rates.rateUtility, authentication: rates.rateAuthentication, service: rates.rateService}[String(category).toLowerCase()] ?? 0;
  };

  const outbox = {
    price,

    /**
     * Writes a message down, ready to go. A `ref` that exists already gives nothing back: that message was made before.
     * `message` is in WhatsApp's own form. `shown` is what a template looks like to the student.
     */
    async write(on, contactId, {message, author, actor = null, ref = null, answers = null, campaign = null, automation = null, category = null, media = null}) {
      const {plain, extra, shown, ...payload} = message;
      return on.one(`INSERT INTO messages (contact_id, direction, author, actor, kind, body, payload, ref, answers, status, campaign_id, automation_id, category, media_id)
        VALUES ($1, 'out', $2, $3, $4, $5, $6, $7, $8, 'queued', $9, $10, $11, $12) ON CONFLICT (ref) DO NOTHING RETURNING *`,
      [contactId, author, actor, message.type, wordsOf(message), JSON.stringify({...payload, ...(plain && {plain}), ...(shown && {shown})}),
        ref || `r${createHash('sha256').update(`${contactId}:${Date.now()}:${Math.random()}`).digest('hex').slice(0, 24)}`,
        answers, campaign, automation, category, media]);
    },

    /**
     * Sends a written message once: 'sent', 'refused', 'busy' (it can be tried again), 'lost' (Meta didn't answer, so it
     * is not repeated) or 'done' when it has gone out already.
     */
    async deliver(id) {
      const row = await db.one(`UPDATE messages m SET status = CASE WHEN m.author = 'buddy' AND NOT c.ai_enabled THEN 'cancelled' ELSE 'sending' END
        FROM contacts c WHERE m.id = $1 AND m.status = 'queued' AND c.id = m.contact_id RETURNING m.*, c.wa_id, c.last_inbound_at > now() - ${WINDOW} AS open`, [id]);
      if (!row || row.status === 'cancelled') return {outcome: 'done'}; // sent before, or a person has taken the chat over
      const fail = async (code, reason) => {
        await db.q(`UPDATE messages SET status = 'failed', error_code = $2, error = $3 WHERE id = $1`, [id, code, reason]);
        return {outcome: 'refused', code, reason};
      };
      if (!canSend) return fail(null, 'WhatsApp is not connected yet.');
      if (!mayChat(config, row.wa_id) && !config.mock) return fail(null, 'This number is not on the list of test numbers.');
      if (row.kind !== 'template' && !row.open) return fail(131047, 'More than 24 hours since the student’s last message. Use an approved template.');

      const {plain, shown, ...body} = row.payload;
      const envelope = {recipient_type: 'individual', to: row.wa_id, biz_opaque_callback_data: row.ref};
      let sent = await meta.send({...envelope, ...body});
      if (!sent.ok && !sent.busy && !sent.lost && plain) {
        log('menu_refused', {message: id, code: sent.code, reason: sent.reason});
        sent = await meta.send({...envelope, type: 'text', text: {body: plain, preview_url: false}});
      }
      if (sent.lost) {
        log('send_unanswered', {message: id, reason: sent.reason});
        return {outcome: 'lost'}; // it stays "sending" until Meta reports on it, or is marked as failed after a while
      }
      if (sent.busy) {
        await db.q(`UPDATE messages SET status = 'queued', error_code = $2, error = $3 WHERE id = $1`, [id, sent.code, sent.words]);
        log('send_busy', {message: id, code: sent.code, reason: sent.reason});
        return {outcome: 'busy', code: sent.code, reason: sent.words};
      }
      if (!sent.ok) {
        log('send_refused', {message: id, code: sent.code, reason: sent.reason});
        return fail(sent.code, sent.words);
      }
      await db.q(`UPDATE messages SET status = CASE WHEN status = 'sending' THEN 'sent' ELSE status END, wamid = coalesce(wamid, $2),
        sent_at = coalesce(sent_at, now()), error_code = NULL, error = NULL WHERE id = $1`, [id, sent.wamid]);
      await db.q(`UPDATE contacts SET last_message = $2, last_direction = 'out', last_message_at = now(), archived_at = NULL WHERE id = $1`, [row.contact_id, (row.body || '').slice(0, 300)]);
      return {outcome: 'sent', wamid: sent.wamid};
    },

    /** Meta's report on one message. Reports can come twice, late, or before our own note that it was sent. */
    async report(status) {
      const kinds = {sent: 'sent_at', delivered: 'delivered_at', read: 'read_at', failed: null};
      if (!(status.status in kinds)) return null;
      const at = new Date(Number(status.timestamp) * 1000 || Date.now());
      const pricing = status.pricing || null;
      const cost = pricing ? (pricing.billable ? await price(pricing.category) : 0) : null;
      const error = status.errors?.[0];
      const stamp = kinds[status.status];
      const row = await db.one(`WITH found AS (
          SELECT id, CASE
            WHEN $3 = 'failed' THEN CASE WHEN status IN ('queued', 'sending', 'sent') THEN 'failed' ELSE status END
            WHEN status = 'failed' THEN CASE WHEN error_code IS NULL OR $3 IN ('delivered', 'read') THEN $3 ELSE status END
            WHEN ${RANK}$3::text) > ${RANK}status) THEN $3 ELSE status END AS state
          FROM messages WHERE direction = 'out' AND (wamid = $1 OR ref = $2) ORDER BY wamid = $1 DESC NULLS LAST LIMIT 1)
        UPDATE messages m SET status = found.state, wamid = coalesce(wamid, $1), sent_at = coalesce(sent_at, $4)
          ${stamp && stamp !== 'sent_at' ? `, ${stamp} = coalesce(${stamp}, $4)` : ''},
          category = coalesce($5, category), billable = coalesce($6, billable), cost = CASE WHEN found.state = 'failed' THEN 0 ELSE coalesce($7, cost) END, -- Meta charges for what it delivers
          error_code = CASE WHEN found.state <> 'failed' THEN NULL ELSE coalesce(error_code, $8) END,
          error = CASE WHEN found.state <> 'failed' THEN NULL ELSE coalesce(error, $9) END
        FROM found WHERE m.id = found.id RETURNING m.id, contact_id, campaign_id, status, error_code`,
      [String(status.id), String(status.biz_opaque_callback_data || ''), status.status, at, pricing?.category?.toLowerCase() || null, pricing?.billable ?? null, cost,
        Number(error?.code) || null, error ? String(error.error_data?.details || error.title || error.message || 'Meta could not deliver it.').slice(0, 400) : null]);
      if (row?.campaign_id) {
        // Meta's own faults are tried again. Everything else would only fail a second time.
        const again = row.status === 'failed' && [131000, 131016].includes(row.error_code);
        await db.q(`UPDATE campaign_recipients SET status = CASE WHEN $4 AND attempts < 3 THEN 'pending' ELSE $3 END,
            next_at = CASE WHEN $4 THEN now() + make_interval(mins => 15 * attempts) ELSE next_at END,
            reason = CASE WHEN $3 = 'failed' THEN $5 ELSE reason END, sent_at = coalesce(sent_at, now())
          WHERE campaign_id = $1 AND contact_id = $2 AND message_id = $6`, [row.campaign_id, row.contact_id, row.status, again, row.error_code ? String(row.error_code) : null, row.id]);
      }
      return row;
    },

    /** Messages Meta never confirmed. They may have arrived, so they are not sent again. */
    giveUp: () => db.q(`WITH stale AS (UPDATE messages SET status = 'failed', error = coalesce(error, 'Meta did not take this message in time.')
        WHERE status = 'queued' AND author = 'buddy' AND created_at < now() - interval '30 minutes'),
      lost AS (UPDATE messages SET status = 'failed', error = 'Meta did not confirm this message. It may have arrived.'
        WHERE status = 'sending' AND created_at < now() - interval '15 minutes' RETURNING id, campaign_id, contact_id)
      UPDATE campaign_recipients r SET status = 'unknown', reason = 'unconfirmed' FROM lost WHERE r.campaign_id = lost.campaign_id AND r.contact_id = lost.contact_id AND r.status = 'sending'`),
  };
  return outbox;
}

/** Fills {{student_name}} and the like with one student's own details. Gives back what is missing as well. */
export function fillIn(text, values) {
  const missing = [];
  const filled = String(text || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (all, name) => {
    const value = values[name];
    if (value === undefined || value === null || String(value).trim() === '') {
      missing.push(name);
      return all;
    }
    return String(value).replace(/\s+/g, ' ').trim();
  });
  return {text: filled, missing};
}

const shortCourse = (name) => String(name || '').replace(/^.*\(([A-Z]{2,6})\)$/, '$1');

/** One student's details for a message. They all come from that student's own record. */
export const valuesOf = (contact, prefs) => ({
  student_name: contact.name,
  course_name: contact.programme,
  course_short: shortCourse(contact.programme),
  application_id: contact.application_id,
  admission_year: contact.academic_year || prefs.admissionYear,
  scholarship_amount: contact.scholarship?.percent ? `${contact.scholarship.percent}%` : null,
  semester_fee: contact.scholarship?.sem1,
  application_link: prefs.applyLink,
  payment_link: prefs.paymentLink || null,
  counsellor_name: contact.counsellor_name,
  language: languageName(contact.language),
});
