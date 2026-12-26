'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Loader2, ThumbsDown, ThumbsUp } from 'lucide-react';

type Entry = {
  id: number;
  /** The month only (YYYY-MM), so a rating can't be matched to a student. */
  createdAt: string;
  model: string | null;
  value: 'up' | 'down';
  note: string | null;
  excerpt: { question: string; answer: string; reply: string } | null;
};
export type LessonFeedback = {
  entries: Entry[];
  models: { model: string | null; up: number; down: number }[];
  retentionDays: number;
};

const PAGE = 20;
const UNKNOWN = 'Unknown model';

/** What students answered to "How are the last few questions going?". No names reach this page. */
export const LearningFeedbackCard: React.FC<{
  load: (path: string) => Promise<LessonFeedback>;
}> = ({ load }) => {
  const [value, setValue] = useState<'' | 'up' | 'down'>('');
  const [model, setModel] = useState('');
  const [data, setData] = useState<LessonFeedback | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(
    async (before?: number) => {
      const query = new URLSearchParams({ limit: String(PAGE) });
      if (value) query.set('value', value);
      if (model) query.set('model', model);
      if (before) query.set('before', String(before));
      setError(null);
      try {
        const page = await load(`lesson-feedback?${query}`);
        setMore(page.entries.length === PAGE);
        setData((prev) =>
          before && prev
            ? { ...page, entries: [...prev.entries, ...page.entries] }
            : page,
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load feedback');
      }
    },
    [load, model, value],
  );

  useEffect(() => {
    // Fetch-on-mount and on filter change, as the rest of the tab does.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchPage();
  }, [fetchPage]);

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">
            Student feedback
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Rating"
              value={value}
              onChange={(e) => setValue(e.target.value as typeof value)}
              options={[
                { value: '', label: 'Good and not good' },
                { value: 'up', label: 'Good' },
                { value: 'down', label: 'Not good' },
              ]}
            />
            <Select
              aria-label="Model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              options={[
                { value: '', label: 'All models' },
                ...(data?.models ?? []).flatMap((m) =>
                  m.model ? [{ value: m.model, label: m.model }] : [],
                ),
              ]}
            />
          </div>
        </div>
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          Students rate how the lesson is going after 5, 10, 20 and 40 questions
          in a session, and so on. Comments are optional, and the last question
          and reply appear only when the student chose to include them. Entries
          carry the month but no name
          {data ? ` and are deleted after ${data.retentionDays} days` : ''}.
        </p>
        {error && (
          <p role="alert" className="text-sm text-foreground">
            {error}
          </p>
        )}
        {!data && !error && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </p>
        )}
        {!!data?.models.length && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm tabular-nums">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Model</th>
                  <th className="py-2 pr-4 font-medium">Good</th>
                  <th className="py-2 pr-4 font-medium">Not good</th>
                  <th className="py-2 font-medium">Share good</th>
                </tr>
              </thead>
              <tbody>
                {data.models.map((m) => (
                  <tr
                    key={m.model ?? UNKNOWN}
                    className="border-b border-border/60"
                  >
                    <th
                      scope="row"
                      className="py-2 pr-4 text-left font-normal text-foreground"
                    >
                      {m.model ?? UNKNOWN}
                    </th>
                    <td className="py-2 pr-4">{m.up}</td>
                    <td className="py-2 pr-4">{m.down}</td>
                    <td className="py-2">
                      {Math.round((m.up / (m.up + m.down)) * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && !data.entries.length && (
          <p className="text-sm text-muted-foreground">
            {value || model
              ? 'No feedback matches these filters.'
              : 'No feedback yet.'}
          </p>
        )}
        {!!data?.entries.length && (
          <ul className="divide-y divide-border">
            {data.entries.map((entry) => {
              const Icon = entry.value === 'up' ? ThumbsUp : ThumbsDown;
              return (
                <li key={entry.id} className="space-y-2 py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1.5 font-medium text-foreground">
                      <Icon className="h-4 w-4" aria-hidden />
                      {entry.value === 'up' ? 'Good' : 'Not good'}
                    </span>
                    <span className="mono-meta text-muted-foreground">
                      {entry.model ?? UNKNOWN} · {entry.createdAt.slice(0, 7)}
                    </span>
                  </div>
                  {entry.note && (
                    <p className="max-w-[70ch] whitespace-pre-wrap break-words text-foreground">
                      {entry.note}
                    </p>
                  )}
                  {entry.excerpt && (
                    <details>
                      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                        Question and reply the student shared
                      </summary>
                      <dl className="mt-2 max-w-[70ch] space-y-2">
                        {(
                          [
                            ['Question', entry.excerpt.question],
                            ['Answer', entry.excerpt.answer],
                            ['Tutor', entry.excerpt.reply],
                          ] as const
                        ).map(([label, text]) => (
                          <div key={label}>
                            <dt className="text-muted-foreground">{label}</dt>
                            <dd className="whitespace-pre-wrap break-words text-foreground">
                              {text || '—'}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {more && data && (
          <Button
            variant="outline"
            onClick={() => void fetchPage(data.entries.at(-1)!.id)}
          >
            Show more
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default LearningFeedbackCard;
