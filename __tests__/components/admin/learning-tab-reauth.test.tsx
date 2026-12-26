import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import LearningTab from '@/components/pages/admin/tabs/LearningTab';
import {
  auth,
  googleProvider,
  reauthenticateCurrentUser,
  refreshSessionCookie,
} from '@/lib/firebase-client';

jest.mock('@/hooks/useAdmin', () => ({
  useAdmin: () => ({ isSuperAdmin: true }),
}));
jest.mock('@/lib/firebase-client', () => ({
  auth: { currentUser: { providerData: [{ providerId: 'google.com' }] } },
  googleProvider: { id: 'google' },
  githubProvider: { id: 'github' },
  microsoftProvider: { id: 'microsoft' },
  reauthenticateCurrentUser: jest.fn(async () => {}),
  refreshSessionCookie: jest.fn(async () => {}),
}));

const policy = {
  version: 1,
  updatedAt: '2026-12-26T10:00:00Z',
  models: {
    tutor: { id: 'a/one' },
    side: { id: 'a/one' },
    background: { id: 'a/one' },
    vision: { id: 'a/one' },
    safety: { id: 'a/one' },
  },
  allowlist: ['a/one'],
  killSwitch: false,
  termsVersion: '1',
};
const replies: Record<string, unknown> = {
  policy: { policy },
  stats: {
    suppressedTotals: false,
    kAnonymity: 5,
    budget: {
      monthlyUsd: 10,
      monthToDateUsd: 0,
      usedPct: 0,
      forecastMonthUsd: 0,
    },
    activeUsers: [],
    signups: [],
    cost: null,
    cache: null,
    latency: null,
    rates: null,
    usage: null,
  },
  experiment: {
    experiment: null,
    kAnonymity: 5,
    range: { from: '2026-12-01', to: '2026-12-26' },
  },
  'lesson-feedback': { retentionDays: 180, models: [], entries: [] },
  students: {
    weekStart: '2026-12-21T00:00:00.000Z',
    days: 30,
    drawing: true,
    tutors: [],
    students: [],
  },
};

describe('LearningTab', () => {
  it('brings the sign-in prompt into view each time a change is refused, then lets it through', async () => {
    const scroll = jest.fn();
    Element.prototype.scrollIntoView = scroll;
    window.confirm = () => true;
    let signedIn = false;
    const writes: string[] = [];
    global.fetch = jest.fn(async (url: string, init?: RequestInit) => {
      const path = url.replace('/api/admin/learning/', '').split('?')[0]!;
      if (init?.method === 'PUT') writes.push(String(init.body));
      const refused = init?.method === 'PUT' && !signedIn;
      return {
        ok: !refused,
        status: refused ? 401 : 200,
        json: async () =>
          refused
            ? { error: 'reauth_required', maxAgeSeconds: 900 }
            : replies[path],
      };
    }) as unknown as typeof fetch;
    jest.mocked(refreshSessionCookie).mockImplementation(async () => {
      signedIn = true;
    });

    render(<LearningTab />);
    const start = await screen.findByRole('button', {
      name: /start experiment/i,
    });
    fireEvent.click(start);
    const signIn = await screen.findByRole('button', { name: 'Sign in again' });
    await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1));
    expect(scroll.mock.contexts[0]).toContainElement(signIn);
    await waitFor(() => expect(start).toBeEnabled());
    fireEvent.click(start);
    await waitFor(() => expect(scroll).toHaveBeenCalledTimes(2));

    fireEvent.click(signIn);
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Sign in again' }),
      ).toBeNull(),
    );
    expect(reauthenticateCurrentUser).toHaveBeenCalledWith(
      auth.currentUser,
      googleProvider,
    );
    fireEvent.click(screen.getByRole('button', { name: /start experiment/i }));
    expect(
      await screen.findByText(/^Experiment .+ started\.$/),
    ).toBeInTheDocument();
    expect(writes).toHaveLength(3);
  });
});
