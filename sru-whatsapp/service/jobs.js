import {randomUUID} from 'node:crypto';

const LEASE = 30; // seconds a claimed job is ours. It is renewed while the job runs, so this is the longest wait after a crash.

/** Lanes, most urgent first. A student who is waiting comes before staff, and both before background work. */
export const LANE = {student: 0, staff: 1, background: 2};

/** Thrown by a handler to have the job tried again after this many seconds. */
export class Again extends Error {
  name = 'Again';

  constructor(seconds, reason) {
    super(reason);
    this.seconds = seconds;
  }
}

/**
 * A queue in the database, so an accepted message survives a crash or a restart. Jobs of one chat run one at a time
 * and in order, on any number of servers.
 */
export function createJobs(db, {log = () => {}, worker = randomUUID(), now = Date.now, lease = LEASE} = {}) {
  const running = new Map();
  let wake = () => {};

  const jobs = {
    worker,
    /** `on` can be a transaction, so that the job exists exactly when what it is about does. */
    async add(kind, data, {on = db, lane = LANE.background, chat = null, key = null, at = null} = {}) {
      const row = await on.one(`INSERT INTO jobs (kind, data, lane, chat, key, run_at) VALUES ($1, $2, $3, $4, $5, coalesce($6, now()))
        ON CONFLICT (key) DO NOTHING RETURNING id`, [kind, data, lane, chat, key, at]);
      setImmediate(() => wake());
      return Boolean(row);
    },

    claim: (limit, lanes) => db.q(`WITH next AS (
        SELECT j.id FROM jobs j
        WHERE j.status = 'queued' AND j.run_at <= now() AND j.lane = ANY($3)
          AND (j.chat IS NULL OR NOT EXISTS (SELECT FROM jobs b WHERE b.chat = j.chat
            AND (b.status = 'running' OR (b.status = 'queued' AND b.id < j.id))))
        ORDER BY j.lane, j.id LIMIT $1 FOR UPDATE SKIP LOCKED)
      UPDATE jobs SET status = 'running', attempts = attempts + 1, worker = $2, lease_until = now() + make_interval(secs => ${Number(lease)})
      FROM next WHERE jobs.id = next.id RETURNING jobs.*`, [limit, worker, lanes]),

    renew: () => running.size && db.q(`UPDATE jobs SET lease_until = now() + make_interval(secs => ${Number(lease)})
      WHERE id = ANY($1) AND worker = $2 AND status = 'running'`, [[...running.keys()], worker]),

    /** Jobs whose server stopped in the middle go back into the queue. */
    async recover() {
      const rows = await db.q(`UPDATE jobs SET status = 'queued', worker = NULL, lease_until = NULL WHERE status = 'running' AND lease_until < now() RETURNING id`);
      if (rows.length) {
        log('jobs_recovered', {count: rows.length});
        wake();
      }
      return rows.length;
    },

    /** Gives everything this server still holds back at once, when it is told to stop. */
    release: () => db.q(`UPDATE jobs SET status = 'queued', worker = NULL, lease_until = NULL WHERE status = 'running' AND worker = $1`, [worker]),

    async run(job, handlers, {most = 8} = {}) {
      running.set(job.id, job);
      try {
        await handlers[job.kind](job.data, job);
        await db.q('DELETE FROM jobs WHERE id = $1 AND worker = $2', [job.id, worker]);
      } catch (error) {
        const over = job.attempts >= (handlers[job.kind]?.most ?? most);
        const seconds = error instanceof Again ? error.seconds : 10 * job.attempts;
        const reason = String(error instanceof Again ? error.message : error.code || error.name).slice(0, 120);
        log(over ? 'job_failed' : 'job_again', {job: job.id, kind: job.kind, attempt: job.attempts, reason});
        await db.q(`UPDATE jobs SET status = $2, run_at = now() + make_interval(secs => $3), worker = NULL, lease_until = NULL, error = $4
          WHERE id = $1 AND worker = $5`, [job.id, over ? 'failed' : 'queued', seconds, reason, worker]);
      } finally {
        running.delete(job.id);
      }
    },

    /**
     * Keeps taking jobs until stopped. `size` at a time, so that many students are answered side by side. A few places
     * are never given to background work.
     */
    work(handlers, {size = 50, idle = 1000, keep = Math.ceil(size / 4)} = {}) {
      let stopped = false;
      let timer = null;
      let busy = false;
      let again = false;
      const open = new Set();
      const look = async () => {
        if (stopped) return;
        if (busy) { again = true; return; }
        busy = true;
        clearTimeout(timer);
        try {
          do {
            again = false;
            const free = size - open.size;
            const taken = free > 0 ? await jobs.claim(free, free > keep ? [0, 1, 2] : [0, 1]) : [];
            for (const job of taken) {
              const task = jobs.run(job, handlers).catch((error) => log('job_lost', {job: job.id, reason: error.code || error.name}))
                .finally(() => { open.delete(task); look(); });
              open.add(task);
            }
          } while (again && !stopped);
        } catch (error) {
          log('queue_unreachable', {reason: error.code || error.name});
        } finally {
          busy = false;
          if (!stopped) timer = setTimeout(look, idle);
        }
      };
      wake = look;
      const heart = setInterval(() => Promise.resolve(jobs.renew()).catch(() => {}), lease * 1000 / 3);
      const sweep = setInterval(() => jobs.recover().catch(() => {}), lease * 1000 / 3);
      jobs.recover().catch(() => {}).finally(look);
      return async function stop(patience = 20_000) {
        stopped = true;
        clearTimeout(timer);
        clearInterval(heart);
        clearInterval(sweep);
        const until = now() + patience;
        while (open.size && now() < until) await Promise.race([...open, new Promise((done) => setTimeout(done, 250))]);
        await jobs.release();
      };
    },

    /** Jobs that were given up go back into the queue, once the reason for it is gone. */
    async retry() {
      const count = await db.count(`UPDATE jobs SET status = 'queued', attempts = 0, run_at = now(), error = NULL WHERE status = 'failed'`);
      wake();
      return {count};
    },

    health: () => db.one(`SELECT count(*) FILTER (WHERE status = 'queued') AS queued, count(*) FILTER (WHERE status = 'running') AS running,
      count(*) FILTER (WHERE status = 'failed') AS failed,
      count(*) FILTER (WHERE status = 'queued' AND lane = 0 AND run_at <= now()) AS students_waiting,
      coalesce(extract(epoch FROM now() - min(created_at) FILTER (WHERE status = 'queued' AND lane = 0 AND run_at <= now())), 0)::int AS longest_wait FROM jobs`),
  };
  return jobs;
}
