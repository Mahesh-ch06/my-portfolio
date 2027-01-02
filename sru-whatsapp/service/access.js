import {createHash} from 'node:crypto';
import {Refused} from './check.js';

const ROLE = 'Super Admin';
const GOOD = 30_000; // how long a checked sign-in counts. A removed Super Admin is out within this time.
const BAD = 10_000;
const TRIES = 20; // refused sign-ins a minute from one address

/**
 * Who may manage WhatsApp: the existing Super Admin role of SRU Buddy's CRM and nobody else. Every request carries the
 * CRM's own sign-in, and SRU Buddy itself says whose it is. This service has no passwords and no list of staff.
 */
export function createAccess({config, fetch = globalThis.fetch, now = Date.now}) {
  const seen = new Map();
  const refusals = new Map();

  async function ask(token) {
    let response;
    try {
      response = await fetch(`${config.buddyUrl}/api/v1/admin/crm/permissions`, {headers: {'x-admin-key': token}, signal: AbortSignal.timeout(20_000)});
    } catch {
      throw new Refused(503, 'Your sign-in could not be checked just now. Please try again.');
    }
    if (response.status >= 500 || response.status === 429) throw new Refused(503, 'Your sign-in could not be checked just now. Please try again.');
    if (!response.ok) return {status: response.status === 403 ? 403 : 401};
    const person = await response.json().catch(() => null);
    return person?.role === ROLE ? {status: 200, actor: String(person.actor || ROLE).slice(0, 120)} : {status: 403};
  }

  return async function check(token, address = '') {
    const minute = Math.floor(now() / 60_000);
    const tried = refusals.get(address);
    if (tried?.minute === minute && tried.count >= TRIES) throw new Refused(429, 'Too many attempts. Please wait a minute.');
    if (!token || token.length > 400) throw new Refused(401, 'Please sign in to the CRM again.');
    const key = createHash('sha256').update(token).digest('base64url');
    let known = seen.get(key);
    if (!known || known.until < now()) {
      const answer = await ask(token);
      known = {...answer, until: now() + (answer.status === 200 ? GOOD : BAD)};
      seen.set(key, known);
      if (seen.size > 500) for (const [old, one] of seen) if (one.until < now() || seen.size > 500) seen.delete(old);
    }
    if (known.status === 200) return {actor: known.actor, token};
    refusals.set(address, {minute, count: tried?.minute === minute ? tried.count + 1 : 1});
    if (refusals.size > 1000) refusals.clear();
    throw known.status === 403 ? new Refused(403, 'WhatsApp Business is only for Super Admins.') : new Refused(401, 'Please sign in to the CRM again.');
  };
}

/** Writes down what staff did. Message texts and students' details stay out of it. */
export const createAudit = (db) => (actor, action, target = null, detail = {}, outcome = 'ok') => db.q(
  'INSERT INTO audit (actor, action, target, detail, outcome) VALUES ($1, $2, $3, $4, $5)', [actor, action, target === null ? null : String(target), detail, outcome]);
