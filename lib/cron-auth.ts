import { hasBearerToken } from './bearer-auth';

/** Timing-safe check of the `Authorization: Bearer $CRON_SECRET` header. */
export function isValidCronRequest(req: {
  headers: { get(name: string): string | null };
}): boolean {
  return hasBearerToken(req, process.env.CRON_SECRET);
}
