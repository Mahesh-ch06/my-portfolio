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
  const graph = (path) => get(`${GRAPH}/${path}`, {headers: {authorization: `Bearer ${config.token}`}});
  try {
    const sender = await graph(`${config.phoneId}?fields=display_phone_number`);
    if (!sender.ok && sender.status < 500) {
      issues.push(`WhatsApp refused the access token or phone number ID (code ${Number(sender.body?.error?.code) || 'unknown'})`);
    } else if (config.testers.has(String(sender.body?.display_phone_number).replace(/\D/g, ''))) {
      issues.push('WHATSAPP_TEST_RECIPIENT holds the bot\'s own number');
    }
    if (sender.ok) {
      // A token can read the number and still not be allowed to send from it.
      const [token, health] = await Promise.all([
        graph(`debug_token?input_token=${encodeURIComponent(config.token)}`), graph(`${config.phoneId}?fields=health_status`),
      ]);
      const {scopes, expires_at: expires} = token.body?.data || {};
      if (Array.isArray(scopes)) {
        console.log(`Access token permissions: ${scopes.filter((scope) => /^[a-z_]+$/.test(scope)).join(', ') || 'none'}.`);
        if (!scopes.includes('whatsapp_business_messaging')) issues.push('The access token may not send messages: it lacks whatsapp_business_messaging');
      } else {
        console.warn(`Warning: the access token's permissions could not be read (code ${Number(token.body?.error?.code) || 'unknown'}).`);
      }
      if (expires > 0) console.warn(`Warning: this is a temporary access token. It expires in ${Math.round((expires * 1000 - Date.now()) / 3_600_000)} hour(s).`);

      const entities = health.body?.health_status?.entities;
      if (!entities) console.warn(`Warning: WhatsApp's sending status could not be read (code ${Number(health.body?.error?.code) || 'unknown'}).`);
      for (const entity of entities || []) {
        const reasons = (entity.errors || []).map((error) => `${Number(error.error_code) || 'unknown'} ${error.error_description || ''}`);
        const text = [`${entity.entity_type}: ${entity.can_send_message}`, ...reasons].join('; ').replace(/\d{7,}/g, '…');
        (entity.can_send_message === 'AVAILABLE' ? console.log : console.warn)(`Sending status, ${text}`);
      }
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
