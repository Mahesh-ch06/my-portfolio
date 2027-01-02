// Runs before each deployment. It only reads. A production deployment stops here when the bot could not answer.
import {GRAPH, readConfig} from '../lib/config.js';

const production = process.env.VERCEL_ENV === 'production';
const {config, issues} = readConfig();
const get = async (url, options) => {
  const response = await fetch(url, {...options, signal: AbortSignal.timeout(90_000)});
  return {ok: response.ok, status: response.status, body: await response.json().catch(() => null)};
};

if (!production && !config.token) {
  console.log('Skipped: the WhatsApp settings exist only in production.');
  process.exit(0);
}

if (!issues.length) {
  try {
    const sender = await get(`${GRAPH}/${config.phoneId}?fields=display_phone_number`, {headers: {authorization: `Bearer ${config.token}`}});
    if (!sender.ok && sender.status < 500) {
      issues.push(`WhatsApp refused the access token or phone number ID (code ${Number(sender.body?.error?.code) || 'unknown'})`);
    } else if (config.testers.has(String(sender.body?.display_phone_number).replace(/\D/g, ''))) {
      issues.push('WHATSAPP_TEST_RECIPIENT holds the bot\'s own number');
    }
  } catch {
    console.warn('Warning: WhatsApp could not be reached, so the access token was not checked.');
  }
}

try {
  const buddy = await get(`${config.buddyUrl}/ping`);
  if (!buddy.ok) console.warn(`Warning: SRU Buddy answered with ${buddy.status}.`);
} catch {
  console.warn('Warning: SRU Buddy did not answer. It may be waking up.');
}

for (const issue of issues) console.error(`Problem: ${issue}.`);
console.log(issues.length ? 'The WhatsApp bot is not ready.' : `The WhatsApp bot is ready for ${config.everyone ? 'everyone' : `${config.testers.size} tester(s)`}.`);
process.exit(issues.length ? 1 : 0);
