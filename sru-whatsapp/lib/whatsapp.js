import {GRAPH, log} from './config.js';

export function createWhatsApp(config, {fetch = globalThis.fetch, wait = (ms) => new Promise((done) => setTimeout(done, ms))} = {}) {
  async function post(body) {
    const response = await fetch(`${GRAPH}/${config.phoneId}/messages`, {
      method: 'POST',
      headers: {authorization: `Bearer ${config.token}`, 'content-type': 'application/json'},
      body: JSON.stringify({messaging_product: 'whatsapp', ...body}),
      signal: AbortSignal.timeout(20_000),
    });
    const result = await response.json().catch(() => null);
    // Graph's own text can repeat a phone number, so only the numeric code is ever kept.
    const code = Number.isInteger(result?.error?.code) ? result.error.code : 'unknown';
    return {ok: response.ok, status: response.status, code};
  }

  return {
    /** Blue ticks and "typing…". It shows for 25 seconds, or until the reply arrives. */
    async typing(messageId) {
      try {
        const sent = await post({status: 'read', message_id: messageId, typing_indicator: {type: 'text'}});
        if (!sent.ok) log('typing_failed', {code: sent.code});
      } catch { /* only a courtesy */ }
    },

    /** Sends one message. A menu WhatsApp refuses is sent again as plain text, so the answer is never lost. */
    async send(to, message) {
      const {plain, ...body} = message;
      const envelope = {recipient_type: 'individual', to};
      try {
        let sent = await post({...envelope, ...body});
        if (!sent.ok && (sent.status === 429 || sent.status >= 500)) {
          await wait(1500);
          sent = await post({...envelope, ...body});
        }
        if (!sent.ok && plain) {
          log('menu_refused', {code: sent.code});
          sent = await post({...envelope, type: 'text', text: {body: plain, preview_url: false}});
        }
        if (!sent.ok) log('send_failed', {status: sent.status, code: sent.code});
        return sent.ok;
      } catch (error) {
        log('send_failed', {reason: error.name}); // it may have arrived, so it isn't repeated
        return false;
      }
    },
  };
}
