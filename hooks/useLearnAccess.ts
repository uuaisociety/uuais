'use client';

import { useEffect, useState } from 'react';

const KEY = 'uuais.learnAccess';

/** The account last found to have access in this tab, so a reload shows the link at once. */
const remembered = (): string | null => {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};

const requestAccess = async (): Promise<boolean> => {
  let res = await fetch('/api/learn/access');
  if (res.status === 401) {
    // Right after sign-in the session cookie may not exist yet.
    const { refreshSessionCookie } = await import('@/lib/firebase-client');
    await refreshSessionCookie();
    res = await fetch('/api/learn/access');
  }
  if (!res.ok) return false;
  return ((await res.json()) as { access?: unknown }).access === true;
};

/** Whether this finished member may use learn.uuais.com. False until known. */
export function useLearnAccess(uid: string | undefined): boolean {
  const [allowedUid, setAllowedUid] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    void (async () => {
      let access = remembered() === uid;
      if (!access) {
        try {
          access = await requestAccess();
          if (access) window.sessionStorage.setItem(KEY, uid);
        } catch {
          /* offline or storage blocked: at worst the link is missing until the next load */
        }
      }
      if (!cancelled) setAllowedUid(access ? uid : null);
    })();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  return uid !== undefined && allowedUid === uid;
}
