import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  requireAdminWithIdToken,
  authFailureResponse,
} from '@/lib/server-auth';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { learnAdminFetch } from '@/lib/learn-gateway';

export const runtime = 'nodejs';

const NO_STORE = { 'cache-control': 'no-store' };
/** The most accounts Firebase looks up in one call. */
const BATCH = 100;

type Person = { name: string | null; email: string | null };

/** Names and emails by account ID. The gateway holds neither. */
async function people(uids: string[]): Promise<Map<string, Person>> {
  const found = new Map<string, Person>();
  for (let i = 0; i < uids.length; i += BATCH) {
    const batch = uids.slice(i, i + BATCH);
    const [accounts, profiles] = await Promise.all([
      adminAuth.getUsers(batch.map((uid) => ({ uid }))),
      adminDb.getAll(
        ...batch.map((uid) => adminDb.collection('users').doc(uid)),
        { fieldMask: ['displayName', 'name'] },
      ),
    ]);
    const names = new Map(
      profiles.map((p) => [
        p.id,
        [p.get('displayName'), p.get('name')].find(
          (n): n is string => typeof n === 'string' && n !== '',
        ),
      ]),
    );
    for (const { uid, email, displayName } of accounts.users)
      found.set(uid, {
        name: names.get(uid) ?? displayName ?? null,
        email: email ?? null,
      });
  }
  return found;
}

/** GET /api/admin/learning/students: usage per student with names, for superadmins only. */
export async function GET(req: NextRequest) {
  const auth = await requireAdminWithIdToken(req);
  if (!auth.ok) return authFailureResponse(auth.reason);
  if (!auth.session.isSuperAdmin)
    return NextResponse.json(
      { error: 'Forbidden: Super admin access required' },
      { status: 403 },
    );
  try {
    const res = await learnAdminFetch('students', {
      method: 'GET',
      idToken: auth.idToken,
    });
    const body = (await res.json()) as { students: { uid: string }[] };
    if (!res.ok)
      return NextResponse.json(body, { status: res.status, headers: NO_STORE });
    const known = await people(body.students.map((s) => s.uid));
    return NextResponse.json(
      {
        ...body,
        students: body.students.map((s) => ({
          ...s,
          name: known.get(s.uid)?.name ?? null,
          email: known.get(s.uid)?.email ?? null,
        })),
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error('[admin-learning] could not list students', error);
    return NextResponse.json(
      { error: 'Learning System unreachable' },
      { status: 502 },
    );
  }
}
