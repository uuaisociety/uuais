'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { FileCheck2, Loader2, RefreshCw, Save, Power } from 'lucide-react';
import { useAdmin } from '@/hooks/useAdmin';
import LearningExperimentCard, {
  type ExperimentDraft,
  type ExperimentReport,
} from './LearningExperimentCard';
import LearningFeedbackCard, {
  type LessonFeedback,
} from './LearningFeedbackCard';
import LearningQuestionsCard, {
  type QuestionCount,
} from './LearningQuestionsCard';
import LearningStudentsCard, {
  type StudentUsage,
} from './LearningStudentsCard';
import {
  auth,
  githubProvider,
  googleProvider,
  microsoftProvider,
  reauthenticateCurrentUser,
  refreshSessionCookie,
} from '@/lib/firebase-client';

type Effort = 'minimal' | 'low' | 'medium' | 'high';
type ModelSlot = { id: string; effort?: Effort; fallback?: string };
type Policy = {
  version: number;
  updatedAt: string;
  models: {
    tutor: ModelSlot;
    side: ModelSlot;
    background: ModelSlot;
    vision: ModelSlot;
    safety: ModelSlot & { mode?: string };
  };
  allowlist: string[];
  killSwitch: boolean;
  termsVersion: string;
  experiment?: { id: string; active: boolean; [key: string]: unknown };
  [key: string]: unknown;
};
type Active = {
  kind: string;
  source: string;
  period: string;
  users: number | null;
};
type CostPoint = {
  period: string;
  model: string;
  role: string;
  keySource: string;
  calls: number | null;
  costUsd: number | null;
};
type Stats = {
  suppressedTotals: boolean;
  kAnonymity: number;
  budget: {
    monthlyUsd: number;
    monthToDateUsd: number;
    usedPct: number | null;
    forecastMonthUsd: number | null;
  };
  activeUsers: Active[];
  signups: { period: string; n: number | null }[];
  cost: {
    series: CostPoint[];
    totalUsd: number | null;
    perSessionUsd: number | null;
    perActiveStudentDayUsd: number | null;
  } | null;
  cache: { hitRate: number | null } | null;
  latency: {
    p50Ms?: number | null;
    p95Ms?: number | null;
    ttftP50Ms?: number | null;
  } | null;
  rates: {
    errorRate: number | null;
    fallbackRate: number | null;
    quotaRate: number | null;
  } | null;
  usage: {
    calls: number | null;
    tutorCalls: number | null;
    chatsWithAiCalls: number | null;
    /** Missing from gateways older than the count. */
    questions?: QuestionCount[] | null;
  } | null;
};

const EFFORTS: Effort[] = ['minimal', 'low', 'medium', 'high'];
const usd = (n: number | null | undefined) =>
  n == null ? '—' : `$${n < 10 ? n.toFixed(2) : Math.round(n)}`;
