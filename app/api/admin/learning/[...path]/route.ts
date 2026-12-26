import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  requireAdminWithIdToken,
  authFailureResponse,
} from '@/lib/server-auth';
import { learnAdminFetch } from '@/lib/learn-gateway';

export const runtime = 'nodejs';

/**
 * /api/admin/learning/* -> Learning System gateway /admin/api/*.
 * Admins read; only superadmins change policy, the kill switch, terms, quotas or a
 * student's tutor and allowance. The student list has its own route, which adds names.
 * The gateway re-verifies the forwarded ID token and claims, so this route alone
 * cannot grant access.
 */
const ROUTES: { pattern: RegExp; methods: string[] }[] = [
  { pattern: /^policy$/, methods: ['GET', 'PUT'] },
  { pattern: /^kill-switch$/, methods: ['POST'] },
  { pattern: /^terms$/, methods: ['POST'] },
  {
    pattern: /^students\/[A-Za-z0-9_-]{1,128}\/quota$/,
    methods: ['GET', 'PUT', 'DELETE'],
  },
  {
    pattern: /^students\/[A-Za-z0-9_-]{1,128}\/reset-usage$/,
    methods: ['POST'],
  },
  { pattern: /^students\/[A-Za-z0-9_-]{1,128}\/tutor$/, methods: ['PUT'] },
  { pattern: /^stats$/, methods: ['GET'] },
  { pattern: /^experiment$/, methods: ['GET'] },
  { pattern: /^feedback$/, methods: ['GET'] },
  { pattern: /^lesson-feedback$/, methods: ['GET'] },
  { pattern: /^audit$/, methods: ['GET'] },
  { pattern: /^health$/, methods: ['GET'] },
];
const WRITES = new Set(['PUT', 'POST', 'DELETE']);
const QUERY_KEYS = new Set([
  'granularity',
  'from',
  'to',
  'limit',
  'before',
  'value',
  'model',
]);
const MAX_BODY = 64 * 1024;

async function handle(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const auth = await requireAdminWithIdToken(req);
  if (!auth.ok) return authFailureResponse(auth.reason);
  const path = (await ctx.params).path.join('/');
  const route = ROUTES.find((r) => r.pattern.test(path));
  if (!route) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!route.methods.includes(req.method))
    return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
  if (WRITES.has(req.method) && !auth.session.isSuperAdmin)
    return NextResponse.json(
      { error: 'Forbidden: Super admin access required' },
      { status: 403 },
    );

  const query = new URLSearchParams();
  for (const [k, v] of req.nextUrl.searchParams)
    if (QUERY_KEYS.has(k)) query.set(k, v);
  let body: string | undefined;
  if (WRITES.has(req.method)) {
    body = await req.text();
    if (body.length > MAX_BODY)
      return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  }
  try {
    const res = await learnAdminFetch(
      `${path}${query.size ? `?${query}` : ''}`,
      { method: req.method, idToken: auth.idToken, body: body || undefined },
    );
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[admin-learning] gateway request failed', error);
    return NextResponse.json(
      { error: 'Learning System unreachable' },
      { status: 502 },
    );
  }
}

export { handle as GET, handle as PUT, handle as POST, handle as DELETE };
