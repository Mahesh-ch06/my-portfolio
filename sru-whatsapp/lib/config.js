const VERSION = 'v27.0';
const BUDDY = 'https://university-ai-luwe.onrender.com';
const SITE = 'https://srubuddy.in';

const digits = (value) => value.trim().replace(/^\+/, '').replace(/[ ()-]/g, '');

/** Every setting comes from the environment, so moving to the university's own WhatsApp account changes no code. */
export function readConfig(env = process.env) {
  const config = {
    verifyToken: env.WHATSAPP_VERIFY_TOKEN?.trim() || '',
    secret: env.WHATSAPP_APP_SECRET?.trim() || '',
    token: (env.WHATSAPP_ACCESS_TOKEN || '').trim().replace(/^Bearer[ \t]+/i, ''),
    phoneId: env.WHATSAPP_PHONE_NUMBER_ID?.trim() || '',
    testers: new Set((env.WHATSAPP_TEST_RECIPIENT || '').split(',').map(digits).filter(Boolean)),
    // Answering everyone is a deliberate switch. A missing or misspelt value keeps the bot to its testers.
    everyone: env.WHATSAPP_AUDIENCE?.trim().toLowerCase() === 'everyone',
    buddyUrl: (env.BUDDY_API_URL?.trim() || BUDDY).replace(/\/+$/, ''),
    siteUrl: (env.BUDDY_SITE_URL?.trim() || SITE).replace(/\/+$/, ''), // where SRU Buddy's pictures are
    buddyKey: env.BUDDY_SERVICE_API_KEY?.trim() || '',
    graph: `https://graph.facebook.com/${/^v\d{1,3}\.\d$/.test(env.WHATSAPP_GRAPH_API_VERSION?.trim()) ? env.WHATSAPP_GRAPH_API_VERSION.trim() : VERSION}`,
  };
  const issues = [];
  if (!config.verifyToken) issues.push('WHATSAPP_VERIFY_TOKEN is missing');
  if (!config.secret) issues.push('WHATSAPP_APP_SECRET is missing');
  if (!config.token || /\s/.test(config.token)) issues.push('WHATSAPP_ACCESS_TOKEN is missing or malformed');
  if (!/^\d{5,25}$/.test(config.phoneId)) issues.push('WHATSAPP_PHONE_NUMBER_ID is missing or malformed');
  if ([...config.testers].some((number) => !/^[1-9]\d{7,14}$/.test(number))) {
    issues.push('WHATSAPP_TEST_RECIPIENT must hold full numbers with the country code, separated by commas');
  }
  if (!config.everyone && !config.testers.size) {
    issues.push('WHATSAPP_TEST_RECIPIENT is empty and WHATSAPP_AUDIENCE is not "everyone", so nobody would get a reply');
  }
  return {config, issues};
}

export const mayChat = (config, waId) => config.everyone || config.testers.has(waId);

/** One line per event. Never pass message text, names, phone numbers, IDs or tokens here. */
export function log(event, fields = {}) {
  const extra = Object.entries(fields).map(([key, value]) => ` ${key}=${value}`).join('');
  console.info(`[whatsapp] ${event}${extra}`);
}