const pct = (n: number | null | undefined) =>
  n == null ? '—' : `${Math.round(n * 100)}%`;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/admin/learning/${path}`, {
    cache: 'no-store',
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = (body as { error?: string }).error;
    if (code === 'reauth_required') throw new ReauthRequired();
    throw new Error(code ?? `Request failed (${res.status})`);
  }
  return body as T;
}

/** The gateway refuses setting changes unless the admin signed in within the last 15 minutes. */
class ReauthRequired extends Error {
  constructor() {
    super('reauth_required');
  }
}

const POPUP_PROVIDERS = {
  'google.com': googleProvider,
  'github.com': githubProvider,
  'microsoft.com': microsoftProvider,
} as const;

const Stat: React.FC<{ label: string; value: string; hint?: string }> = ({
  label,
  value,
  hint,
}) => (
  <div className="rounded-lg border border-border px-4 py-3">
    <div className="mono-meta text-muted-foreground">{label}</div>
    <div className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
      {value}
    </div>
    {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
  </div>
);

/** Cost per period as bars; the tallest bar sets the scale. */
const CostBars: React.FC<{ series: CostPoint[] }> = ({ series }) => {
  const totals = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of series)
      m.set(p.period, (m.get(p.period) ?? 0) + (p.costUsd ?? 0));
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [series]);
  if (!totals.length)
    return (
      <p className="text-sm text-muted-foreground">
        No AI usage in this range yet.
      </p>
    );
  const max = Math.max(...totals.map(([, v]) => v), 0.0001);
  return (
    <figure>
      <div
        className="flex h-36 items-end gap-1"
        role="img"
        aria-label={`AI cost per period, highest ${usd(max)}`}
      >
        {totals.map(([period, v]) => (
          <div key={period} className="group relative flex-1">
            <div
              className="rounded-sm bg-foreground/70 transition-colors group-hover:bg-primary"
              style={{ height: `${Math.max(2, (v / max) * 132)}px` }}
            />
            <span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-sm bg-card px-1.5 py-0.5 mono-meta shadow group-hover:block">
              {period} · {usd(v)}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between mono-meta text-muted-foreground">
        <span>{totals[0]![0]}</span>
        <span>{totals[totals.length - 1]![0]}</span>
      </figcaption>
    </figure>
  );
};

const LearningTab: React.FC = () => {
  const { isSuperAdmin } = useAdmin();
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [draft, setDraft] = useState<Policy | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>(
    'day',
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [refusals, setRefusals] = useState(0);
  const reauthPrompt = useRef<HTMLDivElement>(null);
  const [terms, setTerms] = useState('');
  const [termsMessage, setTermsMessage] = useState<string | null>(null);

  const failed = (e: unknown, fallback: string) => {
    if (e instanceof ReauthRequired) {
      setNeedsReauth(true);
      setRefusals((n) => n + 1);
    } else setError(e instanceof Error ? e.message : fallback);
  };

  // The prompt sits at the top of a long tab, so bring it to whoever pressed a
  // button further down, on every refused attempt.
  useEffect(() => {
    if (refusals)
      reauthPrompt.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
  }, [refusals]);

  const reauth = async () => {
    const user = auth.currentUser;
    const provider = user?.providerData
      .map((p) => POPUP_PROVIDERS[p.providerId as keyof typeof POPUP_PROVIDERS])
      .find(Boolean);
    if (!user || !provider) {
      setError('Sign out and sign in again, then retry the change.');
      setNeedsReauth(false);
      return;
    }
    try {
      await reauthenticateCurrentUser(user, provider);
      await refreshSessionCookie();
      setNeedsReauth(false);
      setMessage('Signed in again. Make the change once more.');
    } catch {
      setError('Sign-in was not completed.');
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, s] = await Promise.all([
        api<{ policy: Policy }>('policy'),
        api<Stats>(`stats?granularity=${granularity}`),
      ]);
      setPolicy(p.policy);
      setDraft(p.policy);
      setStats(s);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not reach the Learning System',
      );
    } finally {
      setLoading(false);
    }
  }, [granularity]);

  useEffect(() => {
    // Fetch-on-mount, as the other admin tabs do.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const latestActive = (kind: string) => {
    const rows = (stats?.activeUsers ?? [])
      .filter((a) => a.kind === kind)
      .sort((a, b) => b.period.localeCompare(a.period));
    const top = rows[0];
    return top
      ? top.users == null
        ? `<${stats?.kAnonymity ?? 5}`
        : String(top.users)
      : '0';
  };

  const setModel = (role: 'tutor' | 'background', patch: Partial<ModelSlot>) =>
    setDraft((d) =>
      d
        ? {
            ...d,
            models: { ...d.models, [role]: { ...d.models[role], ...patch } },
          }
        : d,
    );

  const dirty =
    JSON.stringify(policy?.models) !== JSON.stringify(draft?.models);

  const save = async () => {
    if (!draft || !policy) return;
    if (
      !window.confirm(
        'Change the Learning System models? Students get the new model on their next turn, and prompt caches start cold.',
      )
    )
      return;
    setSaving(true);
    setMessage(null);
    try {
      const editable: Record<string, unknown> = { ...draft };
      delete editable.version;
      delete editable.updatedAt;
      const r = await api<{ policy: Policy; cachesReset: boolean }>('policy', {
        method: 'PUT',
        body: JSON.stringify(editable),
      });
      setPolicy(r.policy);
      setDraft(r.policy);
      setMessage(
        r.cachesReset
          ? 'Saved. Prompt caches will warm up again over the next turns.'
          : 'Saved.',
      );
    } catch (e) {
      failed(e, 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const toggleKill = async () => {
    if (!policy) return;
    const next = !policy.killSwitch;
    if (
      !window.confirm(
        next
          ? 'Pause AI for every student now?'
          : 'Resume AI for every student?',
      )
    )
      return;
    try {
      await api('kill-switch', {
        method: 'POST',
        body: JSON.stringify({ enabled: next }),
      });
      await load();
    } catch (e) {
      failed(e, 'Could not change the kill switch');
    }
  };

  const loadExperiment = useCallback(
    (path: string) => api<ExperimentReport>(path),
    [],
  );
  const loadFeedback = useCallback(
    (path: string) => api<LessonFeedback>(path),
    [],
  );
  const loadStudents = useCallback(() => api<StudentUsage>('students'), []);
  const changeStudent = async (path: string, method: string, body?: object) => {
    try {
      await api(`students/${path}`, {
        method,
        body: body && JSON.stringify(body),
      });
      return true;
    } catch (e) {
      if (!(e instanceof ReauthRequired)) throw e;
      failed(e, '');
      return false;
    }
  };
  const endExperiment = async () => {
    if (!policy?.experiment) return;
    try {
      const editable: Record<string, unknown> = {
        ...policy,
        experiment: { ...policy.experiment, active: false },
      };
      delete editable.version;
      delete editable.updatedAt;
      const r = await api<{ policy: Policy }>('policy', {
        method: 'PUT',
        body: JSON.stringify(editable),
      });
      setPolicy(r.policy);
      setDraft(r.policy);
      setMessage(
        'Experiment ended. Every student is back on the tutor model above.',
      );
    } catch (e) {
      failed(e, 'Could not end the experiment');
    }
  };

  const startExperiment = async (experiment: ExperimentDraft) => {
    if (!policy) return;
    try {
      const editable: Record<string, unknown> = {
        ...policy,
        allowlist: [
          ...new Set([
            ...policy.allowlist,
            ...experiment.arms.map((a) => a.id),
          ]),
        ],
        experiment,
      };
      delete editable.version;
      delete editable.updatedAt;
      const r = await api<{ policy: Policy }>('policy', {
        method: 'PUT',
        body: JSON.stringify(editable),
      });
      setPolicy(r.policy);
      setDraft(r.policy);
      setMessage(`Experiment ${experiment.id} started.`);
    } catch (e) {
      failed(e, 'Could not start the experiment');
    }
  };

  const termsValid = /^[A-Za-z0-9._-]{1,50}$/.test(terms);
  const publishTerms = async () => {
    if (!policy || !termsValid || terms === policy.termsVersion) return;
    if (
      !window.confirm(
        `Publish terms version ${terms}? Every student is asked to read and accept the terms again on their next visit.`,
      )
    )
      return;
    setTermsMessage(null);
    try {
      await api('terms', {
        method: 'POST',
        body: JSON.stringify({ version: terms }),
      });
      setTerms('');
      await load();
      setTermsMessage(`Terms version ${terms} published.`);
    } catch (e) {
      failed(e, 'Could not publish the terms version');
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex items-center gap-2 py-12 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading the Learning
        System…
      </div>
    );
  }

  const modelOptions = (draft?.allowlist ?? []).map((id) => ({
    value: id,
    label: id,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Learning System
          </h2>
          <p className="mt-1 max-w-[62ch] text-sm text-muted-foreground">
            learn.uuais.com usage and AI settings. Figures are aggregate and
            hide groups smaller than {stats?.kAnonymity ?? 5} students, except
            the student list, which only super admins see. Nobody here can read
            students&apos; conversations, only what they choose to share as
            feedback.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label="Granularity"
            value={granularity}
            onChange={(e) =>
              setGranularity(e.target.value as typeof granularity)
            }
            options={[
              { value: 'day', label: 'Daily' },
              { value: 'week', label: 'Weekly' },
              { value: 'month', label: 'Monthly' },
            ]}
          />
          <Button
            variant="outline"
            onClick={() => void load()}
            aria-label="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-primary/40 px-3 py-2 text-sm text-foreground"
        >
          {error}
        </p>
      )}
      {needsReauth && (
        <div
          ref={reauthPrompt}
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary/40 px-3 py-2 text-sm text-foreground"
        >
          <span>
            Changing these settings needs a sign-in from the last 15 minutes.
          </span>
          <Button variant="outline" onClick={() => void reauth()}>
            Sign in again
          </Button>
        </div>
      )}
      {policy?.killSwitch && (
        <p
          role="status"
          className="rounded-md border border-primary/40 px-3 py-2 text-sm text-foreground"
        >
          AI is paused for every student (kill switch on).
        </p>
      )}

      {stats && (
        <section
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="Key figures"
        >
          <Stat label="Active today" value={latestActive('day')} />
          <Stat label="Active this week" value={latestActive('week')} />
          <Stat label="Active this month" value={latestActive('month')} />
          <Stat
            label="AI spend this month"
            value={usd(stats.budget.monthToDateUsd)}
            hint={`of ${usd(stats.budget.monthlyUsd)} · forecast ${usd(stats.budget.forecastMonthUsd)}`}
          />
        </section>
      )}

      {stats && (
        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                Cost over time
              </h3>
              <span className="mono-meta text-muted-foreground">
                total {usd(stats.cost?.totalUsd)} · per session{' '}
                {usd(stats.cost?.perSessionUsd)} · cache hits{' '}
                {pct(stats.cache?.hitRate)}
              </span>
            </div>
            {stats.suppressedTotals || !stats.cost ? (
              <p className="text-sm text-muted-foreground">
                Too few students in this range to show totals.
              </p>
            ) : (
              <CostBars series={stats.cost.series} />
            )}
            <div className="grid gap-3 sm:grid-cols-4">
              <Stat
                label="AI calls"
                value={
                  stats.usage?.calls == null ? '—' : String(stats.usage.calls)
                }
              />
              <Stat
                label="Sessions with AI"
                value={
                  stats.usage?.chatsWithAiCalls == null
                    ? '—'
                    : String(stats.usage.chatsWithAiCalls)
                }
              />
              <Stat
                label="Errors"
                value={pct(stats.rates?.errorRate)}
                hint={`fallback ${pct(stats.rates?.fallbackRate)}`}
              />
              <Stat label="Allowance hit" value={pct(stats.rates?.quotaRate)} />
            </div>
          </CardContent>
        </Card>
      )}

      {stats?.usage?.questions && (
        <LearningQuestionsCard
          questions={stats.usage.questions}
          kAnonymity={stats.kAnonymity}
        />
      )}

      {isSuperAdmin && (
        <LearningStudentsCard
          load={loadStudents}
          onReset={(uid) => changeStudent(`${uid}/reset-usage`, 'POST')}
          onTutor={(uid, tutor) =>
            changeStudent(`${uid}/tutor`, 'PUT', { tutor })
          }
        />
      )}

      {draft && (
        <Card>
          <CardContent className="space-y-5 p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                Models
              </h3>
              <span className="mono-meta text-muted-foreground">
                policy v{draft.version} ·{' '}
                {new Date(draft.updatedAt).toLocaleString('sv-SE')}
              </span>
            </div>
            {!isSuperAdmin && (
              <p className="text-sm text-muted-foreground">
                Only super admins can change models or pause AI.
              </p>
            )}
            <fieldset
              disabled={!isSuperAdmin || saving}
              className="grid gap-4 sm:grid-cols-3"
            >
              <Select
                label="Tutor model"
                value={draft.models.tutor.id}
                onChange={(e) => setModel('tutor', { id: e.target.value })}
                options={modelOptions}
              />
              <Select
                label="Tutor reasoning effort"
                value={draft.models.tutor.effort ?? 'medium'}
                onChange={(e) =>
                  setModel('tutor', { effort: e.target.value as Effort })
                }
                options={EFFORTS.map((x) => ({ value: x, label: x }))}
              />
              <Select
                label="Background model"
                value={draft.models.background.id}
                onChange={(e) => setModel('background', { id: e.target.value })}
                options={modelOptions}
              />
            </fieldset>
            <p className="text-xs text-muted-foreground">
              Only models that passed the Learning System eval are listed.
              Students cannot change these.
            </p>
            {isSuperAdmin && (
              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={() => void save()} disabled={!dirty || saving}>
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}{' '}
                  Save models
                </Button>
                <Button variant="outline" onClick={() => void toggleKill()}>
                  <Power className="mr-2 h-4 w-4" />{' '}
                  {policy?.killSwitch ? 'Resume AI' : 'Pause AI for everyone'}
                </Button>
                {message && (
                  <span role="status" className="text-sm text-muted-foreground">
                    {message}
                  </span>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {policy && (
        <LearningExperimentCard
          load={loadExperiment}
          isSuperAdmin={isSuperAdmin}
          onEnd={endExperiment}
          onStart={startExperiment}
        />
      )}

      {policy && <LearningFeedbackCard load={loadFeedback} />}

      {policy && (
        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                Terms
              </h3>
              <span className="mono-meta text-muted-foreground">
                current version {policy.termsVersion}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              The terms text ships with the gateway. After a change to it is
              deployed, publish a new version so every student accepts the new
              text on their next visit.
            </p>
            {isSuperAdmin ? (
              <div className="flex flex-wrap items-end gap-3">
                <Input
                  label="New terms version"
                  value={terms}
                  onChange={(e) => setTerms(e.target.value.trim())}
                  placeholder={new Date().toISOString().slice(0, 10)}
                  maxLength={50}
                  error={
                    terms && !termsValid
                      ? 'Letters, digits, dots, dashes and underscores only.'
                      : undefined
                  }
                />
                <Button
                  variant="outline"
                  onClick={() => void publishTerms()}
                  disabled={!termsValid || terms === policy.termsVersion}
                >
                  <FileCheck2 className="mr-2 h-4 w-4" /> Publish version
                </Button>
                {termsMessage && (
                  <span role="status" className="text-sm text-muted-foreground">
                    {termsMessage}
                  </span>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Only super admins can publish a terms version.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default LearningTab;
