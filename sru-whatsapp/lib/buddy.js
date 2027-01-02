import {log} from './config.js';

const ATTEMPT_MS = 100_000; // the server can need most of a minute to wake up
const ATTRIBUTION = {placement: 'whatsapp', utm_source: 'whatsapp', utm_medium: 'chat'};
const DESK = '8331004040'; // SR University's own published number for campus visits
export const MAX_MESSAGE = 1000;

/** SRU Buddy's events are "data: {json}" lines. Comment lines only keep the connection open. */
async function* events(body) {
  const decoder = new TextDecoder();
  let pending = '';
  for await (const chunk of body) {
    pending += decoder.decode(chunk, {stream: true});
    const lines = pending.split('\n');
    pending = lines.pop();
    for (const line of lines) if (line.startsWith('data:')) yield JSON.parse(line.slice(5));
  }
  if (pending.startsWith('data:')) yield JSON.parse(pending.slice(5));
}

export function createBuddy(config, {fetch: call = globalThis.fetch, wait = (ms) => new Promise((done) => setTimeout(done, ms))} = {}) {
  // With a service key, SRU Buddy can tell this service from a stranger's script. It is sent nowhere else.
  const fetch = (url, options) => call(url, config.buddyKey ? {...options, headers: {...options.headers, 'x-buddy-service-key': config.buddyKey}} : options);

  async function attempt(request) {
    const response = await fetch(`${config.buddyUrl}/api/v1/agent/stream`, {
      method: 'POST',
      headers: {'content-type': 'application/json', accept: 'text/event-stream'},
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(ATTEMPT_MS),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw Object.assign(new Error('refused'), {status: response.status, final: response.status < 500 && response.status !== 429});
    }
    let conversation = null;
    for await (const event of events(response.body)) {
      conversation = event.conversation_id || conversation;
      if (event.type === 'done') return {done: event, conversation};
      if (event.type === 'error') return {notice: event.detail, conversation}; // wording meant for the student
    }
    throw new Error('ended early');
  }

  async function profile(body) {
    try {
      const response = await fetch(`${config.buddyUrl}/api/v1/agent/profile`, {
        method: 'PUT', headers: {'content-type': 'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(ATTEMPT_MS),
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  return {
    /** One message to SRU Buddy. Gives {done}, {notice} (its own words for a limit or a fault) or {} when unreachable. */
    async ask({session, conversation, message, source, key, extra}) {
      const request = {
        session_id: session, conversation_id: conversation || null, message: message.slice(0, MAX_MESSAGE), source,
        channel: 'whatsapp', turn_key: key, attribution: ATTRIBUTION, ...extra,
      };
      for (const pause of [1500, 5000, null]) {
        try {
          return await attempt(request);
        } catch (error) {
          log('buddy_failed', {reason: error.status || error.name});
          if (error.final || pause === null || error.name === 'TimeoutError') return {};
          await wait(pause);
        }
      }
    },

    /** What SRU Buddy knows of this student: whether they have chatted before, and the conversation if it is recent. */
    async recover(session) {
      try {
        const response = await fetch(`${config.buddyUrl}/api/v1/agent/recovery-context`, {
          headers: {'x-session-id': session}, signal: AbortSignal.timeout(ATTEMPT_MS),
        });
        if (!response.ok) return {};
        const found = await response.json();
        const recent = Date.now() - Date.parse(found.last_active_at) < 86_400_000;
        return {returning: Boolean(found.has_resumable_conversation), conversation: recent ? found.conversation_id : null};
      } catch {
        return {};
      }
    },

    /** The name and number SRU Buddy has for this student, so that a returning student is never asked again. */
    async known(session) {
      try {
        const response = await fetch(`${config.buddyUrl}/api/v1/agent/profile`, {headers: {'x-session-id': session}, signal: AbortSignal.timeout(ATTEMPT_MS)});
        return response.ok ? (await response.json()).profile || {} : {};
      } catch {
        return {};
      }
    },

    /** Saves the student's name, as the website's form does. Gives it back as saved, or null when it isn't a name. */
    saveName: (session, name) => profile({session_id: session, name}).then((saved) => saved?.profile?.name || null),

    /** The WhatsApp number goes onto the student's own profile, so they never have to type it. It asks for nothing. */
    savePhone: (session, phone) => profile({session_id: session, phone}).then((saved) => Boolean(saved?.profile?.phone)),

    /** The student agreed to hear from admissions. SRU Buddy makes them a lead in the CRM, with that consent. */
    async share(session, {name, phone, conversation}) {
      const saved = await profile({session_id: session, ...(name && {name}), phone, lead: {
        reason: 'whatsapp', consent: true, conversation_id: conversation || null, attribution: ATTRIBUTION,
      }});
      return Boolean(saved?.lead_saved);
    },

    /** Forgets the student behind this session, when a number has changed hands. */
    async forget(session) {
      try {
        const response = await fetch(`${config.buddyUrl}/api/v1/agent/profile`, {method: 'DELETE', headers: {'x-session-id': session}, signal: AbortSignal.timeout(20_000)});
        return response.ok;
      } catch {
        return false;
      }
    },

    /**
     * SRU Buddy's own calculator. With `percent` it gives the scholarship and the semester fees. It also finds the
     * programme in free text such as "join cse", which is how the bridge knows a course without a list of its own.
     * Gives {status: 'ok', ...}, {status: 'unknown_program'}, or null when it could not say.
     */
    async estimate(session, {program, percent, board}) {
      try {
        const response = await fetch(`${config.buddyUrl}/api/v1/agent/calculate`, {
          method: 'POST',
          headers: {'content-type': 'application/json', 'x-session-id': session},
          body: JSON.stringify({program: program.slice(0, 200), ...(percent !== undefined && {percent}), ...(board && {board})}),
          signal: AbortSignal.timeout(20_000),
        });
        if (response.status === 403) return {status: 'details_needed'};
        return response.ok ? await response.json() : null;
      } catch {
        return null;
      }
    },

    /** A session of the bridge itself, for finding a programme before the student has given a name. Never for a price. */
    introduce: (session) => profile({session_id: session, name: 'Website Visitor', phone: DESK}).then(Boolean),

    /** Every programme with its level and the published minimum percentage. */
    async programmes() {
      try {
        const response = await fetch(`${config.buddyUrl}/api/v1/agent/programs`, {signal: AbortSignal.timeout(20_000)});
        return response.ok ? (await response.json()).programs || [] : [];
      } catch {
        return [];
      }
    },

    /** Asks SRU Buddy to answer Indian languages in this script. It would use English letters otherwise. */
    async writeIn(session, script) {
      try {
        const response = await fetch(`${config.buddyUrl}/api/v1/agent/language-preferences`, {
          method: 'PUT',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({session_id: session, preferred_script: script}),
          signal: AbortSignal.timeout(20_000),
        });
        return response.ok;
      } catch {
        return false;
      }
    },

    /** How a request to talk to a counsellor is going: waiting, accepted or busy. */
    async call(session, request) {
      try {
        const response = await fetch(`${config.buddyUrl}/api/v1/agent/connect/${encodeURIComponent(request)}`, {
          headers: {'x-session-id': session}, signal: AbortSignal.timeout(20_000),
        });
        return response.ok ? await response.json() : null;
      } catch {
        return null;
      }
    },

    async decline({session, conversation, offer}) {
      try {
        const response = await fetch(`${config.buddyUrl}/api/v1/agent/callback-offer/decline`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({session_id: session, conversation_id: conversation, offer_id: offer}),
          signal: AbortSignal.timeout(20_000),
        });
        return response.ok;
      } catch {
        return false;
      }
    },
  };
}
