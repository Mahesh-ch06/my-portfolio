import {engagement} from '../lib/rules.js';

/** A full mobile number with the country code, or null. Ten digits are an Indian number. */
export function waNumber(text) {
  const digits = String(text ?? '').replace(/^\s*(?:\+|00)/, '').replace(/[\s().-]/g, '');
  if (!/^\d+$/.test(digits)) return null;
  const local = digits.replace(/^0(?=[6-9]\d{9}$)/, '');
  if (/^[6-9]\d{9}$/.test(local)) return /^(\d)\1{9}$/.test(local) ? null : `91${local}`;
  if (/^91\d{10}$/.test(digits)) return /^91[6-9]/.test(digits) && !/^91(\d)\1{9}$/.test(digits) ? digits : null;
  return /^[1-9]\d{9,14}$/.test(digits) && !digits.startsWith('91') ? digits : null;
}

export const CONSENT_WORDS = 'The student agreed to receive admission updates from SR University on WhatsApp.';

/** Notes something that happened to a student. The timeline, the funnel and the automations read it. */
export const record = (on, contactId, type, detail = {}, actor = null) => on.q(
  'INSERT INTO events (contact_id, type, detail, actor) VALUES ($1, $2, $3, $4)', [contactId, type, detail, actor]);

/** Works out the engagement again after something about the student changed. */
export async function rescore(on, contactId) {
  const contact = await on.one('SELECT * FROM contacts WHERE id = $1', [contactId]);
  if (!contact) return null;
  const {score, reasons} = engagement(contact);
  if (score !== contact.score || reasons.length !== contact.score_reasons.length) {
    await on.q('UPDATE contacts SET score = $2, score_reasons = $3 WHERE id = $1', [contactId, score, JSON.stringify(reasons)]);
  }
  return {...contact, score, score_reasons: reasons};
}

const PLAIN = ['name', 'language', 'script', 'programme', 'programme_key', 'specialisation', 'hostel', 'transport', 'district', 'state',
  'academic_year', 'application_id', 'counsellor_name', 'sentiment', 'lead_id'];

/** Changes the given details of a student and nothing else. */
export async function change(on, contactId, fields) {
  const names = Object.keys(fields).filter((name) => PLAIN.includes(name));
  if (!names.length) return;
  await on.q(`UPDATE contacts SET ${names.map((name, index) => `${name} = $${index + 2}`).join(', ')}, updated_at = now() WHERE id = $1`,
    [contactId, ...names.map((name) => fields[name])]);
}

/** Consent to receive updates. A withdrawal also stops everything that is still waiting for this student. */
export async function setConsent(on, contactId, consent, source, actor = null) {
  const before = await on.one('SELECT consent FROM contacts WHERE id = $1 FOR UPDATE', [contactId]);
  if (!before || before.consent === consent) return false;
  await on.q('UPDATE contacts SET consent = $2, consent_at = now(), consent_source = $3, updated_at = now() WHERE id = $1', [contactId, consent, source]);
  await record(on, contactId, 'consent', {from: before.consent, to: consent, source, ...(consent === 'granted' && {words: CONSENT_WORDS})}, actor);
  if (consent !== 'granted') {
    await on.q(`UPDATE campaign_recipients SET status = 'skipped', reason = 'opted_out' WHERE contact_id = $1 AND status = 'pending'`, [contactId]);
    await on.q(`UPDATE automation_runs SET status = 'stopped', reason = 'opted_out', finished_at = now() WHERE contact_id = $1 AND status = 'waiting'`, [contactId]);
  }
  return true;
}

export const STAGES = ['new', 'contacted', 'counselled', 'interested', 'applied', 'enrolled', 'lost', 'rejected', 'do_not_contact'];
export const APPLICATION = ['none', 'started', 'incomplete', 'submitted', 'payment_due', 'paid', 'admitted'];

export async function setStage(on, contactId, stage, actor) {
  const before = await on.one('SELECT stage FROM contacts WHERE id = $1 FOR UPDATE', [contactId]);
  if (!before || before.stage === stage) return false;
  await on.q('UPDATE contacts SET stage = $2, updated_at = now() WHERE id = $1', [contactId, stage]);
  await record(on, contactId, 'stage', {from: before.stage, to: stage}, actor);
  return true;
}

const REACHED = ['submitted', 'payment_due', 'paid', 'admitted'];

/** The application's progress. Reaching "submitted" counts as the conversion of a campaign of the last 30 days. */
export async function setApplication(on, contactId, status, actor, applicationId) {
  const before = await on.one('SELECT application_status FROM contacts WHERE id = $1 FOR UPDATE', [contactId]);
  if (!before) return false;
  if (applicationId !== undefined) await on.q('UPDATE contacts SET application_id = $2 WHERE id = $1', [contactId, applicationId || null]);
  if (before.application_status === status) return false;
  await on.q('UPDATE contacts SET application_status = $2, updated_at = now() WHERE id = $1', [contactId, status]);
  await record(on, contactId, 'application', {from: before.application_status, to: status}, actor);
  if (REACHED.includes(status) && !REACHED.includes(before.application_status)) await converted(on, contactId, 'application');
  return true;
}

/** Credits the last campaign the student got in the past 30 days, when this is what that campaign was for. */
export const converted = (on, contactId, goal) => on.q(`UPDATE campaign_recipients r SET converted_at = now()
  FROM (SELECT r.campaign_id FROM campaign_recipients r JOIN campaigns c ON c.id = r.campaign_id
    WHERE r.contact_id = $1 AND r.sent_at > now() - interval '30 days' AND r.converted_at IS NULL AND c.goal = $2
    ORDER BY r.sent_at DESC LIMIT 1) last
  WHERE r.contact_id = $1 AND r.campaign_id = last.campaign_id`, [contactId, goal]);

/** A person answers from now on. SRU Buddy stays silent until it is switched on again. */
export async function takeOver(on, contactId, actor) {
  const changed = await on.count(`UPDATE contacts SET ai_enabled = false, taken_by = $2, handover = 'taken', handover_at = coalesce(handover_at, now()),
    resolved_at = NULL, updated_at = now() WHERE id = $1 AND (ai_enabled OR taken_by IS DISTINCT FROM $2)`, [contactId, actor]);
  if (changed) await record(on, contactId, 'taken_over', {}, actor);
  return Boolean(changed);
}

export async function resumeBuddy(on, contactId, actor) {
  const changed = await on.count(`UPDATE contacts SET ai_enabled = true, taken_by = NULL,
    handover = CASE WHEN handover IS NULL THEN NULL ELSE 'resolved' END, updated_at = now() WHERE id = $1 AND NOT ai_enabled`, [contactId]);
  if (changed) await record(on, contactId, 'buddy_resumed', {}, actor);
  return Boolean(changed);
}

/** The student wants a person. SRU Buddy keeps answering until someone takes over, so nobody waits in silence. */
export async function requestPerson(on, contactId, reason, actor = null) {
  const changed = await on.count(`UPDATE contacts SET handover = 'requested', handover_reason = $2, handover_at = now(), resolved_at = NULL,
    updated_at = now() WHERE id = $1 AND (handover IS NULL OR handover = 'resolved')`, [contactId, reason]);
  if (changed) await record(on, contactId, 'person_requested', {reason}, actor);
  return Boolean(changed);
}
