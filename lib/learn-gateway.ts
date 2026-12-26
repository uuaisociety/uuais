/**
 * Server-side client for the UUAIS Learning System gateway (learn.uuais.com).
 * Every call carries LEARN_GATEWAY_TOKEN; admin calls also forward the admin's own
 * Firebase ID token, which the gateway re-verifies. See docs/learn-api.md.
 */
const TIMEOUT_MS = 15_000;

function config() {
  const url = process.env.LEARN_GATEWAY_URL?.replace(/\/+$/, '');
  const token = process.env.LEARN_GATEWAY_TOKEN;
  return url && token ? { url, token } : null;
}

export const learnGatewayConfigured = (): boolean => config() !== null;

/** Deletes everything the Learning System holds for `uid` (keys, encrypted
 *  database, OpenRouter key). 202 means the gateway accepted it and finishes the
 *  remaining steps itself. Throws when configured but unreachable, so account
 *  erasure stops instead of leaving learning data behind. */
export async function eraseLearningData(
  uid: string,
): Promise<'erased' | 'accepted' | 'not-configured'> {
  const cfg = config();
  if (!cfg) return 'not-configured';
  const res = await fetch(`${cfg.url}/hooks/www/erase`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${cfg.token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ uid }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 200) return 'erased';
  if (res.status === 202) return 'accepted';
  throw new Error(`Learning System erasure failed (${res.status})`);
}

export async function learnAdminFetch(
  path: string,
  init: { method: string; idToken: string; body?: string },
): Promise<Response> {
  const cfg = config();
  if (!cfg)
    return Response.json(
      { error: 'Learning System not configured' },
      { status: 503 },
    );
  return fetch(`${cfg.url}/admin/api/${path}`, {
    method: init.method,
    headers: {
      authorization: `Bearer ${cfg.token}`,
      'x-firebase-id-token': init.idToken,
      ...(init.body ? { 'content-type': 'application/json' } : {}),
    },
    body: init.body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}
