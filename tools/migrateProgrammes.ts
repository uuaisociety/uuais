// tools/migrateProgrammes.ts
// Moves members' free-text programmes (typed before join/account used the
// programme list) onto the list, so analytics can count them.
//
//   npm run migrate:programmes                           dry run: report only
//   npm run migrate:programmes -- --apply --project <id> write, after a backup
//   npm run migrate:programmes -- --restore <backup.json> --project <id>
//
// The dry run lists every planned change and every value it cannot place, and
// adds the latter to tools/programme-overrides.json as null, which means
// "keep as it is" (the profile is never cleared). Set a listed programme there
// for any you can place, rerun, then apply. Anything still unplaced is left as
// it is: the member's profile asks them to pick from the list. Each write is a
// transaction that first checks the programme still holds the planned value,
// so a member's own edit is never overwritten.
import 'dotenv/config';
import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import {
  checkOverrides,
  planProgrammeMigration,
  suggestProgrammes,
  type ProgrammeChange,
  type ProgrammeOverrides,
} from '../lib/programme-migration';

const OVERRIDES = path.join(__dirname, 'programme-overrides.json');
const BACKUPS = path.join(__dirname, 'backups');

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const option = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

// Same rule as the other tools: only USE_FIREBASE_EMULATORS=true may reach an emulator.
const useEmulators = process.env.USE_FIREBASE_EMULATORS === 'true';
let projectId: string;
if (useEmulators) {
  projectId = process.env.GCLOUD_PROJECT || 'demo-uuais';
  admin.initializeApp({ projectId });
} else {
  delete process.env.FIRESTORE_EMULATOR_HOST;
  const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!saPath) throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS.');
  const svc = JSON.parse(fs.readFileSync(saPath, 'utf8'));
  projectId = svc.project_id;
  admin.initializeApp({ credential: admin.credential.cert(svc) });
}
const db = admin.firestore();
console.log(`Project: ${projectId}${useEmulators ? ' (emulator)' : ''}\n`);

/** Writes only when --project names the project the credentials point at. */
function requireProject() {
  if (option('--project') !== projectId) {
    console.error(
      `Refusing to write: pass --project ${projectId} to confirm the target.`,
    );
    process.exit(1);
  }
}

function readOverrides(): ProgrammeOverrides {
  if (!fs.existsSync(OVERRIDES)) return {};
  const overrides = JSON.parse(fs.readFileSync(OVERRIDES, 'utf8'));
  checkOverrides(overrides);
  return overrides;
}

/**
 * Sets `program: to` on each profile whose programme is still exactly `from`,
 * one transaction per profile, ten at a time; returns how many were written.
 */
async function write(
  changes: { uid: string; from: string; to: string }[],
): Promise<number> {
  let done = 0;
  const queue = [...changes];
  const worker = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const ref = db.collection('users').doc(c.uid);
      const { from, to } = c;
      try {
        const wrote = await db.runTransaction(async (t) => {
          if ((await t.get(ref)).get('program') !== from) return false;
          t.update(ref, { program: to });
          return true;
        });
        if (wrote) done++;
        else
          console.warn(`  skipped ${c.uid}: programme changed since the plan`);
      } catch (e) {
        console.warn(
          `  failed ${c.uid}: ${e instanceof Error ? e.message : e}`,
        );
      }
    }
  };
  await Promise.all(Array.from({ length: 10 }, worker));
  return done;
}

async function readUsers() {
  const snap = await db.collection('users').select('program').get();
  return snap.docs.map((d) => ({
    uid: d.id,
    program: d.get('program') as string | undefined,
  }));
}

function summarise(changes: ProgrammeChange[]) {
  const groups = new Map<string, number>();
  for (const c of changes) {
    const k = `[${c.how}] "${c.from}" → "${c.to}"`;
    groups.set(k, (groups.get(k) ?? 0) + 1);
  }
  for (const [k, n] of [...groups].sort((a, b) => b[1] - a[1]))
    console.log(`  ${String(n).padStart(4)}  ${k}`);
}

async function migrate() {
  const apply = flag('--apply');
  if (apply) requireProject();
  const overrides = readOverrides();
  const users = await readUsers();
  const plan = planProgrammeMigration(users, overrides);

  console.log(
    `${users.length} profiles · ${plan.alreadyListed} already on the list · ` +
      `${plan.changes.length} to move · ` +
      `${[...plan.unmatched.values()].reduce((a, b) => a + b, 0)} left as they are\n`,
  );
  if (plan.changes.length) {
    console.log('Planned changes (members, how, from → to):');
    summarise(plan.changes);
    console.log();
  }
  if (plan.unmatched.size) {
    console.log(
      `Kept as they are; null in ${path.relative(process.cwd(), OVERRIDES)} means the same. To move one, set a listed programme there:`,
    );
    for (const [raw, n] of [...plan.unmatched].sort((a, b) => b[1] - a[1])) {
      const ideas = suggestProgrammes(raw);
      console.log(
        `  ${String(n).padStart(4)}  "${raw}"${ideas.length ? `\n        maybe: ${ideas.join(' | ')}` : ''}`,
      );
    }
    console.log();
    // Add the new values as null, keeping every decision already made.
    const next = { ...overrides };
    for (const raw of plan.unmatched.keys())
      if (
        !Object.keys(next).some(
          (k) => k.trim().toLowerCase() === raw.toLowerCase(),
        )
      )
        next[raw] = null;
    fs.writeFileSync(OVERRIDES, `${JSON.stringify(next, null, 2)}\n`);
  }

  if (!apply) {
    console.log(
      `Dry run: nothing written. To apply: npm run migrate:programmes -- --apply --project ${projectId}`,
    );
    return;
  }
  if (!plan.changes.length) return console.log('Nothing to write.');

  fs.mkdirSync(BACKUPS, { recursive: true });
  const backup = path.join(
    BACKUPS,
    `programmes-${projectId}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
  );
  fs.writeFileSync(
    backup,
    JSON.stringify({ projectId, changes: plan.changes }, null, 2),
  );
  console.log(`Backup: ${path.relative(process.cwd(), backup)}`);
  const done = await write(plan.changes);
  console.log(`Updated ${done} of ${plan.changes.length} profiles.`);
}

/** Puts back each `from` where the profile still holds the migrated value. */
async function restore(file: string) {
  requireProject();
  const { projectId: from, changes } = JSON.parse(
    fs.readFileSync(file, 'utf8'),
  ) as { projectId: string; changes: ProgrammeChange[] };
  if (from !== projectId)
    throw new Error(`Backup is for ${from}, not ${projectId}.`);
  const users = await readUsers();
  const current = new Map(users.map((u) => [u.uid, u.program]));
  const undo = changes
    .filter((c) => current.get(c.uid) === c.to)
    .map((c) => ({ uid: c.uid, from: c.to, to: c.from }));
  console.log(
    `${undo.length} of ${changes.length} still hold the migrated value; restoring those.`,
  );
  const done = await write(undo);
  console.log(`Restored ${done} profiles.`);
}

const restoreFile = option('--restore');
(restoreFile ? restore(restoreFile) : migrate())
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
