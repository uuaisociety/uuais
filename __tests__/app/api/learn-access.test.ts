// GET /api/learn/access: tells the signed-in member whether the header may link to the Learning System.
const mockRequireAuth = jest.fn();
const mockLearnAccess = jest.fn();

jest.mock('@/lib/server-auth', () => ({
  requireAuth: () => mockRequireAuth(),
  authFailureResponse: () =>
    Response.json({ error: 'Unauthorized' }, { status: 401 }),
}));
jest.mock('@/lib/learn-access', () => ({
  learnAccess: (uid: string) => mockLearnAccess(uid),
}));

import { GET } from '@/app/api/learn/access/route';

const get = () =>
  GET(new Request('http://localhost/api/learn/access') as never);

describe('GET /api/learn/access', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ ok: true, session: { uid: 'u1' } });
  });

  it('refuses a signed-out request', async () => {
    mockRequireAuth.mockResolvedValue({ ok: false, reason: 'no-auth' });
    expect((await get()).status).toBe(401);
    expect(mockLearnAccess).not.toHaveBeenCalled();
  });

  it.each([
    [{ eligible: true, displayName: 'Ada' }, true],
    [{ eligible: false, reason: 'pilot' }, false],
  ])(
    'answers for the session account with a boolean only',
    async (r, access) => {
      mockLearnAccess.mockResolvedValue(r);
      const res = await get();
      expect(await res.json()).toEqual({ access });
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(mockLearnAccess).toHaveBeenCalledWith('u1');
    },
  );

  it('answers 500 when the lookup fails', async () => {
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    mockLearnAccess.mockRejectedValue(new Error('down'));
    expect((await get()).status).toBe(500);
  });
});
