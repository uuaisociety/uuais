// tools/setLearnBetaClaim.ts
// Grants or revokes the closed-pilot `learnBeta` custom claim for the UUAIS Learning System (learn.uuais.com).
// The eligibility route (app/api/learn/eligibility/route.ts) reads it from Auth on every check.
//   npm run set:learn-beta -- <email> [<email> ...] <true|false>
//   npm run set:learn-beta -- --file emails.txt <true|false>     (one email per line; # comments allowed)
import 'dotenv/config';
import admin from 'firebase-admin';
import fs from 'fs';

// Same credential handling as tools/setAdminClaim.ts: never target the Auth emulator unless asked to.
if (
  process.env.USE_FIREBASE_EMULATORS !== 'true' &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST
) {
  delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
}
let credential: admin.credential.Credential;
const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (saPath) {
  const svc = JSON.parse(fs.readFileSync(saPath, 'utf8'));
  credential = admin.credential.cert(svc as admin.ServiceAccount);
  console.log(
    `Using service account file: ${saPath} (project: ${svc.project_id || 'unknown'})`,
  );
} else {
  credential = admin.credential.applicationDefault();
  console.log(
    'No GOOGLE_APPLICATION_CREDENTIALS set; using application default credentials.',
  );
}
admin.initializeApp({ credential });

function parseBoolean(input: string | undefined): boolean | null {
  const normalized = (input ?? '').trim().toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(normalized)) return true;
  if (['false', '0', 'no', 'n'].includes(normalized)) return false;
  return null;
}

function readEmails(args: string[]): string[] {
  const emails: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--file') {
      const lines = fs.readFileSync(args[++i] ?? '', 'utf8').split(/\r?\n/);
      emails.push(
        ...lines.map((l) => l.replace(/#.*/, '').trim()).filter(Boolean),
      );
    } else emails.push(args[i]!.trim());
  }
  return [...new Set(emails.filter(Boolean).map((e) => e.toLowerCase()))];
}

async function setLearnBeta(email: string, value: boolean): Promise<boolean> {
  try {
    const user = await admin.auth().getUserByEmail(email);
    const claims = { ...(user.customClaims || {}) };
    if (value) claims.learnBeta = true;
    else delete claims.learnBeta;
    await admin.auth().setCustomUserClaims(user.uid, claims);
    console.log(`${value ? 'Granted' : 'Revoked'} learnBeta: ${email}`);
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(
      `Failed for ${email}: ${msg.includes('There is no user record') ? 'no account with this email in this project' : msg}`,
    );
    return false;
  }
}

(async () => {
  const args = process.argv.slice(2);
  const value = parseBoolean(args.at(-1));
  const emails = readEmails(args.slice(0, -1));
  if (value === null || emails.length === 0) {
    console.error(
      'Usage: npm run set:learn-beta -- <email> [<email> ...] <true|false>',
    );
    console.error(
      '       npm run set:learn-beta -- --file emails.txt <true|false>',
    );
    process.exit(1);
  }
  let failed = 0;
  for (const email of emails) if (!(await setLearnBeta(email, value))) failed++;
  console.log(`${emails.length - failed} of ${emails.length} updated.`);
  process.exit(failed ? 2 : 0);
})();
