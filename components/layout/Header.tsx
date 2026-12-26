'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAdmin } from '@/hooks/useAdmin';
import { useLearnAccess } from '@/hooks/useLearnAccess';
import { useEffect, useState, useRef, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/Button';
import { loginUrl } from '@/lib/login-redirect';
import { useOpenCampaigns } from '@/lib/firestore/useOpenCampaigns';
import { useGuessContest } from '@/lib/firestore/useGuessContest';
import { PARTNERS_PAGE_PUBLIC } from '@/lib/feature-flags';
import { APPLY_STATE_KEY } from '@/lib/pre-paint-script';

// Desktop top level. The wordmark already goes home, so Home only earns a slot
// in the mobile list, where a vertical menu has room for it.
const navigation = [
  { name: 'Events', href: '/events' },
  //{ name: 'Blog', href: '/blog', badge: 'Beta' },
  { name: 'About', href: '/about' },
  ...(PARTNERS_PAGE_PUBLIC ? [{ name: 'Partners', href: '/partners' }] : []),
];

// What members do here, grouped: their work and their opportunities.
const communityLinks = [
  { href: '/showcase', label: 'Member Showcase' },
  { href: '/careers', label: 'Job board' },
];

// The course navigator ships after the programme map, so its entry points stay with
// the board until then.
const projectLinks = [
  { href: '/projects', label: 'All projects' },
  { href: 'https://learn.uuais.com', label: 'Learn', learnOnly: true },
  { href: '/programs', label: 'Programme map', badge: 'Beta' },
  { href: '/explore', label: 'Course navigator', adminOnly: true },
  { href: '/my-courses', label: 'My favourites', adminOnly: true },
];

const noopSubscribe = () => () => {};

const BetaBadge: React.FC = () => (
  <span className="ml-1.5 inline-flex items-center font-mono uppercase tracking-[0.1em] text-[0.625rem] leading-none rounded-sm px-1.5 py-[3px] border border-border bg-chart-4/15 text-[#0f7a55] dark:bg-chart-4/20 dark:text-chart-4">
    Beta
  </span>
);

export const Header: React.FC = () => {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isCommunityOpen, setIsCommunityOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const projectsRef = useRef<HTMLDivElement>(null);
  const communityRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileButtonRef = useRef<HTMLButtonElement>(null);
  const { user, isAdmin, cached, profile, logout } = useAdmin();
  // Only finished members can have access, so nobody else asks the server.
  const hasLearnAccess = useLearnAccess(
    profile?.isMember && profile.privacyAcceptedAt ? user?.uid : undefined,
  );
  const visibleProjectLinks = projectLinks.filter(
    (link) =>
      (!link.adminOnly || isAdmin) && (!link.learnOnly || hasLearnAccess),
  );

  // Close the menus on navigation rather than letting them hang over the new page.
  // Done during render (state adjustment when a prop changes) instead of an effect.
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setIsMenuOpen(false);
    setIsProjectsOpen(false);
    setIsCommunityOpen(false);
  }

  // Apply only shows while a campaign is open. Until campaigns load it stays
  // rendered but hidden by CSS, unless the last visit saw one open (the
  // pre-paint script sets data-apply="open"), so it never flashes in and out.
  const { campaigns, loaded: campaignsLoaded } = useOpenCampaigns({
    includeDrafts: isAdmin,
  });
  const hasOpenCampaign = campaigns.some((c) => c.status === 'open');
  // Admins get Apply for a draft too, marked as a draft preview.
  const applyIsDraft =
    isAdmin && !hasOpenCampaign && campaigns.some((c) => c.status === 'draft');
  const showApply = !campaignsLoaded || hasOpenCampaign || applyIsDraft;
  const applyLabel = applyIsDraft ? (
    <>
      Apply
      <span className="ml-1.5 rounded-sm bg-chart-3/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-chart-3">
        Draft
      </span>
    </>
  ) : (
    'Apply'
  );
  const applyDraftClass = applyIsDraft
    ? 'border-dashed border-chart-3 hover:border-chart-3 hover:bg-chart-3/10'
    : '';
  // Whether Apply was already on screen before campaigns loaded; if not, it
  // fades in when a campaign turns out to be open instead of popping in.
  const [applyShownEarly] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-apply') === 'open',
  );

  // False only while hydrating the server HTML, which cannot know who is signed in.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  // The pre-paint script laid the header out from the cached identity
  // (data-auth); React has it from here on.
  useEffect(() => {
    document.documentElement.removeAttribute('data-auth');
  }, []);

  // Remember whether a campaign was open, so the next load can show Apply from
  // the first paint instead of fading it in once this resolves.
  useEffect(() => {
    if (!campaignsLoaded) return;
    try {
      window.localStorage.setItem(
        APPLY_STATE_KEY,
        hasOpenCampaign ? 'open' : 'closed',
      );
    } catch {
      /* storage blocked — Apply just fades in on the next load */
    }
    document.documentElement.removeAttribute('data-apply');
  }, [campaignsLoaded, hasOpenCampaign]);

  // The fair guessing game sits in the top level only while an admin has it open.
  const { contest } = useGuessContest();
  const topNavigation: { name: string; href: string; badge?: string }[] =
    contest?.open
      ? [...navigation, { name: 'Guess', href: '/guess' }]
      : navigation;
  const mobileNavigation = [{ name: 'Home', href: '/' }, ...topNavigation];

  // Rendered from the persisted identity so the name survives a reload instead
  // of blanking while Firebase re-resolves the session.
  const identity = user
    ? {
        name: cached?.name || user.displayName || user.email,
        showAdmin: isAdmin,
      }
    : cached
      ? { name: cached.name || cached.email, showAdmin: cached.isAdmin }
      : null;

  const isActive = (path: string) => pathname === path;

  useEffect(() => {
    if (!isProjectsOpen && !isCommunityOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isProjectsOpen &&
        !projectsRef.current?.contains(event.target as Node)
      )
        setIsProjectsOpen(false);
      if (
        isCommunityOpen &&
        !communityRef.current?.contains(event.target as Node)
      )
        setIsCommunityOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProjectsOpen, isCommunityOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsCommunityOpen(false);
        setIsProjectsOpen(false);
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        mobileButtonRef.current?.contains(target) ||
        mobileMenuRef.current?.contains(target)
      )
        return;
      setIsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  const navLinkClass = (active: boolean) =>
    `relative px-3 py-1.5 rounded-sm text-[0.8125rem] font-medium tracking-[-0.01em] transition-colors duration-300 ${
      active
        ? 'text-current bg-current/[0.12]'
        : 'text-current/60 hover:text-current hover:bg-current/[0.07]'
    }`;

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 glass-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Equal-width side columns keep the nav centred, so the identity and
              Apply resolving on the right never push it sideways. No wrapping:
              a squeezed column must keep its width, not break the wordmark. */}
          <div className="h-14 flex items-center justify-between gap-2 whitespace-nowrap">
            {/* Wordmark */}
            <div className="flex flex-1 basis-0">
              <Link
                href="/"
                aria-label="UU AI Society"
                className="flex items-center gap-2 pl-1 shrink-0 group"
              >
                <Image
                  src="/images/logo-highdef.png"
                  alt=""
                  width={40}
                  height={40}
                  className="h-8 w-8"
                  priority
                />
                <span className="hidden sm:block text-[0.9375rem] font-semibold tracking-[-0.03em] transition-colors duration-300">
                  UU AI Society
                </span>
              </Link>
            </div>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-0.5">
              {topNavigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  prefetch
                  className={navLinkClass(isActive(item.href))}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                >
                  {item.name}
                  {item.badge && <BetaBadge />}
                </Link>
              ))}

              <div className="relative" ref={communityRef}>
                <button
                  onClick={() => setIsCommunityOpen((v) => !v)}
                  aria-expanded={isCommunityOpen}
                  aria-haspopup="true"
                  className={`${navLinkClass(communityLinks.some((l) => isActive(l.href)))} inline-flex items-center gap-1 cursor-pointer transition-colors duration-300`}
                >
                  Community
                  <ChevronDown
                    className={`h-3 w-3 transition-transform duration-300 ${isCommunityOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isCommunityOpen && (
                  <div className="glass-pop absolute left-0 mt-2 w-52 rounded-md p-1.5 animate-rise">
                    {communityLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setIsCommunityOpen(false)}
                        aria-current={isActive(link.href) ? 'page' : undefined}
                        className={`block px-3 py-2 rounded-sm text-[0.8125rem] transition-colors duration-300 ${
                          isActive(link.href)
                            ? 'text-current bg-current/[0.12]'
                            : 'text-current/70 hover:text-current hover:bg-current/[0.09]'
                        }`}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative" ref={projectsRef}>
                <button
                  onClick={() => setIsProjectsOpen((v) => !v)}
                  aria-expanded={isProjectsOpen}
                  aria-haspopup="true"
                  className={`${navLinkClass(pathname.startsWith('/projects') || pathname.startsWith('/explore'))} inline-flex items-center gap-1 cursor-pointer transition-colors duration-300`}
                >
                  Projects
                  <ChevronDown
                    className={`h-3 w-3 transition-transform duration-300 ${isProjectsOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isProjectsOpen && (
                  <div className="glass-pop absolute left-0 mt-2 w-52 rounded-md p-1.5 animate-rise">
                    {visibleProjectLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="block px-3 py-2 rounded-sm text-[0.8125rem] text-current/70 hover:text-current hover:bg-current/[0.09] transition-colors duration-300"
                      >
                        {link.label}
                        {link.badge && <BetaBadge />}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {(identity?.showAdmin || !hydrated) && (
                <Link
                  href="/admin"
                  data-header-admin={hydrated ? undefined : ''}
                  className={navLinkClass(isActive('/admin'))}
                >
                  Admin
                </Link>
              )}
            </nav>

            {/* Right cluster */}
            <div className="flex flex-1 basis-0 justify-end items-center gap-1 sm:gap-1.5">
              {/* Room for the longest signed-in state (140px name + Sign out). The
                  name gives way first when space is tight, so it never adds to the
                  cluster's minimum width and never pushes the nav when it loads. */}
              <div className="hidden md:flex basis-[15.25rem] min-w-0 justify-end items-center gap-1">
                {identity ? (
                  <>
                    <Link
                      href="/account"
                      className={`w-0 basis-[max-content] min-w-0 max-w-[140px] truncate px-3 py-1.5 rounded-sm mono-meta text-current/70 hover:text-current hover:bg-current/[0.07] transition-colors ${isActive('/account') ? 'bg-current/[0.12]' : ''}`}
                      title={identity.name ?? undefined}
                    >
                      {identity.name}
                    </Link>
                    <button
                      onClick={() => logout()}
                      className="shrink-0 px-3 py-1.5 rounded-sm mono-label text-current/60 hover:text-current transition-colors cursor-pointer"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <span
                    className="contents"
                    data-header-anon={hydrated ? undefined : ''}
                  >
                    <Link
                      href="/join"
                      className="shrink-0 px-3 py-1.5 rounded-sm mono-label text-current/70 hover:text-current hover:bg-current/[0.07] transition-colors"
                    >
                      Join
                    </Link>
                    <Link
                      href={loginUrl(pathname)}
                      className="shrink-0 px-3 py-1.5 rounded-sm mono-label text-current/70 hover:text-current hover:bg-current/[0.07] transition-colors"
                    >
                      Sign in
                    </Link>
                  </span>
                )}
              </div>

              <ThemeToggle className="shrink-0 text-current/60 hover:text-current hover:bg-current/[0.09]" />

              {showApply && (
                <Button
                  asChild
                  variant={applyIsDraft ? 'outline' : 'cta'}
                  size="sm"
                  className={`hidden sm:inline-flex shrink-0 ${applyDraftClass} ${campaignsLoaded && !applyShownEarly ? 'animate-in fade-in duration-300' : ''}`}
                  data-header-apply={campaignsLoaded ? undefined : ''}
                >
                  <Link
                    href="/apply/team"
                    aria-label={
                      applyIsDraft
                        ? 'Apply (draft preview, admins only)'
                        : undefined
                    }
                    title={
                      applyIsDraft
                        ? 'Draft campaign, only visible to admins'
                        : undefined
                    }
                  >
                    {applyLabel}
                  </Link>
                </Button>
              )}

              <button
                ref={mobileButtonRef}
                onClick={() => setIsMenuOpen((v) => !v)}
                className="lg:hidden size-11 shrink-0 grid place-items-center rounded-sm text-current/70 hover:text-current hover:bg-current/[0.09] transition-colors cursor-pointer"
                aria-expanded={isMenuOpen}
                aria-controls="mobile-menu"
              >
                <span className="sr-only">Open main menu</span>
                {isMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile menu */}
          <div
            ref={mobileMenuRef}
            id="mobile-menu"
            inert={!isMenuOpen}
            className={`lg:hidden overflow-x-hidden overflow-y-auto origin-top transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              isMenuOpen
                ? 'max-h-[80vh] opacity-100'
                : 'max-h-0 opacity-0 pointer-events-none'
            }`}
          >
            <div className="py-2 border-t border-current/10">
              {mobileNavigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  prefetch
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={`block px-3.5 py-2.5 rounded-sm text-sm font-medium transition-colors ${
                    isActive(item.href)
                      ? 'text-current bg-current/[0.12]'
                      : 'text-current/65 hover:text-current hover:bg-current/[0.07]'
                  }`}
                >
                  {item.name}
                  {item.badge && <BetaBadge />}
                </Link>
              ))}

              <p className="px-3.5 pt-3 pb-1 mono-label text-current/45">
                Community
              </p>
              {communityLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMenuOpen(false)}
                  aria-current={isActive(link.href) ? 'page' : undefined}
                  className={`block px-3.5 py-2.5 rounded-sm text-sm font-medium transition-colors ${
                    isActive(link.href)
                      ? 'text-current bg-current/[0.12]'
                      : 'text-current/65 hover:text-current hover:bg-current/[0.07]'
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              <div className="my-1.5 h-px bg-current/10" />
              {visibleProjectLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMenuOpen(false)}
                  className="block px-3.5 py-2.5 rounded-sm text-sm text-current/65 hover:text-current hover:bg-current/[0.07] transition-colors"
                >
                  {link.label}
                  {link.badge && <BetaBadge />}
                </Link>
              ))}

              {identity?.showAdmin && (
                <Link
                  href="/admin"
                  className="block px-3.5 py-2.5 rounded-sm text-sm text-current/65 hover:text-current hover:bg-current/[0.07] transition-colors"
                >
                  Admin
                </Link>
              )}

              <div className="my-1.5 h-px bg-current/10" />
              {identity ? (
                <>
                  <Link
                    href="/account"
                    className="block px-3.5 py-2.5 rounded-sm mono-meta text-current/65 hover:text-current transition-colors"
                  >
                    {identity.name}
                  </Link>
                  <button
                    onClick={() => logout()}
                    className="w-full text-left px-3.5 py-2.5 rounded-sm mono-label text-current/60 hover:text-current transition-colors cursor-pointer"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <div className="flex gap-2 px-1.5 py-1.5">
                  <Link
                    href={loginUrl(pathname)}
                    className="flex-1 text-center px-3 py-2 rounded-sm mono-label text-current/65 border border-current/10 hover:bg-current/[0.07] transition-colors"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/join"
                    className="flex-1 text-center px-3 py-2 rounded-sm mono-label text-current/65 border border-current/10 hover:bg-current/[0.07] transition-colors"
                  >
                    Join
                  </Link>
                </div>
              )}

              {showApply && (
                <Button
                  asChild
                  variant={applyIsDraft ? 'outline' : 'cta'}
                  fullWidth
                  className={`sm:hidden mt-1.5 ${applyDraftClass}`}
                >
                  <Link
                    href="/apply/team"
                    aria-label={
                      applyIsDraft
                        ? 'Apply (draft preview, admins only)'
                        : undefined
                    }
                  >
                    {applyLabel}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Spacer for the fixed header — constant, so page chrome never shifts */}
      <div className="h-14" aria-hidden />
    </>
  );
};
