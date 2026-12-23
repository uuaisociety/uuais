'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { FlaskConical, Loader2 } from 'lucide-react';

type Cell = { value: number | null; suppressed: boolean; unavailable: boolean };
type Arm = {
  key: string;
  id: string;
  effort: string;
  weight: number;
  suppressed: boolean;
  metrics: Record<string, Cell | undefined>;
};
export type ExperimentReport = {
  range: { from: string; to: string };
  kAnonymity: number;
  source: 'raw' | 'daily';
  experiment: null | {
    id: string;
    active: boolean;
    roles: string[];
    arms: Arm[];
  };
};

type Format = 'count' | 'pct' | 'mean' | 'usd' | 'ms';
/** Rows shown per arm, in reading order. Keys are the gateway's metric names. */
const ROWS: { key: string; label: string; format: Format; hint?: string }[] = [
  { key: 'assignedStudents', label: 'Students assigned', format: 'count' },
  { key: 'activeStudents', label: 'Students active', format: 'count' },
  {
    key: 'thumbsUpRatePerStudent',
    label: 'Thumbs up, per student',
    format: 'pct',
    hint: 'Primary measure',
  },
  { key: 'thumbsUpRate', label: 'Thumbs up, per rated item', format: 'pct' },
  { key: 'sessionRatingMean', label: 'Session rating (1–5)', format: 'mean' },
  { key: 'dontKnowRate', label: '“Don\u2019t know” on quizzes', format: 'pct' },
  {
    key: 'noteIsQuestionRate',
    label: 'Quiz notes asking a question',
    format: 'pct',
  },
  {
    key: 'quizzesPerStudentWeek',
    label: 'Quizzes per student-week',
    format: 'mean',
  },
  {
    key: 'tutorTurnsPerStudentWeek',
    label: 'Tutor turns per student-week',
    format: 'mean',
  },
  {
    key: 'tutorTurnsPerSession',
    label: 'Tutor turns per session',
    format: 'mean',
  },
  {
    key: 'sessionsPerStudentWeek',
    label: 'Sessions per student-week',
    format: 'mean',
  },
  {
    key: 'sideQuestionsPerSession',
    label: 'Side questions per session',
    format: 'mean',
  },
  {
    key: 'planProgressRate',
    label: 'Sessions that advance the plan',
    format: 'pct',
  },
  { key: 'returnRate', label: 'Came back to a session', format: 'pct' },
  { key: 'twoWeekRetention', label: 'Active in week 3', format: 'pct' },
  {
    key: 'allowanceExhaustedRate',
    label: 'Used up the weekly allowance',
    format: 'pct',
    hint: 'Guard: higher means costlier or wordier',
  },
  {
    key: 'medianWeeklyAllowanceShare',
    label: 'Weekly allowance used (median)',
    format: 'pct',
  },
  { key: 'costPerTurnUsd', label: 'Cost per tutor turn', format: 'usd' },
  { key: 'latencyP50Ms', label: 'Response time (median)', format: 'ms' },
];

function show(cell: Cell | undefined, format: Format, k: number): string {
  if (!cell) return '—';
  if (cell.unavailable) return 'n/a';
  if (cell.suppressed) return `<${k}`;
  const v = cell.value;
  if (v == null) return '—';
  switch (format) {
    case 'count':
      return String(Math.round(v));
    case 'pct':
      return `${Math.round(v * 100)}%`;
    case 'mean':
      return v.toFixed(1);
    case 'usd':
      return v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(3)}`;
    case 'ms':
      return v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${Math.round(v)} ms`;
  }
}

const day = (d: Date) => d.toISOString().slice(0, 10);

export const LearningExperimentCard: React.FC<{
  load: (path: string) => Promise<ExperimentReport>;
  isSuperAdmin: boolean;
  onEnd: () => Promise<void>;
}> = ({ load, isSuperAdmin, onEnd }) => {
  const [days, setDays] = useState<'7' | '30'>('30');
  const [report, setReport] = useState<ExperimentReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchReport = useCallback(async () => {
    const to = new Date();
    const from = new Date(to.getTime() - (Number(days) - 1) * 86_400_000);
    setError(null);
    try {
      setReport(await load(`experiment?from=${day(from)}&to=${day(to)}`));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not load the experiment',
      );
    }
  }, [days, load]);

  useEffect(() => {
    // Fetch-on-mount and on range change, as the rest of the tab does.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchReport();
  }, [fetchReport]);

  const exp = report?.experiment;
  const k = report?.kAnonymity ?? 5;

  const end = async () => {
    if (!exp) return;
    if (
      !window.confirm(
        `End experiment ${exp.id}? Every student goes back to the tutor model set under Models on their next turn.`,
      )
    )
      return;
    setBusy(true);
    try {
      await onEnd();
      await fetchReport();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground">
            <FlaskConical className="h-4 w-4" aria-hidden /> Tutor experiment
          </h3>
          <div className="flex items-center gap-2">
            {exp && (
              <span className="mono-meta text-muted-foreground">
                {exp.id} · {exp.active ? 'running' : 'ended'} ·{' '}
                {exp.roles.join(' + ')}
              </span>
            )}
            <Select
              aria-label="Experiment range"
              value={days}
              onChange={(e) => setDays(e.target.value as typeof days)}
              options={[
                { value: '7', label: 'Last 7 days' },
                { value: '30', label: 'Last 30 days' },
              ]}
            />
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Students are assigned a tutor setup at random and never see which one.
          Figures are per arm only; anything covering fewer than {k} students
          shows as &lt;{k}, and figures that can&apos;t be rebuilt from daily
          totals show as n/a.
        </p>
        {error && (
          <p role="alert" className="text-sm text-foreground">
            {error}
          </p>
        )}
        {!report && !error && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </p>
        )}
        {report && !exp && (
          <p className="text-sm text-muted-foreground">
            No experiment is set. Add one to the policy to start comparing tutor
            setups.
          </p>
        )}
        {exp && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm tabular-nums">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="py-2 pr-4 font-medium text-muted-foreground">
                    {report.range.from} – {report.range.to}
                  </th>
                  {exp.arms.map((arm) => (
                    <th
                      key={arm.key}
                      className="py-2 pr-4 align-bottom font-medium text-foreground"
                    >
                      <div className="text-base">{arm.key.toUpperCase()}</div>
                      <div className="mono-meta font-normal text-muted-foreground">
                        {arm.id} · {arm.effort} · weight {arm.weight}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.key} className="border-b border-border/60">
                    <th
                      scope="row"
                      className="py-2 pr-4 text-left font-normal text-foreground"
                    >
                      {row.label}
                      {row.hint && (
                        <div className="text-xs text-muted-foreground">
                          {row.hint}
                        </div>
                      )}
                    </th>
                    {exp.arms.map((arm) => (
                      <td key={arm.key} className="py-2 pr-4">
                        {arm.suppressed && row.key !== 'assignedStudents'
                          ? `<${k}`
                          : show(arm.metrics[row.key], row.format, k)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-muted-foreground">
              {report.source === 'daily'
                ? 'Part of this range is older than 30 days, so figures come from daily totals.'
                : 'Figures come from the last 30 days of raw records.'}
            </p>
          </div>
        )}
        {exp?.active && isSuperAdmin && (
          <Button variant="outline" onClick={() => void end()} disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} End
            experiment
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default LearningExperimentCard;
