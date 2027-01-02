import {log} from './config.js';
import {why} from './graph.js';

// Refusals that pass: too many messages at once (130429, 131056), and "no permission" (10, 131005), which Meta has given
// and taken back within minutes for the same token. Meta did not take the message, so sending it again can't double it.
export const PASSING = new Set([10, 130429, 131005, 131056]);

export function createWhatsApp(config, {fetch = globalThis.fetch, wait = (ms) => new Promise((done) => setTimeout(done, ms))} = {}) {
  async function post(body) {
    const response = await fetch(`${config.graph}/${config.phoneId}/messages`, {
      method: 'POST',
      headers: {authorization: `Bearer ${config.token}`, 'content-type': 'application/json'},
      body: JSON.stringify({messaging_product: 'whatsapp', ...body}),
      signal: AbortSignal.timeout(20_000),
    });
    const result = await response.json().catch(() => null);
    const code = Number.isInteger(result?.error?.code) ? result.error.code : 'unknown';
    return {ok: response.ok, status: response.status, code, reason: why(result), busy: response.status === 429 || response.status >= 500 || PASSING.has(code)};
  }

  return {
    /** Blue ticks and "typing…". It shows for 25 seconds, or until the reply arrives. */
    async typing(messageId) {
      try {
        const sent = await post({status: 'read', message_id: messageId, typing_indicator: {type: 'text'}});
        if (!sent.ok) log('typing_failed', {code: sent.code, reason: sent.reason});
      } catch { /* only a courtesy */ }
    },

    /**
     * Sends one message: 'sent', 'refused', or 'busy' when Meta could not take it just now. A menu WhatsApp refuses is
     * sent again as plain text, so the answer is never lost. Meta gives `ref` back with each delivery report.
     */
    async send(to, message, ref) {
      const {plain, ...body} = message;
      const envelope = {recipient_type: 'individual', to, ...(ref && {biz_opaque_callback_data: ref})};
      try {
        let sent = await post({...envelope, ...body});
        if (sent.busy) {
          await wait(1500);
          sent = await post({...envelope, ...body});
        }
        if (!sent.ok && !sent.busy && plain) {
          log('menu_refused', {ref, code: sent.code, reason: sent.reason});
          sent = await post({...envelope, type: 'text', text: {body: plain, preview_url: false}});
        }
        if (!sent.ok) log('send_failed', {ref, status: sent.status, code: sent.code, reason: sent.reason});
        return sent.ok ? 'sent' : sent.busy ? 'busy' : 'refused';
      } catch (error) {
        log('send_failed', {ref, reason: error.name}); // it may have arrived, so it isn't repeated
        return 'refused';
      }
    },
  };
}
