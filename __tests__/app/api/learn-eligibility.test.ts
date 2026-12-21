// POST /api/learn/eligibility: membership check for the Learning System gateway,
// behind a token only this route accepts; reveals eligibility and a name, nothing else.
const mockGet = jest.fn();
const mockDoc = jest.fn();

jest.mock('@/lib/firebase-admin', () => ({
  adminDb: {
    collection: (name: string) => {
      if (name !== 'users') throw new Error(`unexpected collection ${name}`);
      return { doc: (id: string) => (mockDoc(id), { get: () => mockGet() }) };
    },
  },
}));

import { resetRateLimits } from '@/lib/rate-limit-in-memory';

const post = (body: unknown, headers: Record<string, string> = { authorization: 'Bearer learn-token' }) =>
  new Request('http://localhost/api/learn/eligibility', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }) as never;

const user = (data: Record<string, unknown> | null) => ({ exists: data !== null, data: () => data });

describe('POST /api/learn/eligibility', () => {
  const original = process.env.LEARN_GATEWAY_TOKEN;
  beforeEach(() => {
    jest.clearAllMocks();
    resetRateLimits();
    process.env.LEARN_GATEWAY_TOKEN = 'learn-token';
  });
  afterAll(() => {
    if (original === undefined) delete process.env.LEARN_GATEWAY_TOKEN;
    else process.env.LEARN_GATEWAY_TOKEN = original;
  });

  it.each([
    ['no header', {}],
    ['wrong token', { authorization: 'Bearer nope' }],
    ['another API token', { authorization: `Bearer ${process.env.MCP_ADMIN_TOKEN ?? 'mcp-token'}` }],
  ])('rejects %s without touching Firestore', async (_label, headers) => {
    const { POST } = await import('@/app/api/learn/eligibility/route');
    const res = await POST(post({ uid: 'abc' }, headers));
    expect(res.status).toBe(401);
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('fails closed when the token is not configured', async () => {
    delete process.env.LEARN_GATEWAY_TOKEN;
    const { POST } = await import('@/app/api/learn/eligibility/route');
    expect((await POST(post({ uid: 'abc' }))).status).toBe(401);
  });

  it('rejects malformed uids', async () => {
    const { POST } = await import('@/app/api/learn/eligibility/route');
    for (const uid of ['', '../users/x', 'a'.repeat(129), 42]) expect((await POST(post({ uid }))).status).toBe(400);
    expect((await POST(post('not json'))).status).toBe(400);
  });

  it('is eligible only for finished members, and returns only the name', async () => {
    const { POST } = await import('@/app/api/learn/eligibility/route');
    mockGet.mockResolvedValueOnce(user({ isMember: true, privacyAcceptedAt: '2026-01-01T00:00:00Z', displayName: 'Ada', email: 'ada@example.com', program: 'X' }));
    const ok = await POST(post({ uid: 'abc' }));
    expect(await ok.json()).toEqual({ eligible: true, displayName: 'Ada' });
    expect(mockDoc).toHaveBeenCalledWith('abc');
    expect(ok.headers.get('cache-control')).toBe('no-store');

    for (const data of [{ isMember: false, privacyAcceptedAt: '2026-01-01' }, { isMember: true }, null]) {
      mockGet.mockResolvedValueOnce(user(data));
      expect(await (await POST(post({ uid: 'abc' }))).json()).toEqual({ eligible: false });
    }
  });

  it('locks out repeated bad tokens', async () => {
    const { POST } = await import('@/app/api/learn/eligibility/route');
    for (let i = 0; i < 10; i++) await POST(post({ uid: 'abc' }, { authorization: 'Bearer bad' }));
    expect((await POST(post({ uid: 'abc' }, { authorization: 'Bearer bad' }))).status).toBe(429);
  });
});
