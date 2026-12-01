import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import AnalyticsMembersTab from '@/components/pages/admin/tabs/analytics/AnalyticsMembersTab';
import type { MemberAnalytics } from '@/lib/firestore/member-analytics';

const analytics = (
  programmes: Record<string, number>,
  unlistedProgrammes = 0,
): MemberAnalytics => ({
  totalUsers: 40,
  marketingOptIn: 0,
  partnerContactOptIn: 0,
  analyticsOptIn: 0,
  lookingForJob: 0,
  newsletter: 0,
  sharedCvs: 0,
  heardOfUs: {},
  referrers: [],
  gender: {},
  studentStatus: {},
  programmes,
  unlistedProgrammes,
  monthlySignups: [],
  dailySignups: [],
});

const card = () =>
  screen.getByRole('heading', { name: 'Programmes' }).closest('div.p-5')!;

describe('Members analytics: programmes', () => {
  it('lists each slice with its count and share, and counts unlisted values apart', () => {
    render(
      <AnalyticsMembersTab
        memberAnalytics={analytics(
          { 'MSc in Computer Science': 3, 'BSc in Mathematics': 1 },
          2,
        )}
        events={[]}
      />,
    );
    const c = within(card() as HTMLElement);
    expect(
      c.getByText('4 answered · 2 programmes · 2 not on the list'),
    ).toBeInTheDocument();
    expect(
      c.getByTitle('MSc in Computer Science: 3 (75%)'),
    ).toBeInTheDocument();
    expect(c.getByTitle('BSc in Mathematics: 1 (25%)')).toBeInTheDocument();
    expect(c.queryByText(/Show all/)).not.toBeInTheDocument();
  });

  it('folds past six programmes into one slice, and lists them all on request', () => {
    const programmes = Object.fromEntries(
      Array.from({ length: 8 }, (_, i) => [`Programme ${i + 1}`, 8 - i]),
    );
    render(
      <AnalyticsMembersTab
        memberAnalytics={analytics(programmes)}
        events={[]}
      />,
    );
    const c = within(card() as HTMLElement);
    // The donut's legend: top five, then 3 + 2 + 1 folded.
    const legend = within(c.getAllByRole('list')[0]);
    expect(legend.getAllByRole('listitem')).toHaveLength(6);
    expect(legend.getByTitle('Programme 5: 4 (11%)')).toBeInTheDocument();
    expect(
      legend.getByTitle('All other programmes: 6 (17%)'),
    ).toBeInTheDocument();
    expect(legend.queryByTitle(/^Programme 6:/)).not.toBeInTheDocument();
    fireEvent.click(c.getByText('Show all 8 programmes'));
    expect(c.getByTitle(/^Programme 8:/)).toBeVisible();
  });

  it('says so when nobody has given a programme', () => {
    render(<AnalyticsMembersTab memberAnalytics={analytics({})} events={[]} />);
    expect(
      within(card() as HTMLElement).getByText('No answers yet'),
    ).toBeInTheDocument();
  });
});
