import {
  planProgrammeMigration,
  suggestProgrammes,
} from '@/lib/programme-migration';

const users = [
  { uid: 'listed', program: 'MSc in Computer Science' },
  { uid: 'empty', program: '' },
  { uid: 'missing' },
  { uid: 'exact', program: "master's programme in computer science" },
  { uid: 'subject', program: 'Economics' },
  { uid: 'ambiguous', program: 'Computer Science' },
  { uid: 'ambiguous2', program: ' computer science ' },
  { uid: 'swedish', program: 'Teknisk fysik' },
];

describe('planProgrammeMigration', () => {
  it('moves matches, skips listed and empty, collects the rest', () => {
    const plan = planProgrammeMigration(users);
    expect(plan.alreadyListed).toBe(1);
    expect(plan.changes).toEqual([
      {
        uid: 'exact',
        from: "master's programme in computer science",
        to: 'MSc in Computer Science',
        how: 'exact',
      },
      {
        uid: 'subject',
        from: 'Economics',
        to: 'MSc in Economics',
        how: 'subject',
      },
    ]);
    // Case and spacing variants are one value, shown as first spelt.
    expect(Object.fromEntries(plan.unmatched)).toEqual({
      'Computer Science': 2,
      'Teknisk fysik': 1,
    });
  });

  it('applies overrides case-insensitively, and null leaves a value unplaced', () => {
    const plan = planProgrammeMigration(users, {
      'COMPUTER SCIENCE': 'BSc in Computer Science',
      'teknisk fysik': null,
      // An override beats the matcher.
      Economics: 'BSc in Business and Economics',
    });
    // Left alone, and still reported as not placed.
    expect(Object.fromEntries(plan.unmatched)).toEqual({ 'Teknisk fysik': 1 });
    expect(
      plan.changes
        .filter((c) => c.how === 'override')
        .map((c) => [c.uid, c.to]),
    ).toEqual([
      ['subject', 'BSc in Business and Economics'],
      ['ambiguous', 'BSc in Computer Science'],
      ['ambiguous2', 'BSc in Computer Science'],
    ]);
    expect(plan.changes.some((c) => c.uid === 'swedish')).toBe(false);
  });

  it('rejects an override to something not on the list', () => {
    expect(() =>
      planProgrammeMigration(users, { 'Teknisk fysik': 'Engineering Physics' }),
    ).toThrow(/listed programme/);
  });
});

describe('suggestProgrammes', () => {
  it('ranks programmes sharing words with the text', () => {
    expect(suggestProgrammes('Computer Science').slice(0, 2)).toEqual([
      'BSc in Computer Science',
      'MSc in Computer Science',
    ]);
    expect(suggestProgrammes('xyz')).toEqual([]);
  });
});
