import {log} from './config.js';

const ATTEMPT_MS = 100_000; // the server can need most of a minute to wake up
const ATTRIBUTION = {placement: 'whatsapp', utm_source: 'whatsapp', utm_medium: 'chat'};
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

export function createBuddy(config, {fetch = globalThis.fetch, wait = (ms) => new Promise((done) => setTimeout(done, ms))} = {}) {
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

    /** Saves the student's name, as the website's form does. Gives it back as saved, or null when it isn't a name. */
    async saveName(session, name) {
      try {
        const response = await fetch(`${config.buddyUrl}/api/v1/agent/profile`, {
          method: 'PUT',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({session_id: session, name}),
          signal: AbortSignal.timeout(ATTEMPT_MS),
        });
        return response.ok ? (await response.json()).profile?.name || null : null;
      } catch {
        return null;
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
