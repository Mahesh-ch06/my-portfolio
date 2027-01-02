import {Refused} from './check.js';
import {change, setStage} from './people.js';

const PAGE = 200;

/**
 * SRU Buddy's CRM, which stays the central record of every student. It is read and changed only with the signed-in
 * Super Admin's own access, through the same addresses the CRM itself uses.
 */
export function createCrm({config, db, fetch = globalThis.fetch}) {
  async function call(token, path, {method = 'GET', body} = {}) {
    let response;
    try {
      response = await fetch(`${config.buddyUrl}/api/v1/admin/${path}`, {
        method, headers: {'x-admin-key': token, ...(body && {'content-type': 'application/json'})}, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new Refused(503, 'The CRM did not answer. Please try again.');
    }
    if (response.status === 404) return null;
    if (!response.ok) {
      const told = (await response.json().catch(() => null))?.detail;
      throw new Refused(response.status >= 500 ? 503 : response.status, typeof told === 'string' ? told : 'The CRM did not accept this.');
    }
    return response.json();
  }

  const FILTERS = ['program', 'status', 'home_state', 'website', 'preferred_language', 'request_type', 'date_from', 'date_to', 'campaign', 'search'];
  const crm = {
    /** One page of leads that agreed to be contacted. */
    async leads(token, filters = {}, page = 1, size = PAGE) {
      const query = new URLSearchParams({page, page_size: size, consent: 'permitted'});
      for (const name of FILTERS) if (filters[name]) query.set(name, String(filters[name]));
      return call(token, `leads?${query}`);
    },

    /** The student's lead, found by the mobile number. */
    async byPhone(token, waId) {
      const phone = waId.replace(/^91(?=\d{10}$)/, '');
      const query = new URLSearchParams({page: 1, page_size: 5, search: phone});
      const found = await call(token, `leads?${query}`);
      return (found?.items || []).find((lead) => String(lead.phone).replace(/\D/g, '').endsWith(phone)) || null;
    },

    history: (token, leadId) => call(token, `crm/students/${leadId}`),

    /**
     * Ties a chat to the student's lead. The CRM's facts fill the gaps here, and the stage is the CRM's: it is the
     * central record. Gives the lead back, or null when the student is not in the CRM.
     */
    async link(token, contact) {
      const lead = await crm.byPhone(token, contact.wa_id);
      await db.tx(async (t) => {
        await t.q('UPDATE contacts SET lead_synced_at = now(), lead_id = $2 WHERE id = $1', [contact.id, lead?.id ?? null]);
        if (!lead) return;
        await change(t, contact.id, {
          ...(!contact.name && lead.name && !/^(?:student|unknown|not given)/i.test(lead.name) && {name: lead.name}),
          ...(!contact.programme && lead.program_interest && !lead.program_asked && {programme: lead.program_interest}),
          ...(!contact.state && lead.home_state && {state: lead.home_state}),
        });
        await setStage(t, contact.id, lead.status, 'CRM');
      });
      return lead;
    },

    /** Moves the stage in the CRM first. Only when the CRM has taken it does it change here. */
    async stage(token, contact, stage, actor) {
      if (contact.lead_id) await call(token, `leads/${contact.lead_id}/status`, {method: 'PATCH', body: {status: stage}});
      await db.tx((t) => setStage(t, contact.id, stage, actor));
      return Boolean(contact.lead_id);
    },
  };
  return crm;
}
