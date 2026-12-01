/**
 * Plans moving members' free-text programmes onto the programme list
 * (tools/migrateProgrammes.ts runs it). Pure, so a plan can be reviewed in a
 * dry run and tested. Relative imports: ts-node runs this outside Next.
 */

import {
  UU_PROGRAMMES,
  isListedProgramme,
  matchProgramme,
} from './uu-programmes';

/**
 * Reviewed decisions for values the matcher leaves alone, keyed by the
 * member's text (case and surrounding spaces ignored): a listed programme to
 * move them to, or null to leave them for the member to pick.
 */
export type ProgrammeOverrides = Record<string, string | null>;

export type ProgrammeChange = {
  uid: string;
  from: string;
  to: string;
  how: 'exact' | 'subject' | 'override';
};

export type ProgrammePlan = {
  changes: ProgrammeChange[];
  /**
   * Values neither matched nor overridden, with how many members have each.
   * Spellings differing only in case or spacing count as one, under the first seen.
   */
  unmatched: Map<string, number>;
  /** Members already on a listed programme. */
  alreadyListed: number;
};

const overrideKey = (value: string) => value.trim().toLowerCase();

/** Throws on an override that targets something not on the list. */
export function checkOverrides(overrides: ProgrammeOverrides): void {
  const bad = Object.entries(overrides).filter(
    ([, to]) => to !== null && !isListedProgramme(to),
  );
  if (bad.length)
    throw new Error(
      `Overrides must map to a listed programme or null:\n${bad
        .map(([from, to]) => `  "${from}" → "${to}"`)
        .join('\n')}`,
    );
}

export function planProgrammeMigration(
  users: { uid: string; program?: string | null }[],
  overrides: ProgrammeOverrides = {},
): ProgrammePlan {
  checkOverrides(overrides);
  const byKey = new Map(
    Object.entries(overrides).map(([k, v]) => [overrideKey(k), v]),
  );
  const changes: ProgrammeChange[] = [];
  const unmatched = new Map<string, number>();
  const firstSpelling = new Map<string, string>();
  let alreadyListed = 0;

  for (const { uid, program } of users) {
    if (!program?.trim()) continue;
    if (isListedProgramme(program)) {
      alreadyListed++;
      continue;
    }
    const key = overrideKey(program);
    const to = byKey.get(key);
    if (to) {
      changes.push({ uid, from: program, to, how: 'override' });
      continue;
    }
    // A null override is left for the member, so it is still reported as unplaced.
    const hit = byKey.has(key) ? null : matchProgramme(program);
    if (hit)
      changes.push({ uid, from: program, to: hit.programme, how: hit.how });
    else {
      if (!firstSpelling.has(key)) firstSpelling.set(key, program.trim());
      const shown = firstSpelling.get(key)!;
      unmatched.set(shown, (unmatched.get(shown) ?? 0) + 1);
    }
  }
  return { changes, unmatched, alreadyListed };
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Up to `n` listed programmes sharing the most words with `raw`, to help fill overrides. */
export function suggestProgrammes(raw: string, n = 3): string[] {
  const words = new Set(
    fold(raw)
      .split(' ')
      .filter((w) => w.length > 2),
  );
  if (words.size === 0) return [];
  return UU_PROGRAMMES.map((p) => ({
    p,
    // Distinct shared words, so a long name repeating one doesn't win.
    score: new Set(
      fold(p)
        .split(' ')
        .filter((w) => words.has(w)),
    ).size,
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.p.length - b.p.length)
    .slice(0, n)
    .map((x) => x.p);
}
