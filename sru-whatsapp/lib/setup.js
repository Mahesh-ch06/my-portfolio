import {PROFILE, STARTERS, profileOf, same} from './profile.js';
import {definitions} from './templates.js';

/**
 * Brings the number's profile and starters up to date, and reports the templates. Only `submit` sends templates to
 * Meta for review. Says what it replaced, so that it can be put back. Returns the number of things that failed.
 */
export async function setup({graph, phoneId, submit = false, say = console.log, warn = console.warn}) {
  let failed = 0;
  const check = (result, what) => {
    if (!result.ok) {
      failed += 1;
      warn(`Warning: ${what} (code ${result.code}).`);
    }
    return result.ok;
  };

  const profile = await graph(`${phoneId}/whatsapp_business_profile?fields=about,description,vertical,websites`);
  if (check(profile, 'the business profile could not be read')) {
    const current = profileOf(profile.body?.data?.[0]);
    if (same(current, PROFILE)) say('Business profile: up to date.');
    else if (check(await graph(`${phoneId}/whatsapp_business_profile`, {messaging_product: 'whatsapp', ...PROFILE}), 'the business profile could not be changed')) {
      say(`Business profile: updated. It was ${JSON.stringify(current)}.`);
    }
  }

  const number = await graph(`${phoneId}?fields=verified_name,name_status,conversational_automation`);
  if (check(number, 'the display name and starters could not be read')) {
    say(`Display name: "${String(number.body?.verified_name || '').replace(/[^\p{L}\p{M}\p{N} .&'-]/gu, '')}", ${/^[A-Z_]+$/.test(number.body?.name_status) ? number.body.name_status : 'no status'}.`);
    const now = number.body?.conversational_automation?.prompts || [];
    if (same(now, STARTERS)) say('Starters: up to date.');
    else if (check(await graph(`${phoneId}/conversational_automation`, {prompts: STARTERS}), 'the starters could not be changed')) {
      say(`Starters: updated. They were ${JSON.stringify(now)}.`);
    }
  }

  const health = await graph(`${phoneId}?fields=health_status`);
  const account = (health.body?.health_status?.entities || []).find((entity) => entity.entity_type === 'WABA')?.id;
  const known = account && await graph(`${account}/message_templates?fields=name,language,status&limit=200`);
  if (known && check(known, 'the templates could not be read')) {
    const status = new Map((known.body?.data || []).map((one) => [`${one.name}/${one.language}`, String(one.status).replace(/[^A-Z_]/g, '')]));
    const counts = {};
    for (const template of definitions()) {
      const name = `${template.name}/${template.language}`;
      if (!status.has(name) && submit) {
        const sent = await graph(`${account}/message_templates`, template);
        if (check(sent, `template ${name} was not accepted for review`)) status.set(name, String(sent.body?.status || 'PENDING').replace(/[^A-Z_]/g, ''));
      }
      const state = status.get(name) || 'not submitted';
      counts[state] = (counts[state] || 0) + 1;
      if (status.has(name)) say(`Template ${name}: ${state}.`);
    }
    say(`Templates: ${Object.entries(counts).map(([state, count]) => `${count} ${state}`).join(', ')}.`);
  }
  return failed;
}
