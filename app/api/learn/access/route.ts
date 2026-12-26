import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { authFailureResponse, requireAuth } from '@/lib/server-auth';
import { learnAccess } from '@/lib/learn-access';

export const runtime = 'nodejs';

/**
 * GET /api/learn/access  ->  { access }
 *
 * Whether the signed-in member may use the Learning System, so the header can link
 * to it. Only decides what the menu shows: the gateway checks access itself.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return authFailureResponse(auth.reason);
  try {
    const { eligible } = await learnAccess(auth.session.uid);
    return NextResponse.json(
      { access: eligible },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('[learn-access] lookup failed', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
