'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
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
  {
    key: 'assignedSessions',
    label: 'Sessions given this setup',
    format: 'count',
  },
  {
    key: 'assignedStudents',
    label: 'Students with such a session',
    format: 'count',
  },
  {
    key: 'lessonUpRatePerStudent',
    label: 'Lesson rated good, per student',
    format: 'pct',
    hint: 'Primary measure',
  },
  {
    key: 'lessonUpRate',
    label: 'Lesson rated good, all ratings',
    format: 'pct',
  },
  {
    key: 'quizCorrectRate',
    label: 'Quizzes answered correctly',
    format: 'pct',
  },
  { key: 'dontKnowRate', label: '“Don\u2019t know” on quizzes', format: 'pct' },
  {
    key: 'noteIsQuestionRate',
    label: 'Quiz notes asking a question',
    format: 'pct',
  },
  {
    key: 'thumbsUpRatePerStudent',
    label: 'Thumbs up on replies and quizzes, per student',
    format: 'pct',
  },
  {
    key: 'tutorTurnsPerSession',
    label: 'Tutor turns per session',
    format: 'mean',
  },
  { key: 'quizzesPerSession', label: 'Quizzes per session', format: 'mean' },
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
  {
    key: 'returnRate',
    label: 'Sessions reopened on a later day',
    format: 'pct',
  },
  {
    key: 'costPerSessionUsd',
    label: 'Cost per session',
    format: 'usd',
    hint: 'Tutor replies only; the shared planner is left out',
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

type Effort = 'minimal' | 'low' | 'medium' | 'high';
export type ExperimentDraft = {
  id: string;
  active: true;
  roles: ('tutor' | 'side')[];
  arms: { key: string; id: string; effort: Effort; weight: number }[];
};
/** The arms the owner approved on 2026-12-26 (ops/docs/plan-ab-test.md). */
const APPROVED: ExperimentDraft = {
  id: `tutor-${new Date().toISOString().slice(0, 7)}`,
  active: true,
  roles: ['tutor', 'side'],
  arms: [
    { key: 'a', id: 'tencent/hy4-flash', effort: 'medium', weight: 1 },
    { key: 'b', id: 'openai/gpt-6-luna', effort: 'high', weight: 1 },
    { key: 'c', id: 'anthropic/claude-haiku-5.5', effort: 'high', weight: 1 },
    {
      key: 'd',
      id: 'deepseek/deepseek-v4.1-flash-1214',
      effort: 'high',
      weight: 1,
    },
    { key: 'e', id: 'tencent/hy4.1-flash', effort: 'high', weight: 1 },
  ],
};
const EFFORTS: Effort[] = ['minimal', 'low', 'medium', 'high'];

const StartForm: React.FC<{
  onStart: (draft: ExperimentDraft) => Promise<void>;
}> = ({ onStart }) => {
  const [draft, setDraft] = useState<ExperimentDraft>(APPROVED);
  const [busy, setBusy] = useState(false);
  const setArm = (i: number, patch: Partial<ExperimentDraft['arms'][number]>) =>
    setDraft((d) => ({
      ...d,
      arms: d.arms.map((a, j) => (j === i ? { ...a, ...patch } : a)),
    }));
  const valid =
    /^[a-z0-9][a-z0-9-]{0,63}$/.test(draft.id) &&
    draft.arms.every(
      (a) => /^[a-z0-9-]+\/[a-z0-9.:-]+$/.test(a.id) && a.weight > 0,
    );
  const start = async () => {
    const lines = draft.arms
      .map(
        (a) =>
          `${a.key.toUpperCase()}: ${a.id} (${a.effort}, weight ${a.weight})`,
      )
      .join('\n');
    if (
      !window.confirm(
        `Start experiment ${draft.id}?\n\n${lines}\n\nEvery new study session on the UUAIS key gets an arm at random and keeps it. Sessions already under way are left alone. The side helper follows the arm${draft.roles.includes('side') ? '' : ' (off)'}. Arm models are added to the allowed models.`,
      )
    )
      return;
    setBusy(true);
    try {
      await onStart(draft);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <Input
        label="Experiment id"
        value={draft.id}
        onChange={(e) => setDraft((d) => ({ ...d, id: e.target.value.trim() }))}
        maxLength={64}
      />
      {draft.arms.map((arm, i) => (
        <div
          key={arm.key}
          className="grid gap-3 sm:grid-cols-[2rem_1fr_9rem_6rem] sm:items-end"
        >
          <span className="pb-2 text-base font-semibold">
            {arm.key.toUpperCase()}
          </span>
          <Input
            label="Model"
            value={arm.id}
            onChange={(e) => setArm(i, { id: e.target.value.trim() })}
          />
          <Select
            label="Effort"
            value={arm.effort}
            onChange={(e) => setArm(i, { effort: e.target.value as Effort })}
            options={EFFORTS.map((x) => ({ value: x, label: x }))}
          />
          <Input
            label="Weight"
            type="number"
            min={0.1}
            step={0.1}
            value={String(arm.weight)}
            onChange={(e) => setArm(i, { weight: Number(e.target.value) })}
          />
        </div>
      ))}
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          checked={draft.roles.includes('side')}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              roles: e.target.checked ? ['tutor', 'side'] : ['tutor'],
            }))
          }
        />
        The side helper follows the arm
      </label>
      <Button onClick={() => void start()} disabled={!valid || busy}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Start
        experiment
      </Button>
    </div>
  );
};

export const LearningExperimentCard: React.FC<{
  load: (path: string) => Promise<ExperimentReport>;
  isSuperAdmin: boolean;
  onEnd: () => Promise<void>;
  onStart: (draft: ExperimentDraft) => Promise<void>;
}> = ({ load, isSuperAdmin, onEnd, onStart }) => {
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
        `End experiment ${exp.id}? Every session goes back to the tutor model set under Models on its next turn.`,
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
          Every new study session gets a tutor setup at random, and students
          never see which one. The same model writes every lesson plan. Figures
          are per arm only; anything covering fewer than {k} students shows as
          &lt;{k}, and figures that can&apos;t be rebuilt from daily totals show
          as n/a.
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
        {report && !exp?.active && (
          <p className="text-sm text-muted-foreground">
            {exp ? 'This experiment has ended.' : 'No experiment is set.'}{' '}
            {isSuperAdmin
              ? 'Start one below to compare tutor setups.'
              : 'Only super admins can start one.'}
          </p>
        )}
        {report && !exp?.active && isSuperAdmin && (
          <StartForm
            onStart={async (draft) => {
              await onStart(draft);
              await fetchReport();
            }}
          />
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
