import { adminAuth, adminDb } from '@/lib/firebase-admin';

const PILOT_EMAIL = /^[^@\s]+@uuais\.com$/i;

export type LearnAccess =
  | { eligible: true; displayName?: string }
  | { eligible: false; reason?: 'pilot' };

/**
 * Who may use the UUAIS Learning System (learn.uuais.com). Eligible means a
 * finished membership: isMember and privacy accepted. During the closed pilot the
 * account also needs a verified @uuais.com email or the learnBeta custom claim
 * (tools/setLearnBetaClaim.ts), read from Auth on every check so granting or
 * revoking it applies at once. LEARN_OPEN_TO_MEMBERS=1 ends the pilot.
 */
export async function learnAccess(uid: string): Promise<LearnAccess> {
  const snap = await adminDb.collection('users').doc(uid).get();
  if (!snap.exists) return { eligible: false };
  const user = snap.data() as {
    isMember?: unknown;
    privacyAcceptedAt?: unknown;
    displayName?: unknown;
    name?: unknown;
  };
  if (
    user.isMember !== true ||
    typeof user.privacyAcceptedAt !== 'string' ||
    user.privacyAcceptedAt === ''
  )
    return { eligible: false };
  if (process.env.LEARN_OPEN_TO_MEMBERS !== '1') {
    const { customClaims, email, emailVerified } = await adminAuth.getUser(uid);
    // Unverified addresses don't count: anyone can type one at sign-up.
    const uuaisEmail = emailVerified === true && PILOT_EMAIL.test(email ?? '');
    if (customClaims?.learnBeta !== true && !uuaisEmail)
      return { eligible: false, reason: 'pilot' };
  }
  const name =
    typeof user.displayName === 'string'
      ? user.displayName
      : typeof user.name === 'string'
        ? user.name
        : undefined;
  return {
    eligible: true,
    ...(name ? { displayName: name.slice(0, 80) } : {}),
  };
}
