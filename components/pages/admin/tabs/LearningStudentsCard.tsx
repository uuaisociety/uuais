'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Loader2, Search } from 'lucide-react';

type Student = {
  uid: string;
  name: string | null;
  email: string | null;
  ownKey: boolean;
  tutor: string | null;
  weekUsd: number | null;
  limitUsd: number | null;
  monthUsd: number | null;
  models: { model: string; share: number }[] | null;
};
export type StudentUsage = {
  weekStart: string;
  days: number;
  tutors: { key: string; name: string; id: string }[];
  /** An experiment is running, so students without a chosen tutor get a random one. */
  drawing: boolean;
  students: Student[];
};

const usd = (n: number) => `$${n.toFixed(2)}`;
const label = (s: Student) => s.name ?? s.email ?? `Account ${s.uid}`;

/** Use of the UUAIS allowance, one student at a time. Only superadmins get this card. */
export const LearningStudentsCard: React.FC<{
  load: () => Promise<StudentUsage>;
  /** Both resolve to false when the tab asks for a new sign-in instead. */
  onReset: (uid: string) => Promise<boolean>;
  onTutor: (uid: string, tutor: string | null) => Promise<boolean>;
}> = ({ load, onReset, onTutor }) => {
  const [data, setData] = useState<StudentUsage | null>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setData(await load());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load students');
    }
  }, [load]);

  useEffect(() => {
    // Fetch-on-mount, as the rest of the tab does.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const usual = data?.drawing ? 'Random' : 'Default';
  const tutorName = (key: string | null) =>
    data?.tutors.find((t) => t.key === key)?.name ?? usual;
  const modelName = (id: string) =>
    data?.tutors.find((t) => t.id === id)?.name ?? id;

  const change = async (
    s: Student,
    question: string,
    apply: () => Promise<boolean>,
    done: string,
  ) => {
    if (!window.confirm(question)) return;
    setBusy(s.uid);
    setMessage(null);
    try {
      if (await apply()) {
        setMessage(done);
        await refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change the student');
    } finally {
      setBusy(null);
    }
  };

  const reset = (s: Student) =>
    change(
      s,
      `Reset this week's allowance for ${label(s)}? They start again from $0 with their next message. What they already used still counts towards the budget.`,
      () => onReset(s.uid),
      `${label(s)} starts again from $0 with their next message.`,
    );
  const setTutor = (s: Student, tutor: string | null) =>
    change(
      s,
      tutor
        ? `Use ${tutorName(tutor)} for ${label(s)}? It applies from their next message, and those messages no longer count in the model experiment.`
        : `Put ${label(s)} back on the usual tutor? It applies from their next message.`,
      () => onTutor(s.uid, tutor),
      `${label(s)} now has: ${tutorName(tutor)}.`,
    );

  const needle = search.trim().toLowerCase();
  const shown = (data?.students ?? []).filter((s) =>
    `${s.name ?? ''} ${s.email ?? ''}`.toLowerCase().includes(needle),
  );

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">
            Students
          </h3>
          <Input
            type="search"
            aria-label="Search students"
            placeholder="Name or email"
            startIcon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          Usage on the UUAIS allowance, highest first. The week starts on
          Monday. No conversations, courses or ratings are shown here. Only
          super admins see this list.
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
        {message && (
          <p role="status" className="text-sm text-muted-foreground">
            {message}
          </p>
        )}
        {data && !shown.length && (
          <p className="text-sm text-muted-foreground">
            {needle ? 'No student matches the search.' : 'No students yet.'}
          </p>
        )}
        {!!shown.length && data && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] border-collapse text-sm tabular-nums">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Student</th>
                  <th className="py-2 pr-4 font-medium">This week</th>
                  <th className="py-2 pr-4 font-medium">{data.days} days</th>
                  <th className="py-2 pr-4 font-medium">Models used</th>
                  <th className="py-2 pr-4 font-medium">Tutor</th>
                  <th className="py-2 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => {
                  const limit = s.limitUsd ?? 0;
                  const used = limit
                    ? Math.min(100, ((s.weekUsd ?? 0) / limit) * 100)
                    : 0;
                  return (
                    <tr
                      key={s.uid}
                      className="border-b border-border/60 align-top"
                    >
                      <th
                        scope="row"
                        className="max-w-[16rem] break-words py-3 pr-4 text-left font-normal text-foreground"
                      >
                        {label(s)}
                        {s.name && s.email && (
                          <span className="block text-xs text-muted-foreground">
                            {s.email}
                          </span>
                        )}
                      </th>
                      <td className="py-3 pr-4 text-foreground">
                        {s.ownKey ? (
                          <span className="text-muted-foreground">
                            Uses their own key
                          </span>
                        ) : (
                          <>
                            {usd(s.weekUsd ?? 0)}
                            {limit > 0 && (
                              <>
                                <span className="text-muted-foreground">
                                  {' '}
                                  of {usd(limit)}
                                </span>
                                <span
                                  aria-hidden
                                  className="mt-1.5 block h-1.5 w-28 overflow-hidden rounded-sm bg-border"
                                >
                                  <span
                                    className={`block h-full ${used >= 100 ? 'bg-primary' : 'bg-foreground/70'}`}
                                    style={{ width: `${used}%` }}
                                  />
                                </span>
                              </>
                            )}
                          </>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-foreground">
                        {s.monthUsd == null ? '—' : usd(s.monthUsd)}
                      </td>
                      <td className="py-3 pr-4 text-foreground">
                        {s.models?.length ? (
                          <ul>
                            {s.models.map((m) => (
                              <li key={m.model}>
                                {modelName(m.model)}{' '}
                                <span className="text-muted-foreground">
                                  {Math.round(m.share * 100)}%
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <Select
                          aria-label={`Tutor for ${label(s)}`}
                          value={s.tutor ?? ''}
                          disabled={busy !== null}
                          onChange={(e) =>
                            void setTutor(s, e.target.value || null)
                          }
                          options={[
                            { value: '', label: usual },
                            ...data.tutors.map((t) => ({
                              value: t.key,
                              label: t.name,
                            })),
                          ]}
                        />
                      </td>
                      <td className="py-3 text-right">
                        {!s.ownKey && (
                          <Button
                            variant="outline"
                            aria-label={`Reset week for ${label(s)}`}
                            disabled={busy !== null || s.limitUsd == null}
                            onClick={() => void reset(s)}
                          >
                            {busy === s.uid && (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Reset week
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default LearningStudentsCard;
