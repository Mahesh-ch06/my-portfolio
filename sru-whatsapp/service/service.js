import {createAccess, createAudit} from './access.js';
import {createApp} from './app.js';
import {createAutomations} from './automations.js';
import {createSegments} from './audience.js';
import {createBuddy} from '../lib/buddy.js';
import {createCampaigns} from './campaigns.js';
import {createClock} from './clock.js';
import {createContacts} from './contacts.js';
import {createCrm} from './crm.js';
import {log as toConsole} from './env.js';
import {connect, migrate} from './db.js';
import {createInbound} from './inbound.js';
import {createInbox} from './inbox.js';
import {createJobs} from './jobs.js';
import {createMedia} from './media.js';
import {createMemory} from './memory.js';
import {createWriter} from './messages.js';
import {createMeta, createMockMeta} from './meta.js';
import {createMoney} from './money.js';
import {createOutbox} from './outbox.js';
import {createPreferences} from './preferences.js';
import {createReplies} from './replies.js';
import {createReports} from './reports.js';
import {seed} from './seeds.js';
import {createSystem} from './system.js';
import {createTemplates} from './templates.js';

/**
 * Puts the service together. `env` is what readEnv gives. Tests pass their own `fetch`, `meta` and `pace` (how long a
 * second of the clock takes).
 */
export async function createService(env, {fetch = globalThis.fetch, log = toConsole, meta: ownMeta = null, pace = 1000, lease, role = env.config.role} = {}) {
  const {config, missing, canReceive, canSend} = env;
  const db = connect(config.databaseUrl, {size: config.pool, log});
  await migrate(db, {log});
  const audit = createAudit(db);
  const prefs = createPreferences(db);
  const jobs = createJobs(db, {log, lease});
  let outbox = null;
  const meta = ownMeta || (config.mock ? createMockMeta(config, {report: (status) => outbox.report(status).catch((error) => log('mock_report', {reason: error.code || error.name})), pace: Math.min(400, pace)}) : createMeta(config, {fetch}));
  outbox = createOutbox({db, meta, config, canSend, prefs, log});
  const buddy = createBuddy(config, {fetch});
  const crm = createCrm({config, db, fetch});
  const media = createMedia({db, meta});
  const money = createMoney({db, prefs, meta});
  const templates = createTemplates({db, meta, media, canSend, log});
  const writer = createWriter({db, prefs, media, templates, money, outbox});
  const contacts = createContacts({db, crm, log});
  const campaigns = createCampaigns({db, config, canSend, prefs, money, templates, outbox, log});
  const automations = createAutomations({db, prefs, writer, money, log});
  const inbox = createInbox({db, config, buddy, writer, outbox, jobs, contacts, meta});
  const memory = createMemory({db, config, buddy});
  const replies = createReplies({db, config, prefs, memory, buddy, meta, outbox, jobs, log});
  const inbound = createInbound({db, config, canReceive, jobs, outbox, log});
  const clock = role === 'web' ? null : createClock({db, config, canSend, prefs, campaigns, automations, inbox, outbox, templates, meta, jobs, log, pace});
  const system = createSystem({db, config, canReceive, canSend, missing, meta, jobs, clock, log});
  await seed(db);

  const parts = {...env, log, db, audit, prefs, jobs, outbox, buddy, crm, media, money, templates, writer, contacts, campaigns, automations, inbox, memory, replies, inbound, clock, system, meta,
    segments: createSegments(db), reports: createReports({db, money, prefs}), access: createAccess({config, fetch})};
  const app = createApp(parts);
  let stopWork = null;
  let beat = null;

  return {
    ...parts, app,
    /** Starts answering and sending. A server with the role "web" only takes requests. */
    async start() {
      const seen = () => db.q(`INSERT INTO workers (id, role, version) VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET seen_at = now()`, [jobs.worker, role, config.version]).catch(() => {});
      await seen();
      beat = setInterval(seen, 30_000);
      if (role === 'web') return;
      stopWork = jobs.work(replies, {size: config.size});
      await clock.start();
    },
    /** Finishes what is being sent, gives the rest back to the queue, and closes the database. */
    async stop(patience) {
      clearInterval(beat);
      await Promise.all([clock?.stop(patience), stopWork?.(patience)]);
      await db.q('DELETE FROM workers WHERE id = $1', [jobs.worker]).catch(() => {});
      await db.close();
    },
  };
}
