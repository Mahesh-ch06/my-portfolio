import {createHmac, timingSafeEqual} from 'node:crypto';
import {mayChat} from '../lib/config.js';
import {properName, read} from '../lib/input.js';
import {LANE} from './jobs.js';
import {record} from './people.js';

const MAX_BODY = 1_048_576;
const TOO_OLD = 23 * 3_600_000;

const answer = (status, body = '') => new Response(body, {status, headers: {'content-type': 'text/plain', 'cache-control': 'no-store'}});

function same(given, expected) {
  const [a, b] = [Buffer.from(given), Buffer.from(expected)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/** What staff see in the inbox for a message of this kind. */
function wordsOf(message) {
  const input = read(message);
  if (input?.text || input?.title) return input.text || input.title;
  const media = message[message.type];
  return {image: 'Photo', video: 'Video', audio: 'Voice message', sticker: 'Sticker', location: 'Location', contacts: 'Contact card',
    document: media?.filename || 'Document', reaction: media?.emoji || 'Reaction'}[message.type] || 'Unsupported message';
}

/** Only what the inbox needs from Meta's message. */
function payloadOf(message) {
  const {type} = message;
  const media = message[type];
  if (['image', 'video', 'audio', 'document', 'sticker'].includes(type)) return {media: media?.id, mime: media?.mime_type, name: media?.filename};
  if (type === 'location') return {latitude: media?.latitude, longitude: media?.longitude, name: media?.name};
  if (type === 'interactive' || type === 'button') return {tapped: true};
  return null;
}

/** Meta's webhook. A message counts as received once it and its job are in the database, so none is ever lost. */
export function createInbound({db, config, canReceive, jobs, outbox, log}) {
  function GET(request) {
    const query = new URL(request.url).searchParams;
    const known = config.verifyToken && same(query.get('hub.verify_token') || '', config.verifyToken);
    return query.get('hub.mode') === 'subscribe' && known ? answer(200, query.get('hub.challenge') || '') : answer(403);
  }

  async function accept(message, contacts) {
    const waId = message.from;
    const found = (contacts || []).find((one) => one.wa_id === waId);
    const at = new Date(Number(message.timestamp) * 1000 || Date.now());
    const shown = properName(found?.profile?.name) || null;
    const input = read(message);
    return db.tx(async (t) => {
      const contact = await t.one(`INSERT INTO contacts (wa_id, profile_name) VALUES ($1, $2)
        ON CONFLICT (wa_id) DO UPDATE SET profile_name = coalesce(excluded.profile_name, contacts.profile_name) RETURNING *, xmax = 0 AS fresh`, [waId, shown]);
      const answers = message.context?.id ? await t.one('SELECT id, campaign_id FROM messages WHERE wamid = $1', [message.context.id]) : null;
      const saved = await t.one(`INSERT INTO messages (contact_id, direction, author, kind, body, payload, wamid, status, answers, campaign_id, done_at, created_at)
        VALUES ($1, 'in', 'student', $2, $3, $4, $5, 'received', $6, $7, $8, least($9, now())) ON CONFLICT (wamid) DO NOTHING RETURNING id`,
      [contact.id, String(message.type).slice(0, 30), wordsOf(message).slice(0, 4096), payloadOf(message), message.id, answers?.id ?? null, answers?.campaign_id ?? null,
        input ? null : new Date(), at]);
      if (!saved) return null; // Meta sends a message again when it isn't sure that we have it
      if (!input) return saved; // a reaction or sticker needs no answer
      await t.q(`UPDATE contacts SET unread = unread + 1, last_message = $2, last_direction = 'in', last_message_at = now(), last_inbound_at = greatest(last_inbound_at, $3),
        archived_at = NULL, resolved_at = NULL WHERE id = $1`, [contact.id, wordsOf(message).slice(0, 300), at]);
      if (contact.fresh) await record(t, contact.id, 'first_message', {});
      await t.q(`UPDATE automation_runs r SET status = 'stopped', reason = 'The student wrote again.', finished_at = now() FROM automations a
        WHERE a.id = r.automation_id AND r.contact_id = $1 AND r.status = 'waiting' AND 'message' = ANY(a.stops)`, [contact.id]);
      // A tap or reply, or any message within three days of a campaign, counts as an answer to it
      const campaign = answers?.campaign_id ?? (await t.one(`SELECT campaign_id FROM campaign_recipients WHERE contact_id = $1 AND sent_at > now() - interval '3 days'
        AND replied_at IS NULL ORDER BY sent_at DESC LIMIT 1`, [contact.id]))?.campaign_id;
      if (campaign) {
        const first = await t.count(`UPDATE campaign_recipients SET replied_at = now() WHERE campaign_id = $1 AND contact_id = $2 AND replied_at IS NULL`, [campaign, contact.id]);
        if (first) await record(t, contact.id, 'campaign_reply', {campaign, words: wordsOf(message).slice(0, 80)});
      }
      await jobs.add('reply', {waId, name: shown, message}, {on: t, lane: LANE.student, chat: waId, key: `in:${message.id}`});
      return saved;
    });
  }

  async function POST(request) {
    if (!canReceive) return answer(503);
    if (Number(request.headers.get('content-length')) > MAX_BODY) return answer(413);
    const raw = Buffer.from(await request.arrayBuffer());
    if (raw.length > MAX_BODY) return answer(413);
    const expected = `sha256=${createHmac('sha256', config.secret).update(raw).digest('hex')}`;
    if (!same(request.headers.get('x-hub-signature-256') || '', expected)) {
      log('bad_signature');
      return answer(403);
    }
    let event;
    try {
      event = JSON.parse(raw.toString());
    } catch {
      return answer(400);
    }
    const counts = {messages: 0, repeated: 0, reports: 0, ignored: 0};
    for (const {field, value} of (event?.entry || []).flatMap((entry) => entry?.changes || [])) {
      if (field === 'message_template_status_update') {
        await templateNews(value);
        continue;
      }
      if (value?.metadata?.phone_number_id !== config.phoneId) continue;
      for (const status of value.statuses || []) {
        await outbox.report(status);
        counts.reports += 1;
      }
      for (const message of value.messages || []) {
        const known = /^\d{8,15}$/.test(message?.from) && typeof message.id === 'string' && Date.now() - Number(message.timestamp) * 1000 < TOO_OLD;
        if (!known || (!config.mock && !mayChat(config, message.from))) counts.ignored += 1;
        else if (await accept(message, value.contacts)) counts.messages += 1;
        else counts.repeated += 1;
      }
    }
    if (counts.messages + counts.repeated + counts.ignored) log('webhook', counts);
    return answer(200); // only now: if anything above failed, Meta gets an error and sends it all again
  }

  /** Meta has approved, refused or paused a template. */
  const templateNews = (value) => db.q(`UPDATE templates SET status = $2, reason = $3, synced_at = now() WHERE meta_id = $1`,
    [String(value?.message_template_id || ''), String(value?.event || 'PENDING').toUpperCase().slice(0, 40), value?.reason && value.reason !== 'NONE' ? String(value.reason).slice(0, 500) : null]);

  return {GET, POST, accept};
}
