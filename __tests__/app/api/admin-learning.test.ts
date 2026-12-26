// /api/admin/learning/*: proxies the admin dashboard to the Learning System gateway.
const mockAuth = jest.fn();
const mockFetch = jest.fn();

jest.mock('@/lib/server-auth', () => ({
  requireAdminWithIdToken: (...a: unknown[]) => mockAuth(...a),
  authFailureResponse: (reason: string) =>
    Response.json(
      { error: reason },
      { status: reason === 'not-admin' ? 403 : 401 },
    ),
}));
jest.mock('@/lib/learn-gateway', () => ({
  learnAdminFetch: (...a: unknown[]) => mockFetch(...a),
}));

import { NextRequest } from 'next/server';

const req = (method: string, path: string, body?: unknown) =>
  new NextRequest(`http://localhost/api/admin/learning/${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const ctx = (path: string) => ({
  params: Promise.resolve({ path: path.split('?')[0]!.split('/') }),
});
const admin = (superAdmin: boolean) => ({
  ok: true,
  idToken: 'id-token',
  session: {
    uid: 'a1',
    isAdmin: true,
    isSuperAdmin: superAdmin,
    emailVerified: true,
  },
});

describe('/api/admin/learning/*', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue(Response.json({ ok: true }));
  });

  it('refuses non-admins before contacting the gateway', async () => {
    mockAuth.mockResolvedValue({ ok: false, reason: 'not-admin' });
    const { GET } = await import('@/app/api/admin/learning/[...path]/route');
    expect((await GET(req('GET', 'stats'), ctx('stats'))).status).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('lets admins read and forwards their ID token and only known query keys', async () => {
    mockAuth.mockResolvedValue(admin(false));
    const { GET } = await import('@/app/api/admin/learning/[...path]/route');
    const res = await GET(
      req('GET', 'stats?granularity=week&evil=1'),
      ctx('stats'),
    );
    expect(res.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledWith('stats?granularity=week', {
      method: 'GET',
      idToken: 'id-token',
      body: undefined,
    });
  });

  it('allows feedback reads with pagination and blocks writes', async () => {
    mockAuth.mockResolvedValue(admin(false));
    const { GET, POST } =
      await import('@/app/api/admin/learning/[...path]/route');
    expect(
      (await GET(req('GET', 'feedback?before=42&limit=5'), ctx('feedback')))
        .status,
    ).toBe(200);
    expect(mockFetch).toHaveBeenCalledWith('feedback?before=42&limit=5', {
      method: 'GET',
      idToken: 'id-token',
      body: undefined,
    });
    expect(
      (await POST(req('POST', 'feedback', {}), ctx('feedback'))).status,
    ).toBe(405);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('lets admins read lesson feedback by rating and model, and nothing else', async () => {
    mockAuth.mockResolvedValue(admin(false));
    const { GET, POST } =
      await import('@/app/api/admin/learning/[...path]/route');
    const path = 'lesson-feedback?limit=20&value=down&model=a%2Fb';
    expect(
      (await GET(req('GET', `${path}&uid=x`), ctx('lesson-feedback'))).status,
    ).toBe(200);
    expect(mockFetch.mock.calls[0][0]).toBe(path);
    expect(
      (await POST(req('POST', 'lesson-feedback', {}), ctx('lesson-feedback')))
        .status,
    ).toBe(405);
  });

  it('lets admins read the tutor experiment report for a date range only', async () => {
    mockAuth.mockResolvedValue(admin(false));
    const { GET, POST } =
      await import('@/app/api/admin/learning/[...path]/route');
    expect(
      (
        await GET(
          req('GET', 'experiment?from=2026-12-01&to=2026-12-23&uid=x'),
          ctx('experiment'),
        )
      ).status,
    ).toBe(200);
    expect(mockFetch).toHaveBeenCalledWith(
      'experiment?from=2026-12-01&to=2026-12-23',
      { method: 'GET', idToken: 'id-token', body: undefined },
    );
    expect(
      (await POST(req('POST', 'experiment', {}), ctx('experiment'))).status,
    ).toBe(405);
  });

  it('allows writes only for super admins', async () => {
    const { PUT, POST } =
      await import('@/app/api/admin/learning/[...path]/route');
    mockAuth.mockResolvedValue(admin(false));
    expect(
      (await PUT(req('PUT', 'policy', { killSwitch: true }), ctx('policy')))
        .status,
    ).toBe(403);
    expect(
      (
        await POST(
          req('POST', 'kill-switch', { enabled: true }),
          ctx('kill-switch'),
        )
      ).status,
    ).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
    mockAuth.mockResolvedValue(admin(true));
    expect(
      (
        await POST(
          req('POST', 'kill-switch', { enabled: true }),
          ctx('kill-switch'),
        )
      ).status,
    ).toBe(200);
    expect(mockFetch).toHaveBeenCalledWith('kill-switch', {
      method: 'POST',
      idToken: 'id-token',
      body: '{"enabled":true}',
    });
  });

  it('only proxies known gateway routes and methods', async () => {
    mockAuth.mockResolvedValue(admin(true));
    const { GET, DELETE } =
      await import('@/app/api/admin/learning/[...path]/route');
    expect((await GET(req('GET', 'users'), ctx('users'))).status).toBe(404);
    expect(
      (await GET(req('GET', '../internal/policy'), ctx('../internal/policy')))
        .status,
    ).toBe(404);
    expect((await DELETE(req('DELETE', 'policy'), ctx('policy'))).status).toBe(
      405,
    );
    expect(
      (await GET(req('GET', 'students/abc/quota'), ctx('students/abc/quota')))
        .status,
    ).toBe(200);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("lets only super admins reset a student's week or choose their tutor", async () => {
    const { GET, POST, PUT } =
      await import('@/app/api/admin/learning/[...path]/route');
    const reset = () =>
      POST(
        req('POST', 'students/abc/reset-usage'),
        ctx('students/abc/reset-usage'),
      );
    const tutor = () =>
      PUT(
        req('PUT', 'students/abc/tutor', { tutor: 'luna' }),
        ctx('students/abc/tutor'),
      );
    mockAuth.mockResolvedValue(admin(false));
    expect([(await reset()).status, (await tutor()).status]).toEqual([
      403, 403,
    ]);
    expect(mockFetch).not.toHaveBeenCalled();
    mockAuth.mockResolvedValue(admin(true));
    mockFetch.mockImplementation(async () => Response.json({ ok: true }));
    expect([(await reset()).status, (await tutor()).status]).toEqual([
      200, 200,
    ]);
    expect(mockFetch).toHaveBeenLastCalledWith('students/abc/tutor', {
      method: 'PUT',
      idToken: 'id-token',
      body: '{"tutor":"luna"}',
    });
    expect(
      (await GET(req('GET', 'students/abc/tutor'), ctx('students/abc/tutor')))
        .status,
    ).toBe(405);
  });

  it('reports an unreachable gateway as 502', async () => {
    mockAuth.mockResolvedValue(admin(false));
    mockFetch.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const { GET } = await import('@/app/api/admin/learning/[...path]/route');
    expect((await GET(req('GET', 'health'), ctx('health'))).status).toBe(502);
  });
});
