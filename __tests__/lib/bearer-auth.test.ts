/** @jest-environment node */
import { hasBearerToken } from '@/lib/bearer-auth';

const request = (authorization?: string) => ({
  headers: new Headers(authorization ? { authorization } : {}),
});

describe('hasBearerToken', () => {
  it('accepts only the exact token', () => {
    expect(hasBearerToken(request('Bearer secret'), 'secret')).toBe(true);
    for (const header of [
      undefined,
      'Bearer ',
      'Bearer secre',
      'Bearer secret2',
      'Basic secret',
      'secret',
    ]) {
      expect(hasBearerToken(request(header), 'secret')).toBe(false);
    }
  });

  it('refuses everything when the secret is unset or empty', () => {
    expect(hasBearerToken(request('Bearer undefined'), undefined)).toBe(false);
    expect(hasBearerToken(request('Bearer '), '')).toBe(false);
  });
});
