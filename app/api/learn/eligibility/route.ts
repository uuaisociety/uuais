import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { checkWindow } from '@/lib/rate-limit-in-memory';
import { clientIp } from '@/lib/client-ip';

export const runtime = 'nodejs';

/**
 * POST /api/learn/eligibility  { uid }  ->  { eligible, displayName? } | { eligible: false, reason? }
 *
 * Called server-to-server by the UUAIS Learning System gateway (learn.uuais.com)
 * after it has verified the member's Firebase ID token itself. Eligible means a
 * finished membership: isMember and privacy accepted. During the closed pilot the
 * account also needs the learnBeta custom claim (tools/setLearnBetaClaim.ts), read
 * from Auth on every check so granting or revoking it applies at once; otherwise the
 * answer is { eligible: false, reason: 'pilot' }. LEARN_OPEN_TO_MEMBERS=1 ends the
 * pilot. Only booleans, the reason and a name leave this route, so a leaked token
 * reveals no profiles. Bearer token from LEARN_GATEWAY_TOKEN; fail-closed when unset.
 * See docs/learn-api.md.
 */

const BURST_LIMIT = 120;
const BURST_WINDOW_MS = 60_000;
const AUTH_FAIL_LIMIT = 10;
const AUTH_FAIL_WINDOW_MS = 15 * 60_000;
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const NO_STORE = { 'Cache-Control': 'no-store' };

function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

function isAuthorized(request: NextRequest): boolean {
  const expected = process.env.LEARN_GATEWAY_TOKEN;
  if (!expected) return false;
  const auth = request.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice('Bearer '.length) : '';
  return token !== '' && safeEqual(token, expected);
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers) || 'unknown';
  if (
    !checkWindow(`learn-eligibility:burst:${ip}`, BURST_LIMIT, BURST_WINDOW_MS)
      .allowed
  ) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }
  if (!isAuthorized(request)) {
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
    const snap = await adminDb.collection('users').doc(uid).get();
    if (!snap.exists)
      return NextResponse.json({ eligible: false }, { headers: NO_STORE });
    const user = snap.data() as {
      isMember?: unknown;
      privacyAcceptedAt?: unknown;
      displayName?: unknown;
      name?: unknown;
    };
    const eligible =
      user.isMember === true &&
      typeof user.privacyAcceptedAt === 'string' &&
      user.privacyAcceptedAt !== '';
    const name =
      typeof user.displayName === 'string'
        ? user.displayName
        : typeof user.name === 'string'
          ? user.name
          : undefined;
    if (eligible && process.env.LEARN_OPEN_TO_MEMBERS !== '1') {
      const { customClaims } = await adminAuth.getUser(uid);
      if (customClaims?.learnBeta !== true) {
        return NextResponse.json(
          { eligible: false, reason: 'pilot' },
          { headers: NO_STORE },
        );
      }
    }
    return NextResponse.json(
      eligible
        ? { eligible, ...(name ? { displayName: name.slice(0, 80) } : {}) }
        : { eligible },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error('[learn-eligibility] lookup failed', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
