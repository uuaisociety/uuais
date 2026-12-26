import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { checkWindow } from '@/lib/rate-limit-in-memory';
import { hasBearerToken } from '@/lib/bearer-auth';
import { clientIp } from '@/lib/client-ip';
import { learnAccess } from '@/lib/learn-access';

export const runtime = 'nodejs';

/**
 * POST /api/learn/eligibility  { uid }  ->  { eligible, displayName? } | { eligible: false, reason? }
 *
 * Called server-to-server by the UUAIS Learning System gateway (learn.uuais.com)
 * after it has verified the member's Firebase ID token itself. The rule is in
 * lib/learn-access.ts. Only booleans, the reason and a name leave this route, so a
 * leaked token reveals no profiles. Bearer token from LEARN_GATEWAY_TOKEN;
 * fail-closed when unset.
 * See docs/learn-api.md.
 */

const BURST_LIMIT = 120;
const BURST_WINDOW_MS = 60_000;
const AUTH_FAIL_LIMIT = 10;
const AUTH_FAIL_WINDOW_MS = 15 * 60_000;
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers) || 'unknown';
  if (
    !checkWindow(`learn-eligibility:burst:${ip}`, BURST_LIMIT, BURST_WINDOW_MS)
      .allowed
  ) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }
  if (!hasBearerToken(request, process.env.LEARN_GATEWAY_TOKEN)) {
    if (
      !checkWindow(
        `learn-eligibility:authfail:${ip}`,
        AUTH_FAIL_LIMIT,
        AUTH_FAIL_WINDOW_MS,
      ).allowed
    ) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: { 'WWW-Authenticate': 'Bearer realm="api"' } },
    );
  }

  let uid: unknown;
  try {
    ({ uid } = (await request.json()) as { uid?: unknown });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (typeof uid !== 'string' || !UID.test(uid)) {
    return NextResponse.json({ error: 'Invalid uid' }, { status: 400 });
  }

  try {
    return NextResponse.json(await learnAccess(uid), { headers: NO_STORE });
  } catch (error) {
    console.error('[learn-eligibility] lookup failed', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
