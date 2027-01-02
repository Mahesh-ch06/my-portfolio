import {GRAPH} from './config.js';

/** Meta's own explanation of a refusal, as one word for the log. Phone numbers and IDs in it are blanked out. */
export const why = (body) => String(body?.error?.error_data?.details || body?.error?.message || 'unknown')
  .replace(/\+?\d[\d\s()-]{4,}/g, '…').replace(/[^\p{L}\p{N}…#.,]+/gu, '_').slice(0, 160);

/** Plain calls to Meta for the deployment scripts: {ok, status, body, code}. */
export const createGraph = (config, fetch = globalThis.fetch) => async (path, body, token = config.token) => {
  const response = await fetch(`${GRAPH}/${path}`, {
    headers: {authorization: `Bearer ${token}`, ...(body && {'content-type': 'application/json'})},
    ...(body && {method: 'POST', body: JSON.stringify(body)}),
    signal: AbortSignal.timeout(30_000),
  });
  const result = await response.json().catch(() => null);
  return {ok: response.ok, status: response.status, body: result, code: Number(result?.error?.code) || 'unknown'};
};
