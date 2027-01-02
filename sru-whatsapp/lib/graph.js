import {GRAPH} from './config.js';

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
