import {createHmac} from 'node:crypto';
import {change, converted, record, requestPerson, rescore, setConsent} from './people.js';

/**
 * The conversation engine's memory, in the database. It lasts: a student who comes back after months is still known.
 * The queue already keeps one student's messages in order, so no lock is needed here.
 */
export function createMemory({db, config, buddy}) {
  const short = (text) => createHmac('sha256', config.secret || 'sru').update(text).digest('hex').slice(0, 10);
  const contact = (waId) => db.one('SELECT * FROM contacts WHERE wa_id = $1', [waId]);

  return {
    async load(waId) {
      const row = await contact(waId);
      if (!row) return null;
      const programme = row.memory.programme;
      return {
        ...row.memory, epoch: row.epoch, consent: row.consent,
        ...(row.name && {name: row.name}),
        // A language or course staff corrected in the CRM counts from now on
        ...(row.language && !row.memory.language && {language: {language: row.language, script: row.script || 'Latn'}}),
        ...(programme && programme.key === row.programme_key && {programme}),
      };
    },

    async save(waId, state) {
      const {epoch, consent, ...memory} = state;
      await db.q('UPDATE contacts SET memory = $2 WHERE wa_id = $1', [waId, JSON.stringify(memory)]);
    },

    async claim(messageId) {
      return Boolean(await db.one('SELECT id FROM messages WHERE wamid = $1 AND done_at IS NULL', [messageId]));
    },
    finish: (messageId) => db.q('UPDATE messages SET done_at = now() WHERE wamid = $1 AND done_at IS NULL', [messageId]),
    lock: async () => async () => {},
    ref: (messageId) => short(`ref:${messageId}`),

    /** True while a person answers this student. */
    async silent(waId) {
      const row = await db.one('SELECT ai_enabled FROM contacts WHERE wa_id = $1', [waId]);
      return row ? !row.ai_enabled : false;
    },

    /** Writes down what a turn showed about the student, for the CRM, the reports and the automations. */
    async learn(waId, facts, messageId) {
      await db.tx(async (t) => {
        const row = await t.one('SELECT * FROM contacts WHERE wa_id = $1 FOR UPDATE', [waId]);
        if (!row) return;
        if (facts.forgotten) return void await forget(t, row);
        const {profile = {}} = facts;
        const changes = {};
        const name = facts.name || profile.name;
        if (name && name !== row.name) changes.name = name;
        if (facts.language?.language) Object.assign(changes, {language: facts.language.language, script: facts.language.script || null});
        if (profile.home_state && profile.home_state !== row.state) changes.state = profile.home_state;
        if (facts.sentiment) changes.sentiment = facts.sentiment;
        if (facts.topic === 'hostel' && row.hostel === null) changes.hostel = true;
        if (facts.topic === 'transport' && row.transport === null) changes.transport = true;
        let {programme} = facts;
        if (!programme && profile.program_interest && profile.program_interest !== row.programme_key) programme = await course(profile.program_interest);
        if (programme && programme.key !== row.programme_key) {
          const special = /\(([^()]+)\)$/.exec(programme.name)?.[1] || null;
          Object.assign(changes, {programme: programme.name, programme_key: programme.key, specialisation: special});
          await record(t, row.id, 'programme', {key: programme.key, name: programme.name});
        }
        await change(t, row.id, changes);

        const academic = {...(profile.percent && {percent: profile.percent}), ...(profile.board && {board: profile.board}),
          ...(profile.eapcet_rank && {eapcet_rank: profile.eapcet_rank}), ...(profile.jee_percentile && {jee_percentile: profile.jee_percentile}), ...facts.academic};
        if (Object.keys(academic).length) await t.q('UPDATE contacts SET academic = academic || $2 WHERE id = $1', [row.id, academic]);
        if (facts.scholarship) {
          await t.q('UPDATE contacts SET scholarship = $2 WHERE id = $1', [row.id, facts.scholarship]);
          await record(t, row.id, 'estimate', facts.scholarship);
          await converted(t, row.id, 'estimate');
        }
        if (facts.topic && !row.interests.includes(facts.topic)) {
          await t.q('UPDATE contacts SET interests = array_append(interests, $2) WHERE id = $1', [row.id, facts.topic]);
          await record(t, row.id, 'interest', {topic: facts.topic, programme: programme?.name || row.programme});
        }
        if (facts.consent) await setConsent(t, row.id, facts.consent, facts.consent === 'withdrawn' ? 'The student wrote STOP' : 'Asked in the WhatsApp chat');
        if (facts.person) {
          await requestPerson(t, row.id, 'Asked in the chat');
          await converted(t, row.id, 'counsellor');
        }
        if (facts.call) await record(t, row.id, 'call_requested', {});
        await t.q('UPDATE messages SET insight = $2 WHERE wamid = $1', [messageId, {
          topic: facts.topic || null, sentiment: facts.sentiment || null, asked: facts.asked, unanswered: facts.unanswered,
        }]);
        await rescore(t, row.id);
      });
    },
  };

  /** The full name of a programme SRU Buddy has noted for the student, from SRU Buddy itself. */
  async function course(key) {
    const found = (await buddy.programmes()).find((one) => one.key === key);
    return found ? {key, name: found.name.replace(/\s*\([^()]*\)$/, '')} : null;
  }

  /** The number has a new owner: everything personal goes, and SRU Buddy starts a new memory for it. */
  async function forget(t, row) {
    await t.q(`UPDATE contacts SET name = NULL, programme = NULL, programme_key = NULL, specialisation = NULL, academic = '{}', scholarship = '{}',
      hostel = NULL, transport = NULL, district = NULL, state = NULL, application_id = NULL, application_status = 'none', counsellor_name = NULL,
      stage = 'new', lead_id = NULL, interests = '{}', sentiment = NULL, consent = 'unknown', consent_at = NULL, consent_source = NULL,
      handover = NULL, handover_reason = NULL, epoch = epoch + 1, updated_at = now() WHERE id = $1`, [row.id]);
    await t.q(`UPDATE automation_runs SET status = 'stopped', reason = 'new_owner', finished_at = now() WHERE contact_id = $1 AND status = 'waiting'`, [row.id]);
    await t.q(`UPDATE campaign_recipients SET status = 'skipped', reason = 'new_owner' WHERE contact_id = $1 AND status = 'pending'`, [row.id]);
    await t.q(`UPDATE follow_ups SET status = 'cancelled', reason = 'new_owner', finished_at = now() WHERE contact_id = $1 AND status = 'pending'`, [row.id]);
    await record(t, row.id, 'new_owner', {});
    await rescore(t, row.id);
  }
}
