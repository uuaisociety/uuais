import {
  UU_PROGRAMMES,
  isListedProgramme,
  matchProgramme,
} from '@/lib/uu-programmes';

describe('matchProgramme', () => {
  it('returns listed programmes unchanged', () => {
    for (const p of UU_PROGRAMMES)
      expect(matchProgramme(p)).toEqual({ programme: p, how: 'exact' });
  });

  it('ignores case, accents, punctuation and dash style', () => {
    expect(
      matchProgramme('msc in data science - machine learning & statistics'),
    ).toEqual({
      programme: 'MSc in Data Science – Machine Learning and Statistics',
      how: 'exact',
    });
    expect(matchProgramme('  Human-Computer Interaction  ')?.programme).toBe(
      'MSc in Human–Computer Interaction',
    );
  });

  it('unifies how the level is written', () => {
    for (const raw of [
      "Master's Programme in Computer Science",
      'Masters in computer science',
      'M.Sc. Computer Science',
      'Master of Science in Computer Science',
      'MSc Computer Science',
    ])
      expect(matchProgramme(raw)?.programme).toBe('MSc in Computer Science');
    expect(
      matchProgramme("Bachelor's programme in Mathematics")?.programme,
    ).toBe('BSc in Mathematics');
    expect(matchProgramme('Law Program')?.programme).toBe('Law Programme');
  });

  it('completes a bare subject only when one level offers it', () => {
    expect(matchProgramme('Economics')).toEqual({
      programme: 'MSc in Economics',
      how: 'subject',
    });
    // BSc and MSc both exist: ambiguous, so unmatched.
    expect(matchProgramme('Computer Science')).toBeNull();
    expect(matchProgramme('Mathematics')).toBeNull();
  });

  it('never swaps a stated level for another', () => {
    // Only the MSc exists; a BSc student must not be counted as one.
    expect(matchProgramme('BSc in Economics')).toBeNull();
  });

  it('returns null for empty or unknown values', () => {
    expect(matchProgramme('')).toBeNull();
    expect(matchProgramme('   ')).toBeNull();
    expect(matchProgramme(undefined)).toBeNull();
    expect(matchProgramme('Teknisk fysik')).toBeNull();
  });
});

describe('isListedProgramme', () => {
  it('accepts only exact list entries', () => {
    expect(isListedProgramme('MSc in Computer Science')).toBe(true);
    expect(isListedProgramme('Other')).toBe(true);
    expect(isListedProgramme('msc in computer science')).toBe(false);
    expect(isListedProgramme(undefined)).toBe(false);
  });
});
