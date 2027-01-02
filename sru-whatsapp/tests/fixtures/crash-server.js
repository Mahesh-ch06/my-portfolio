// A real server process for the crash test. WhatsApp and SRU Buddy are the test's own small servers.
import {serve} from '@hono/node-server';
import {readEnv} from '../../service/env.js';
import {createService} from '../../service/service.js';

const {GRAPH, PORT} = process.env;
const local = (url, options) => fetch(String(url).replace(/^https:\/\/graph\.facebook\.com\/v[\d.]+/, GRAPH), options);
const service = await createService(readEnv(), {fetch: local, lease: 2, pace: 200, log: () => {}});
await service.start();
serve({fetch: service.app.fetch, port: Number(PORT), hostname: '127.0.0.1'}, () => process.send('ready'));
process.on('SIGTERM', async () => { await service.stop(5000); process.exit(0); });
