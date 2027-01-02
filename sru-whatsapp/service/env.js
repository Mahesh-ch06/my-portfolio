import {log, readConfig} from '../lib/config.js';

const CRM = 'https://crm.srubuddy.in,https://srubuddy.in';
const list = (text) => text.split(',').map((one) => one.trim().replace(/\/+$/, '')).filter(Boolean);
const whole = (text, otherwise, low, high) => (/^\d+$/.test(text || '') ? Math.min(high, Math.max(low, Number(text))) : otherwise);

/**
 * The service's settings. Only the database is needed to start: without Meta's credentials the service runs, the CRM
 * works, and WhatsApp itself stays switched off. `missing` says what is still needed for it.
 */
export function readEnv(env = process.env) {
  const {config: bot, issues} = readConfig(env);
  const stage = (env.APP_ENV || 'production').trim().toLowerCase();
  const config = {
    ...bot,
    accountId: env.WHATSAPP_BUSINESS_ACCOUNT_ID?.trim() || '',
    databaseUrl: env.DATABASE_URL?.trim() || '',
    stage,
    production: stage === 'production',
    port: whole(env.PORT, 10000, 1, 65535),
    role: ['web', 'worker'].includes(env.SERVICE_ROLE) ? env.SERVICE_ROLE : 'all',
    origins: list(env.CRM_ORIGINS || CRM),
    size: whole(env.REPLY_CONCURRENCY, 120, 1, 1000),
    pool: whole(env.DATABASE_POOL_SIZE, 15, 2, 100),
    version: (env.RENDER_GIT_COMMIT || '').slice(0, 7) || 'local',
  };
  // Stand-in for WhatsApp, so that everything can be tried without an account. Never in production.
  config.mock = !config.production && !config.token;
  if (config.mock) {
    config.phoneId ||= '100000000000001';
    config.accountId ||= '100000000000002';
    config.secret ||= 'local-app-secret';
    config.verifyToken ||= 'local-verify-token';
  }
  const missing = config.mock ? [] : issues;
  if (!config.mock && !/^\d{5,25}$/.test(config.accountId)) missing.push('WHATSAPP_BUSINESS_ACCOUNT_ID is missing or malformed');
  return {
    config, missing,
    // Receiving needs the webhook's secrets. Sending needs the token and the number as well.
    canReceive: Boolean(config.verifyToken && config.secret && /^\d{5,25}$/.test(config.phoneId)),
    canSend: config.mock || Boolean(config.token && !/\s/.test(config.token) && /^\d{5,25}$/.test(config.phoneId)),
  };
}

export {log};
