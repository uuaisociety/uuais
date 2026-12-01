import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from '@/lib/firebase-client';
import { rankReferrers, type ReferrerCount } from '@/lib/referrals';
import { matchProgramme } from '@/lib/uu-programmes';
import { listUsers } from './users';

export interface MemberAnalytics {
  totalUsers: number;
  marketingOptIn: number;
  partnerContactOptIn: number;
  analyticsOptIn: number;
  lookingForJob: number;
  newsletter: number;
  /** Members with a CV shared to partners (cvs/{uid} docs). */
  sharedCvs: number;
  heardOfUs: Record<string, number>;
  /**
   * Who referred members, most referrals first. Names are free text, so
   * spellings differing only in case or spacing count as one person.
   */
  referrers: ReferrerCount[];
  gender: Record<string, number>;
  studentStatus: Record<string, number>;
  /**
   * Members per listed programme. Free text typed before the list existed is
   * counted under the programme it unambiguously names (see matchProgramme).
   */
  programmes: Record<string, number>;
  /** Members whose programme is free text that names no listed programme. */
  unlistedProgrammes: number;
  monthlySignups: { month: string; count: number }[];
  /** Signups per local calendar day ("2026-11-23"), oldest first. */
  dailySignups: { date: string; count: number }[];
}

function getMonthKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getDayKey(iso: string): string {
  const d = new Date(iso);
  return `${getMonthKey(iso)}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function getMemberAnalytics(): Promise<MemberAnalytics> {
  const [users, cvCount] = await Promise.all([
    listUsers(),
    getCountFromServer(collection(db, 'cvs')),
  ]);

  let marketingOptIn = 0;
  let partnerContactOptIn = 0;
  let analyticsOptIn = 0;
  let lookingForJob = 0;
  let newsletter = 0;

  const heardOfUs: Record<string, number> = {};
  const gender: Record<string, number> = {};
  const studentStatus: Record<string, number> = {};
  const programmes: Record<string, number> = {};
  let unlistedProgrammes = 0;
  const monthlyMap: Record<string, number> = {};
  const dailyMap: Record<string, number> = {};

  for (const u of users) {
    if (u.marketingOptIn) marketingOptIn++;
    if (u.partnerContactOptIn) partnerContactOptIn++;
    if (u.analyticsOptIn) analyticsOptIn++;
    if (u.lookingForJob) lookingForJob++;
    if (u.newsletter) newsletter++;

    const how = u.heardOfUs?.trim();
    if (how) heardOfUs[how] = (heardOfUs[how] ?? 0) + 1;

    const g = u.gender?.trim();
    if (g) gender[g] = (gender[g] ?? 0) + 1;

    const ss = u.studentStatus?.trim();
    if (ss) studentStatus[ss] = (studentStatus[ss] ?? 0) + 1;

    if (u.program?.trim()) {
      const hit = matchProgramme(u.program)?.programme;
      if (hit) programmes[hit] = (programmes[hit] ?? 0) + 1;
      else unlistedProgrammes++;
    }

    if (u.createdAt) {
      const key = getMonthKey(u.createdAt);
      monthlyMap[key] = (monthlyMap[key] ?? 0) + 1;
      const day = getDayKey(u.createdAt);
      dailyMap[day] = (dailyMap[day] ?? 0) + 1;
    }
  }

  const monthlySignups = Object.entries(monthlyMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }));
  const dailySignups = Object.entries(dailyMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  const referrers = rankReferrers(users);

  return {
    totalUsers: users.length,
    marketingOptIn,
    partnerContactOptIn,
    analyticsOptIn,
    lookingForJob,
    newsletter,
    sharedCvs: cvCount.data().count,
    heardOfUs,
    referrers,
    gender,
    studentStatus,
    programmes,
    unlistedProgrammes,
    monthlySignups,
    dailySignups,
  };
}
