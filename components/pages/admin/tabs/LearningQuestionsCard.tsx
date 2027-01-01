import { Card, CardContent } from '@/components/ui/Card';

export type QuestionCount = { format: string; count: number | null };

const LABELS: Record<string, string> = {
  choice: 'Multiple choice',
  free_text: 'Free text',
  own_words: 'In your own words',
  fill_blanks: 'Fill in the gaps',
  find_mistake: 'Find the mistake',
  debate: 'Debate',
  code: 'Coding',
};

/** Answered questions per type, most used first. Types few students used are named without a figure. */
const LearningQuestionsCard: React.FC<{
  questions: QuestionCount[];
  kAnonymity: number;
}> = ({ questions, kAnonymity }) => {
  const shown = questions
    .flatMap(({ format, count }) => (count ? [{ format, count }] : []))
    .sort((a, b) => b.count - a.count);
  const hidden = questions.filter((q) => !q.count);
  const total = shown.reduce((sum, q) => sum + q.count, 0);
  const label = (format: string) => LABELS[format] ?? format;
  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">
            Questions answered by type
          </h3>
          <span className="mono-meta text-muted-foreground">last 30 days</span>
        </div>
        {shown.length > 0 && (
          <ul className="space-y-2">
            {shown.map(({ format, count }) => (
              <li
                key={format}
                className="grid grid-cols-[9rem_1fr_auto] items-center gap-3 text-sm text-foreground"
              >
                <span>{label(format)}</span>
                <span aria-hidden className="h-3">
                  <span
                    className="block h-full rounded-sm bg-foreground/70"
                    style={{
                      width: `${Math.max(1, (count / shown[0]!.count) * 100)}%`,
                    }}
                  />
                </span>
                <span className="min-w-20 text-right tabular-nums">
                  {count}{' '}
                  <span className="text-muted-foreground">
                    {Math.round((count / total) * 100)}%
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {hidden.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Used by fewer than {kAnonymity} students a day, or not at all:{' '}
            {hidden.map((q) => label(q.format)).join(', ')}.
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default LearningQuestionsCard;
