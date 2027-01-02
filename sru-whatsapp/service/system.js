import {PROFILE, STARTERS, profileOf, same} from '../lib/profile.js';
import {Refused} from './check.js';

const DOWN = 120_000; // the database may be away this long, for example while Render updates it, before the service counts as down

/** How the service is doing: for Render's health check, and for the CRM's Integrations page. */
export function createSystem({db, config, canReceive, canSend, missing, meta, jobs, clock, log}) {
  let lastGood = Date.now();
  let number = {value: null, until: 0};
  const started = Date.now();

  async function onMeta() {
    if (!canSend) return null;
    if (Date.now() > number.until) {
      const [about, apps] = await Promise.all([meta.number(), meta.subscribed()]);
      const name = about.body?.whatsapp_business_manager_messaging_limit;
      number = {until: Date.now() + 60_000, value: about.ok ? {
        ok: true, phone: about.body.display_phone_number, name: about.body.verified_name, name_status: about.body.name_status || null, quality: about.body.quality_rating || null, status: about.body.status || null,
        speed: about.body.throughput?.level || null, limit: (typeof name === 'object' ? name?.tier : name) || null, subscribed: apps.ok ? Boolean(apps.body?.data?.length) || meta.mock : null,
        problems: (about.body.health_status?.entities || []).flatMap((one) => one.errors || []).map((one) => ({code: one.error_code, text: one.error_description, help: one.possible_solution})).slice(0, 10),
      } : {ok: false, reason: about.words}};
    }
    return number.value;
  }

  /** What students see of the number before they write, next to what it should be. */
  async function front() {
    const [profile, starters] = await Promise.all([meta.profile(), meta.starters()]);
    const failed = [profile, starters].find((one) => !one.ok);
    if (failed) throw new Refused(502, `Meta did not show the number’s profile: ${failed.words}`);
    const now = {...profileOf(profile.body?.data?.[0]), starters: starters.body?.conversational_automation?.prompts || []};
    return {now, ours: {...PROFILE, starters: STARTERS}, same: same(now, {...PROFILE, starters: STARTERS})};
  }
  const connected = () => { if (!canSend) throw new Refused(409, 'WhatsApp is not connected yet.'); };

  async function buddy() {
    const begun = Date.now();
    try {
      const response = await fetch(`${config.buddyUrl}/health`, {signal: AbortSignal.timeout(8000)});
      await response.body?.cancel();
      return {ok: response.ok, ms: Date.now() - begun};
    } catch {
      return {ok: false, ms: null}; // it may be asleep: the first question wakes it up
    }
  }

  return {
    async alive() {
      try {
        const queue = await jobs.health();
        lastGood = Date.now();
        return {status: 'ok', database: true, receiving: canReceive, sending: canSend, waiting: queue.students_waiting, longest_wait: queue.longest_wait, version: config.version, up: Math.round((Date.now() - started) / 1000)};
      } catch (error) {
        log('health_database', {reason: error.code || error.name});
        return {status: Date.now() - lastGood > DOWN ? 'down' : 'degraded', database: false, version: config.version};
      }
    },

    async front() {
      connected();
      return front();
    },
    /** Puts our profile and starters on the number. Gives what was there before, so that it can be put back. */
    async dress() {
      connected();
      const before = await front();
      if (before.same) return {...before, before: null};
      for (const done of [await meta.saveProfile(PROFILE), await meta.saveStarters(STARTERS)]) if (!done.ok) throw new Refused(502, `Meta did not take it: ${done.words}`);
      return {...await front(), before: before.now};
    },

    async state(host) {
      const [whatsapp, brain, queue, servers, size, failed, last] = await Promise.all([
        onMeta(), buddy(), jobs.health(), db.q('SELECT id, role, version, started_at, seen_at FROM workers ORDER BY seen_at DESC LIMIT 10'),
        db.one('SELECT pg_database_size(current_database()) AS bytes'), db.q(`SELECT kind, error, count(*) AS count, max(created_at) AS at FROM jobs WHERE status = 'failed' GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 20`),
        db.one(`SELECT max(created_at) FILTER (WHERE direction = 'in') AS received, max(sent_at) FILTER (WHERE direction = 'out') AS sent FROM messages WHERE created_at > now() - interval '30 days'`),
      ]);
      return {
        whatsapp, can_send: canSend, can_receive: canReceive, mock: config.mock, missing, stage: config.stage, version: config.version, everyone: config.everyone, testers: config.testers.size, webhook: `https://${host}/webhook`,
        buddy: {...brain, url: config.buddyUrl, service_key: Boolean(config.buddyKey)}, queue, failed, servers, sender: clock ? clock.holds() : null, database: size.bytes, last,
      };
    },
  };
}
