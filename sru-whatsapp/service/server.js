import {serve} from '@hono/node-server';
import {Hono} from 'hono';
import {log, readEnv} from './env.js';
import {createService} from './service.js';

const env = readEnv();
const {config, missing} = env;
let service = null;
let stopping = false;

/** Until the database is there, the service says what is missing instead of failing to start. */
const waiting = new Hono();
waiting.get('/health', (c) => c.json({status: 'starting', database: false, version: config.version}));
waiting.all('*', (c) => c.json({error: 'The WhatsApp service is starting. Please try again in a moment.'}, 503));

const server = serve({fetch: (request, ...rest) => (service ? service.app : waiting).fetch(request, ...rest), port: config.port, hostname: '0.0.0.0'}, () => log('listening', {port: config.port, role: config.role, stage: config.stage}));

for (const issue of missing) log('not_set_up', {issue: issue.replace(/\s+/g, '_')});
if (config.mock) log('stand_in_for_whatsapp');

async function begin() {
  if (!config.databaseUrl) return log('not_set_up', {issue: 'DATABASE_URL_is_missing'});
  for (let pause = 2; !stopping; pause = Math.min(60, pause * 2)) {
    try {
      const made = await createService(env);
      await made.start();
      service = made;
      return log('ready', {receiving: env.canReceive, sending: env.canSend});
    } catch (error) {
      log('start_failed', {reason: error.code || error.name, again_in: pause});
      await new Promise((done) => setTimeout(done, pause * 1000));
    }
  }
}

/** Render stops a server with SIGTERM and waits 30 seconds. What is not finished by then is in the queue. */
async function end(signal) {
  if (stopping) return;
  stopping = true;
  log('stopping', {signal});
  const hard = setTimeout(() => process.exit(1), 28_000);
  server.close();
  await service?.stop(20_000).catch((error) => log('stop_failed', {reason: error.code || error.name}));
  clearTimeout(hard);
  process.exit(0);
}
process.on('SIGTERM', () => end('SIGTERM'));
process.on('SIGINT', () => end('SIGINT'));
process.on('unhandledRejection', (error) => log('unhandled', {reason: error?.code || error?.name}));
process.on('uncaughtException', (error) => { log('crashed', {reason: error?.code || error?.name}); end('crash'); });

begin();
