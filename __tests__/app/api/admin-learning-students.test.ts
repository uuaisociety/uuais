// GET /api/admin/learning/students: the gateway's figures joined with names, for superadmins.
const mockAuth = jest.fn();
const mockFetch = jest.fn();
const mockGetUsers = jest.fn();
const mockGetAll = jest.fn();

jest.mock('@/lib/server-auth', () => ({
  requireAdminWithIdToken: (...a: unknown[]) => mockAuth(...a),
  authFailureResponse: (reason: string) =>
    Response.json({ error: reason }, { status: 403 }),
}));
jest.mock('@/lib/learn-gateway', () => ({
  learnAdminFetch: (...a: unknown[]) => mockFetch(...a),
}));
jest.mock('@/lib/firebase-admin', () => ({
  adminAuth: { getUsers: (...a: unknown[]) => mockGetUsers(...a) },
  adminDb: {
    collection: () => ({ doc: (id: string) => ({ id }) }),
    getAll: (...a: unknown[]) => mockGetAll(...a),
  },
}));

import { NextRequest } from 'next/server';
import { GET } from '@/app/api/admin/learning/students/route';

const get = () =>
  GET(new NextRequest('http://localhost/api/admin/learning/students'));
const signedIn = (isSuperAdmin: boolean) =>
  mockAuth.mockResolvedValue({
    ok: true,
    idToken: 'id-token',
    session: { uid: 'a1', isAdmin: true, isSuperAdmin },
  });
const profile = (id: string, data: Record<string, unknown>) => ({
  id,
  get: (key: string) => data[key],
});

describe('GET /api/admin/learning/students', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAll.mockResolvedValue([]);
    mockGetUsers.mockResolvedValue({ users: [] });
  });

  it('refuses everyone but superadmins before contacting the gateway', async () => {
    mockAuth.mockResolvedValue({ ok: false, reason: 'not-admin' });
    expect((await get()).status).toBe(403);
    signedIn(false);
    expect((await get()).status).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('adds names and emails, and keeps accounts it cannot find', async () => {
    signedIn(true);
    mockFetch.mockResolvedValue(
      Response.json({
        days: 30,
        students: [
          { uid: 'u1', weekUsd: 0.2 },
          { uid: 'u2', weekUsd: 0.1 },
          { uid: 'gone', weekUsd: 0 },
        ],
      }),
    );
    mockGetAll.mockResolvedValue([
      profile('u1', { displayName: 'Ada L' }),
      profile('u2', {}),
      profile('gone', {}),
    ]);
    mockGetUsers.mockResolvedValue({
      users: [
        { uid: 'u1', email: 'ada@example.org', displayName: 'ada' },
        { uid: 'u2', email: 'bo@example.org', displayName: 'Bo' },
      ],
    });
    const res = await get();
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({
      days: 30,
      students: [
        { uid: 'u1', weekUsd: 0.2, name: 'Ada L', email: 'ada@example.org' },
        { uid: 'u2', weekUsd: 0.1, name: 'Bo', email: 'bo@example.org' },
        { uid: 'gone', weekUsd: 0, name: null, email: null },
      ],
    });
  });

  it('looks accounts up a hundred at a time', async () => {
    signedIn(true);
    const students = Array.from({ length: 101 }, (_, i) => ({ uid: `u${i}` }));
    mockFetch.mockResolvedValue(Response.json({ students }));
    await get();
    expect(mockGetUsers.mock.calls.map(([ids]) => ids.length)).toEqual([
      100, 1,
    ]);
  });

  it('passes on a gateway refusal and reports failures as 502', async () => {
    signedIn(true);
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockFetch.mockResolvedValue(
      Response.json({ error: 'forbidden' }, { status: 403 }),
    );
    expect((await get()).status).toBe(403);
    expect(mockGetUsers).not.toHaveBeenCalled();
    mockFetch.mockRejectedValue(new Error('ECONNREFUSED'));
    expect((await get()).status).toBe(502);
    error.mockRestore();
  });
});
