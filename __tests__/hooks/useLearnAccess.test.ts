import { renderHook, waitFor, act } from '@testing-library/react';
import { useLearnAccess } from '@/hooks/useLearnAccess';

const mockRefresh = jest.fn();
jest.mock('@/lib/firebase-client', () => ({
  refreshSessionCookie: () => mockRefresh(),
}));

const reply = (status: number, body: unknown = {}) =>
  ({ ok: status === 200, status, json: async () => body }) as Response;

describe('useLearnAccess', () => {
  const originalFetch = global.fetch;
  const mockFetch = jest.fn();
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockReset();
    global.fetch = mockFetch as never;
    window.sessionStorage.clear();
  });
  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('asks nothing while signed out', () => {
    const { result } = renderHook(() => useLearnAccess(undefined));
    expect(result.current).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('remembers access for the tab, for that account only', async () => {
    mockFetch.mockResolvedValueOnce(reply(200, { access: true }));
    const first = renderHook(() => useLearnAccess('u1'));
    await waitFor(() => expect(first.result.current).toBe(true));
    const again = renderHook(() => useLearnAccess('u1'));
    await waitFor(() => expect(again.result.current).toBe(true));
    expect(mockFetch).toHaveBeenCalledTimes(1);

    mockFetch.mockResolvedValueOnce(reply(200, { access: false }));
    const other = renderHook(() => useLearnAccess('u2'));
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
    expect(other.result.current).toBe(false);
  });

  it('refreshes the session cookie once when it is not there yet', async () => {
    mockFetch
      .mockResolvedValueOnce(reply(401))
      .mockResolvedValueOnce(reply(200, { access: true }));
    const { result } = renderHook(() => useLearnAccess('u1'));
    await waitFor(() => expect(result.current).toBe(true));
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('hides the link on sign-out and when the check fails', async () => {
    mockFetch.mockResolvedValueOnce(reply(200, { access: true }));
    const { result, rerender } = renderHook(
      ({ uid }: { uid?: string }) => useLearnAccess(uid),
      { initialProps: { uid: 'u1' } as { uid?: string } },
    );
    await waitFor(() => expect(result.current).toBe(true));
    rerender({ uid: undefined });
    expect(result.current).toBe(false);

    mockFetch.mockRejectedValueOnce(new Error('offline'));
    await act(async () => rerender({ uid: 'u2' }));
    expect(result.current).toBe(false);
  });
});
