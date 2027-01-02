import {randomUUID} from 'node:crypto';

const DAY = 86_400_000;
const IST_DAY = (at) => new Date(at).toLocaleDateString('en-CA', {timeZone: 'Asia/Kolkata'});

/**
 * Everything that happens by itself: campaigns, automations, follow-ups, clean-up and Meta's figures. Several servers
 * may run, but only the one that holds the lease does this work. If it stops, another takes over within 20 seconds.
 */
export function createClock({db, config, canSend, prefs, campaigns, automations, inbox, outbox, templates, meta, jobs, log, pace = 1000}) {
  const holder = randomUUID();
  let mine = false;
  let stopped = false;
  const timers = new Set();
  const busy = new Set(); // what is being done at this moment
  const noted = (work) => { busy.add(work); return work.finally(() => busy.delete(work)); };

  const lease = async () => {
    if (stopped) return;
    const row = await db.one(`INSERT INTO leases (name, holder, until) VALUES ('clock', $1, now() + interval '20 seconds') ON CONFLICT (name) DO UPDATE SET holder = excluded.holder, until = excluded.until
      WHERE leases.holder = excluded.holder OR leases.until < now() RETURNING holder`, [holder]).catch(() => null);
    mine = Boolean(row);
  };

  const safely = (name, work) => async () => {
    try {
      return await work();
    } catch (error) {
      log('clock_failed', {task: name, reason: error.code || error.name});
      return null;
    }
  };

  /** A task repeats after it has ended, so that a slow one never runs twice at a time. */
  function every(name, seconds, work) {
    const task = safely(name, work);
    const turn = async () => {
      if (stopped) return;
      if (mine) await noted(task());
      if (stopped) return;
      const timer = setTimeout(() => { timers.delete(timer); turn(); }, seconds * pace);
      timers.add(timer);
    };
    turn();
  }

  const tasks = {
    /** Students who are waiting come first: a campaign slows down, and stops when the queue is long. */
    async send() {
      if (!canSend) return 0;
      const {students_waiting: waiting, longest_wait: longest} = await jobs.health();
      if (waiting > 200 || longest > 20) return 0;
      const {sendRate} = await prefs.get();
      return campaigns.step(Math.max(1, Math.floor(waiting > 20 || longest > 5 ? sendRate / 4 : sendRate)));
    },
    async charges() {
      if (!canSend || meta.mock) return;
      const now = Date.now();
      const start = Math.floor((now - 35 * DAY) / 1000);
      const sent = await meta.charges(start, Math.floor(now / 1000));
      if (!sent.ok) return void log('charges_not_read', {code: sent.code, reason: sent.reason});
      const points = (sent.body?.pricing_analytics?.data || []).flatMap((one) => one.data_points || []);
      for (const one of points) {
        await db.q(`INSERT INTO charges (day, category, type, country, volume, cost, currency) VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (day, category, type, country) DO UPDATE SET volume = excluded.volume, cost = excluded.cost, currency = excluded.currency, synced_at = now()`,
        [IST_DAY(one.start * 1000), String(one.pricing_category || 'UNKNOWN').toLowerCase(), String(one.pricing_type || 'REGULAR').toLowerCase(), one.country || '', Number(one.volume) || 0, Number(one.cost) || 0, sent.body.currency || null]);
      }
    },
    /** What is no longer needed goes, as set in the CRM. */
    async clean() {
      const {keepMessages} = await prefs.get();
      const old = await db.count(`DELETE FROM messages WHERE id IN (SELECT id FROM messages WHERE created_at < now() - make_interval(days => $1) LIMIT 20000)`, [keepMessages]);
      await db.q(`DELETE FROM events WHERE id IN (SELECT id FROM events WHERE at < now() - make_interval(days => $1) LIMIT 20000)`, [keepMessages]);
      await db.q(`UPDATE imports SET status = 'cancelled', rows = NULL WHERE status = 'ready' AND created_at < now() - interval '2 days'`);
      await db.q(`DELETE FROM jobs WHERE status = 'failed' AND created_at < now() - interval '30 days'`);
      await db.q(`DELETE FROM audit WHERE at < now() - interval '3 years'`);
      await db.q(`DELETE FROM workers WHERE seen_at < now() - interval '1 day'`);
      if (old) log('old_messages_deleted', {count: old});
    },
  };

  return {
    tasks,
    async start() {
      await lease();
      const beat = setInterval(() => noted(lease()), 5 * pace);
      timers.add(beat);
      every('campaigns', 1, tasks.send);
      every('begin', 3, () => (canSend ? campaigns.begin() : null));
      every('recover', 60, campaigns.recover);
      every('events', 3, automations.react);
      every('runs', 3, automations.run);
      every('quiet', 300, automations.quiet);
      every('follow-ups', 5, inbox.runFollowUps);
      every('unconfirmed', 60, outbox.giveUp);
      every('templates', 3600, () => (canSend && !config.mock ? templates.sync() : null));
      every('charges', 6 * 3600, tasks.charges);
      every('clean', 24 * 3600, tasks.clean);
    },
    /** Lets what is on its way finish, so that every message sent is noted, and only then makes room for another server. */
    async stop(patience = 10_000) {
      stopped = true;
      for (const timer of timers) clearTimeout(timer);
      let timer;
      await Promise.race([Promise.allSettled([...busy]), new Promise((done) => { timer = setTimeout(done, patience); })]);
      clearTimeout(timer);
      await db.q(`DELETE FROM leases WHERE name = 'clock' AND holder = $1`, [holder]).catch(() => {});
    },
    id: holder,
    holds: () => mine,
  };
}
