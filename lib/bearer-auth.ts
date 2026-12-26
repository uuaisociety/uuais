import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Checks the `Authorization: Bearer <token>` header against a shared secret.
 * Fail-closed when the secret is unset. Both sides are hashed first, so the
 * constant-time comparison never reveals the secret's length.
 */
export function hasBearerToken(
  request: { headers: { get(name: string): string | null } },
  expected: string | undefined,
): boolean {
  if (!expected) return false;
  const auth = request.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice('Bearer '.length) : '';
  if (!token) return false;
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(token), digest(expected));
}
