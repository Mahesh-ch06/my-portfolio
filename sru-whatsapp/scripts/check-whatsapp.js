// Runs before each deployment. It messages nobody. A production deployment stops here when the bot could not answer.
import {readConfig} from '../lib/config.js';
import {createGraph, why} from '../lib/graph.js';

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
  const graph = createGraph(config);
  try {
    const sender = await graph(`${config.phoneId}?fields=display_phone_number`);
    if (!sender.ok && sender.status < 500) {
      issues.push(`WhatsApp refused the access token or phone number ID (code ${Number(sender.body?.error?.code) || 'unknown'})`);
    } else if (config.testers.has(String(sender.body?.display_phone_number).replace(/\D/g, ''))) {
      issues.push('WHATSAPP_TEST_RECIPIENT holds the bot\'s own number');
    }
    if (sender.ok) {
      // A token can read the number and still not be allowed to send from it.
      const [token, health, number, sending] = await Promise.all([
        graph(`debug_token?input_token=${encodeURIComponent(config.token)}`),
        graph(`${config.phoneId}?fields=health_status`),
        graph(`${config.phoneId}?fields=account_mode,status`),
        // A message from the number to itself. Meta always refuses it, so nobody gets one, and the refusal says why.
        graph(`${config.phoneId}/messages`, {
          messaging_product: 'whatsapp', to: String(sender.body?.display_phone_number).replace(/\D/g, ''), type: 'text', text: {body: 'Check'},
        }),
      ]);
      const word = (value) => /^[A-Z_]{1,40}$/.test(value) ? value : 'unknown';
      console.log(`Number: ${number.body?.account_mode === 'SANDBOX' ? 'Meta test number' : word(number.body?.account_mode)}, ${word(number.body?.status)}.`);
      const refusal = Number(sending.body?.error?.code) || 0;
      if ([3, 10, 190, 200, 131005].includes(refusal)) {
        // Only a warning: this is usually put right in Meta, and then the deployed bot answers without a new deployment.
        console.warn(`Warning: Meta does not let this access token send from this number (code ${refusal}, ${why(sending.body)}), so replies will not arrive.`);
      } else if (sending.status >= 500) {
        console.warn(`Warning: Meta could not say whether this access token may send (answer ${sending.status}).`);
      } else {
        console.log(`Meta lets this access token send from this number (answer ${sending.status}, code ${refusal}, ${why(sending.body)}).`);
      }

      const entities = health.body?.health_status?.entities;
      const {scopes, expires_at: expires, granular_scopes: granted} = token.body?.data || {};
      // A token can hold the permission for other WhatsApp accounts only. No list means all of them.
      const account = String((entities || []).find((entity) => entity.entity_type === 'WABA')?.id || '');
      const accounts = (Array.isArray(granted) ? granted : []).find((grant) => grant.scope === 'whatsapp_business_messaging')?.target_ids;
      if (account && accounts?.length) {
        const listed = accounts.map(String).includes(account);
        (listed ? console.log : console.warn)(`${listed ? '' : 'Warning: '}The token may send for ${accounts.length} WhatsApp account(s), ${listed ? 'including' : 'but not'} the one this number belongs to.`);
      }
      if (Array.isArray(scopes)) {
        console.log(`Access token permissions: ${scopes.filter((scope) => /^[a-z_]+$/.test(scope)).join(', ') || 'none'}.`);
        if (!scopes.includes('whatsapp_business_messaging')) issues.push('The access token may not send messages: it lacks whatsapp_business_messaging');
      } else {
        console.warn(`Warning: the access token's permissions could not be read (code ${Number(token.body?.error?.code) || 'unknown'}).`);
      }
      if (expires > 0) console.warn(`Warning: this is a temporary access token. It expires in ${Math.round((expires * 1000 - Date.now()) / 3_600_000)} hour(s).`);

      // Meta delivers messages only when this app is subscribed to the account, and the webhook to "messages".
      const app = String(token.body?.data?.app_id || '');
      if (/^\d+$/.test(app)) {
        const [subscribed, hooks] = await Promise.all([
          account ? graph(`${account}/subscribed_apps`) : {},
          graph(`${app}/subscriptions`, null, `${app}|${config.secret}`),
        ]);
        const apps = subscribed.body?.data;
        if (!Array.isArray(apps)) console.warn(`Warning: the account's subscribed apps could not be read (code ${subscribed.code}).`);
        else if (apps.some((one) => String(one.whatsapp_business_api_data?.id) === app)) console.log('The app is subscribed to the WhatsApp account.');
        else console.warn('Warning: the app is not subscribed to the WhatsApp account, so messages may not arrive.');
        const hook = (Array.isArray(hooks.body?.data) ? hooks.body.data : []).find((one) => one.object === 'whatsapp_business_account');
        if (hooks.ok && hook?.active && hook.fields?.some((field) => (field.name || field) === 'messages')) {
          const url = URL.canParse(hook.callback_url) ? new URL(hook.callback_url) : null;
          console.log(`Webhook: active for messages at ${url ? url.host + url.pathname : 'an unknown address'}.`);
        } else {
          console.warn(`Warning: ${hooks.ok ? 'the webhook is not active for messages' : `the webhook could not be read (code ${hooks.code})`}.`);
        }
      }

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
