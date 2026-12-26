import { render, screen, fireEvent } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { Header } from '@/components/layout/Header';
import { APPLY_STATE_KEY } from '@/lib/pre-paint-script';

jest.mock('@/components/ui/ThemeToggle', () => ({
  ThemeToggle: () => <div data-testid="theme-toggle" />,
}));

const mockUseAdmin = jest.fn();
jest.mock('@/hooks/useAdmin', () => ({
  useAdmin: () => mockUseAdmin(),
}));

const mockUseOpenCampaigns = jest.fn();
jest.mock('@/lib/firestore/useOpenCampaigns', () => ({
  useOpenCampaigns: () => mockUseOpenCampaigns(),
}));

const mockUseGuessContest = jest.fn();
jest.mock('@/lib/firestore/useGuessContest', () => ({
  useGuessContest: () => mockUseGuessContest(),
}));

const mockUseLearnAccess = jest.fn();
jest.mock('@/hooks/useLearnAccess', () => ({
  useLearnAccess: (uid?: string) => mockUseLearnAccess(uid),
}));

const g = global as { __mockPathname?: string };

function mockAdminState(overrides: Record<string, unknown> = {}) {
  mockUseAdmin.mockReturnValue({
    user: null,
    loading: false,
    isAdmin: false,
    isSuperAdmin: false,
    claims: null,
    profile: null,
    cached: null,
    signInWithGoogle: jest.fn(),
    logout: jest.fn(),
    ...overrides,
  });
}

describe('Header', () => {
  beforeEach(() => {
    g.__mockPathname = '/events';
    mockAdminState();
    mockUseLearnAccess.mockReturnValue(false);
    global.__setAppState?.(null);
    mockUseOpenCampaigns.mockReturnValue({ campaigns: [], loaded: false });
    mockUseGuessContest.mockReturnValue({ contest: null, loaded: false });
  });

  describe('guessing game link', () => {
    it('is hidden while the game is closed', () => {
      mockUseGuessContest.mockReturnValue({
        contest: { item: 'candy', open: false },
        loaded: true,
      });
      render(<Header />);
      expect(screen.queryByText('Guess')).not.toBeInTheDocument();
    });

    it('shows in desktop and mobile nav while the game is open', () => {
      mockUseGuessContest.mockReturnValue({
        contest: { item: 'candy', open: true },
        loaded: true,
      });
      render(<Header />);
      const links = screen.getAllByRole('link', { name: 'Guess' });
      expect(links.length).toBe(2);
      links.forEach((link) => expect(link).toHaveAttribute('href', '/guess'));
    });
  });

  describe('navigation links', () => {
    it('renders the top-level links in desktop and mobile nav', () => {
      render(<Header />);
      expect(screen.getAllByText('Events').length).toBe(2);
      expect(screen.getAllByText('About').length).toBe(2);
      // Blog was taken out of the nav; the /blog page itself still exists.
      expect(screen.queryByText('Blog')).not.toBeInTheDocument();
    });

    it('keeps Home in the mobile menu only — the wordmark covers it on desktop', () => {
      render(<Header />);
      expect(screen.getAllByText('Home').length).toBe(1);
      expect(
        screen.getByRole('link', { name: 'UU AI Society' }),
      ).toHaveAttribute('href', '/');
    });

    it('groups the job board under Community rather than the top level', () => {
      render(<Header />);
      // Mobile lists it under the Community group; desktop only after opening.
      expect(screen.getAllByText('Job board').length).toBe(1);
      fireEvent.click(screen.getByRole('button', { name: 'Community' }));
      expect(screen.getAllByText('Job board').length).toBe(2);
      expect(
        screen.getAllByRole('link', { name: 'Job board' })[0],
      ).toHaveAttribute('href', '/careers');
    });

    it('marks the programme map with a Beta badge', () => {
      render(<Header />);
      // The mobile menu always lists the project links; the desktop dropdown needs opening.
      fireEvent.click(screen.getAllByText('Projects')[0]);
      const mapLinks = screen.getAllByRole('link', { name: /Programme map/i });
      expect(mapLinks.length).toBe(2);
      mapLinks.forEach((link) => {
        expect(link).toHaveAttribute('href', '/programs');
        expect(link.textContent).toContain('Beta');
      });
    });

    it('renders Apply as a distinct CTA in desktop and mobile nav', () => {
      render(<Header />);
      const applyLinks = screen.getAllByRole('link', { name: 'Apply' });
      expect(applyLinks.length).toBe(2);
      applyLinks.forEach((link) =>
        expect(link).toHaveAttribute('href', '/apply/team'),
      );
      // CTA uses a solid background to stand out from regular nav links
      expect(applyLinks[0].className).toMatch(/bg-primary/);
    });

    it('renders register and login links when not authenticated', () => {
      render(<Header />);
      expect(screen.getAllByText('Join').length).toBe(2);
      expect(screen.getAllByText('Sign in').length).toBe(2);
    });

    it('always renders the logo and wordmark', () => {
      const { container } = render(<Header />);
      expect(screen.getByText('UU AI Society')).toBeInTheDocument();
      expect(container.querySelector('img')).toHaveAttribute(
        'src',
        '/images/logo-highdef.png',
      );
    });

    it('renders a single theme toggle in the nav', () => {
      render(<Header />);
      expect(screen.getAllByTestId('theme-toggle').length).toBe(1);
    });

    it('shows a constant spacer for the fixed header', () => {
      const { container } = render(<Header />);
      const spacer = container.querySelector('[aria-hidden="true"]');
      expect(spacer).toBeInTheDocument();
      expect(spacer).toHaveClass('h-14');
    });
  });

  describe('Apply CTA visibility', () => {
    it('hides Apply when campaigns are loaded and none are open', () => {
      mockUseOpenCampaigns.mockReturnValue({
        campaigns: [
          {
            id: 'c1',
            status: 'closed',
            title: 'Closed',
            subtitle: '',
            description: '',
            deadline: '',
            teams: [],
            enabledStandardFields: [],
          },
        ],
        loaded: true,
      });
      render(<Header />);
      expect(
        screen.queryByRole('link', { name: 'Apply' }),
      ).not.toBeInTheDocument();
    });

    it('shows Apply when an open campaign exists', () => {
      mockUseOpenCampaigns.mockReturnValue({
        campaigns: [
          {
            id: 'c1',
            status: 'open',
            title: 'Open',
            subtitle: '',
            description: '',
            deadline: '',
            teams: [],
            enabledStandardFields: [],
          },
        ],
        loaded: true,
      });
      render(<Header />);
      expect(screen.getAllByRole('link', { name: 'Apply' }).length).toBe(2);
    });

    it('shows admins a Draft-marked Apply when only a draft exists', () => {
      mockAdminState({ isAdmin: true });
      mockUseOpenCampaigns.mockReturnValue({
        campaigns: [
          {
            id: 'c1',
            status: 'draft',
            title: 'Draft',
            subtitle: '',
            description: '',
            deadline: '',
            teams: [],
            enabledStandardFields: [],
          },
        ],
        loaded: true,
      });
      render(<Header />);
      expect(
        screen.getAllByRole('link', {
          name: /Apply \(draft preview, admins only\)/,
        }).length,
      ).toBe(2);
    });

    it('hides Apply from non-admins when only a draft exists', () => {
      mockUseOpenCampaigns.mockReturnValue({
        campaigns: [
          {
            id: 'c1',
            status: 'draft',
            title: 'Draft',
            subtitle: '',
            description: '',
            deadline: '',
            teams: [],
            enabledStandardFields: [],
          },
        ],
        loaded: true,
      });
      render(<Header />);
      expect(
        screen.queryByRole('link', { name: /Apply/ }),
      ).not.toBeInTheDocument();
    });

    it('shows Apply while campaigns are still loading', () => {
      mockUseOpenCampaigns.mockReturnValue({ campaigns: [], loaded: false });
      render(<Header />);
      expect(screen.getAllByRole('link', { name: 'Apply' }).length).toBe(2);
    });
  });

  describe('on homepage', () => {
    beforeEach(() => {
      g.__mockPathname = '/';
      global.__setMockTheme?.('dark');
    });

    it('still shows the logo and wordmark', () => {
      render(<Header />);
      expect(screen.getByText('UU AI Society')).toBeInTheDocument();
    });

    it('still shows the spacer', () => {
      const { container } = render(<Header />);
      const spacer = container.querySelector('[aria-hidden="true"]');
      expect(spacer).toBeInTheDocument();
      expect(spacer).toHaveClass('h-14');
    });

    it('uses the theme-aware glass nav on the homepage in dark mode', () => {
      const { container } = render(<Header />);
      expect(container.querySelector('header')?.className).toContain(
        'glass-nav',
      );
    });

    it('uses the theme-aware glass nav on the homepage in light mode', () => {
      global.__setMockTheme?.('light');
      const { container } = render(<Header />);
      expect(container.querySelector('header')?.className).toContain(
        'glass-nav',
      );
    });
  });

  describe('mobile menu', () => {
    function getMobileNav(container: HTMLElement) {
      return container.querySelector('#mobile-menu');
    }

    it('mobile nav starts hidden (pointer-events-none class)', () => {
      const { container } = render(<Header />);
      const nav = getMobileNav(container);
      expect(nav?.className).toContain('pointer-events-none');
      expect(nav?.className).toContain('opacity-0');
    });

    it('toggles mobile nav when hamburger is clicked', () => {
      const { container } = render(<Header />);
      const button = screen.getByRole('button', { name: 'Open main menu' });

      fireEvent.click(button);
      const nav = getMobileNav(container);
      expect(nav?.className).not.toContain('pointer-events-none');
      expect(nav?.className).toContain('opacity-100');
    });

    it('toggles back to hidden on second click', () => {
      const { container } = render(<Header />);
      const button = screen.getByRole('button', { name: 'Open main menu' });

      fireEvent.click(button);
      fireEvent.click(button);
      const nav = getMobileNav(container);
      expect(nav?.className).toContain('pointer-events-none');
    });

    it('shows X icon when menu is open and Menu when closed', () => {
      render(<Header />);
      const button = screen.getByRole('button', { name: 'Open main menu' });

      expect(button.querySelector('.lucide-menu')).toBeInTheDocument();

      fireEvent.click(button);
      expect(button.querySelector('.lucide-x')).toBeInTheDocument();
    });

    it('closes mobile menu when clicking outside', () => {
      const { container } = render(<Header />);
      const button = screen.getByRole('button', { name: 'Open main menu' });

      fireEvent.click(button);
      const nav = getMobileNav(container);
      expect(nav?.className).not.toContain('pointer-events-none');

      // Click outside menu (on document) triggers click outside handler
      fireEvent.mouseDown(document);
      expect(nav?.className).toContain('pointer-events-none');
    });
  });

  describe('authenticated state', () => {
    const mockLogout = jest.fn();

    beforeEach(() => {
      mockAdminState({
        user: { uid: 'u1', displayName: 'TestUser', email: 'a@b.com' },
        loading: false,
        isAdmin: false,
        logout: mockLogout,
      });
    });

    it('shows username as account link and Logout instead of Register and Login', () => {
      render(<Header />);
      expect(screen.queryByText('Register')).not.toBeInTheDocument();
      expect(screen.queryByText('Login')).not.toBeInTheDocument();
      const accountLinks = screen.getAllByRole('link', { name: 'TestUser' });
      expect(accountLinks.length).toBe(2);
      accountLinks.forEach((link) =>
        expect(link).toHaveAttribute('href', '/account'),
      );
      expect(screen.getAllByText('Sign out').length).toBe(2);
    });

    it('does not show Admin link for non-admin users', () => {
      render(<Header />);
      expect(screen.queryByText('Admin')).not.toBeInTheDocument();
    });

    it('shows Projects to non-admin users, for the programme map', () => {
      render(<Header />);
      expect(screen.getAllByText('Projects').length).toBe(1);
      expect(
        screen.getAllByRole('link').map((l) => l.getAttribute('href')),
      ).toContain('/programs');
    });
  });

  describe('admin state', () => {
    const mockLogout = jest.fn();

    beforeEach(() => {
      mockAdminState({
        user: { uid: 'admin1', displayName: 'Alice', email: 'admin@test.com' },
        loading: false,
        isAdmin: true,
        logout: mockLogout,
      });
    });

    it('shows Admin link in desktop and mobile nav', () => {
      render(<Header />);
      const adminLinks = screen.getAllByRole('link', { name: 'Admin' });
      expect(adminLinks.length).toBe(2);
    });

    it('shows a Projects dropdown trigger in desktop nav', () => {
      render(<Header />);
      const projectsButtons = screen.getAllByText('Projects');
      expect(projectsButtons.length).toBe(1);
    });

    it('shows username as account link and Logout', () => {
      render(<Header />);
      const accountLinks = screen.getAllByRole('link', { name: 'Alice' });
      expect(accountLinks.length).toBe(2);
      accountLinks.forEach((link) =>
        expect(link).toHaveAttribute('href', '/account'),
      );
      expect(screen.getAllByText('Sign out').length).toBe(2);
    });
  });

  describe('projects dropdown (admin)', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockAdminState({
        user: { uid: 'admin1', displayName: 'Alice', email: 'admin@test.com' },
        loading: false,
        isAdmin: true,
      });
    });

    it('opens and shows project links on desktop', () => {
      render(<Header />);
      // Desktop Projects button is first in DOM
      const desktopProjectsBtn = screen.getAllByText('Projects')[0];

      // Before click: mobile menu always lists the project links
      expect(screen.getAllByText('All projects').length).toBe(1);

      fireEvent.click(desktopProjectsBtn);

      // After click: desktop dropdown renders, so the links now appear twice
      // (desktop dropdown + mobile menu)
      expect(screen.getAllByText('All projects').length).toBe(2);
      expect(screen.getAllByText('Course navigator').length).toBe(2);
      expect(screen.getAllByText('My favourites').length).toBe(2);
    });

    it('closes dropdown when clicking outside', () => {
      render(<Header />);

      const desktopProjectsBtn = screen.getAllByText('Projects')[0];
      fireEvent.click(desktopProjectsBtn);
      expect(screen.getAllByText('All projects').length).toBe(2);

      // Click outside triggers the mousedown handler
      fireEvent.mouseDown(document);

      // Desktop dropdown removed, only the mobile link remains
      expect(screen.getAllByText('All projects').length).toBe(1);
    });
  });

  describe('logout', () => {
    const mockLogout = jest.fn();

    beforeEach(() => {
      jest.clearAllMocks();
      mockAdminState({
        user: { uid: 'u1', displayName: 'TestUser', email: 'u@test.com' },
        loading: false,
        isAdmin: false,
        logout: mockLogout,
      });
    });

    it('calls logout function when Logout button is clicked', () => {
      render(<Header />);
      const logoutButton = screen.getAllByText('Sign out')[0];
      fireEvent.click(logoutButton);
      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
  });

  describe('community dropdown (public)', () => {
    it('renders Community in desktop nav and mobile menu', () => {
      render(<Header />);
      expect(
        screen.getByRole('button', { name: 'Community' }),
      ).toBeInTheDocument();
      expect(screen.getAllByText('Community').length).toBe(2);
    });

    it('opens and shows both community links on desktop', () => {
      render(<Header />);
      const communityBtn = screen.getByRole('button', { name: 'Community' });
      // Mobile already renders one copy of each; opening adds the desktop pair.
      expect(screen.getAllByText('Member Showcase').length).toBe(1);
      fireEvent.click(communityBtn);
      expect(screen.getAllByText('Member Showcase').length).toBe(2);
      expect(screen.getAllByText('Job board').length).toBe(2);
    });

    it('closes dropdown when clicking outside', () => {
      render(<Header />);
      fireEvent.click(screen.getByRole('button', { name: 'Community' }));
      expect(screen.getAllByText('Member Showcase').length).toBe(2);
      fireEvent.mouseDown(document);
      expect(screen.getAllByText('Member Showcase').length).toBe(1);
    });

    it('closes dropdown when pressing Escape', () => {
      render(<Header />);
      fireEvent.click(screen.getByRole('button', { name: 'Community' }));
      expect(screen.getAllByText('Member Showcase').length).toBe(2);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.getAllByText('Member Showcase').length).toBe(1);
    });

    it('Escape closes the mobile menu', () => {
      const { container } = render(<Header />);
      const hamburger = screen.getByRole('button', { name: 'Open main menu' });
      fireEvent.click(hamburger);
      const nav = container.querySelector('#mobile-menu');
      expect(nav?.className).not.toContain('pointer-events-none');
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(nav?.className).toContain('pointer-events-none');
    });

    it('links to the showcase page', () => {
      render(<Header />);
      const communityBtn = screen.getByRole('button', { name: 'Community' });
      fireEvent.click(communityBtn);
      screen
        .getAllByRole('link', { name: 'Member Showcase' })
        .forEach((link) => expect(link).toHaveAttribute('href', '/showcase'));
    });
  });

  describe('pre-paint layout hints', () => {
    const html = document.documentElement;
    afterEach(() => {
      html.removeAttribute('data-auth');
      html.removeAttribute('data-apply');
      localStorage.clear();
    });

    it('server HTML carries the slots the pre-paint CSS hides or reveals', () => {
      const markup = renderToString(<Header />);
      // Sign-in links, a hidden Admin link and the Apply CTA, so a returning
      // member's header has its final shape before hydration.
      expect(markup).toContain('data-header-anon');
      expect(markup).toContain('data-header-admin');
      expect(markup).toContain('data-header-apply');
    });

    it('drops the hydration-only slots once rendered on the client', () => {
      render(<Header />);
      expect(document.querySelector('[data-header-anon]')).toBeNull();
      expect(document.querySelector('[data-header-admin]')).toBeNull();
      expect(screen.queryByText('Admin')).not.toBeInTheDocument();
    });

    it('clears the cached-identity hint after mount', () => {
      html.setAttribute('data-auth', 'admin');
      render(<Header />);
      expect(html.hasAttribute('data-auth')).toBe(false);
    });

    it('marks Apply as pending (hidden by CSS) until campaigns load', () => {
      render(<Header />);
      const apply = screen
        .getAllByRole('link', { name: 'Apply' })
        .find((a) => a.hasAttribute('data-header-apply'));
      expect(apply).toBeDefined();
      expect(localStorage.getItem(APPLY_STATE_KEY)).toBeNull();
    });

    it('fades Apply in when a campaign turns out to be open', () => {
      mockUseOpenCampaigns.mockReturnValue({
        campaigns: [{ id: 'c1', status: 'open' }],
        loaded: true,
      });
      render(<Header />);
      const desktop = screen
        .getAllByRole('link', { name: 'Apply' })
        .find((a) => a.className.includes('sm:inline-flex'));
      expect(desktop).not.toHaveAttribute('data-header-apply');
      expect(desktop?.className).toContain('fade-in');
    });

    it('does not fade Apply in when it was already shown before paint', () => {
      html.setAttribute('data-apply', 'open');
      mockUseOpenCampaigns.mockReturnValue({
        campaigns: [{ id: 'c1', status: 'open' }],
        loaded: true,
      });
      render(<Header />);
      const desktop = screen
        .getAllByRole('link', { name: 'Apply' })
        .find((a) => a.className.includes('sm:inline-flex'));
      expect(desktop?.className).not.toContain('fade-in');
    });

    it('remembers the Apply state and clears the hint once campaigns load', () => {
      html.setAttribute('data-apply', 'open');
      mockUseOpenCampaigns.mockReturnValue({
        campaigns: [{ id: 'c1', status: 'open' }],
        loaded: true,
      });
      const { rerender } = render(<Header />);
      expect(html.hasAttribute('data-apply')).toBe(false);
      expect(localStorage.getItem(APPLY_STATE_KEY)).toBe('open');

      mockUseOpenCampaigns.mockReturnValue({ campaigns: [], loaded: true });
      rerender(<Header />);
      expect(localStorage.getItem(APPLY_STATE_KEY)).toBe('closed');
    });
  });
});

describe('the unreleased course navigator', () => {
  const hrefs = () =>
    screen.getAllByRole('link').map((link) => link.getAttribute('href'));

  it('keeps the navigator and favourites out of a visitor\u2019s menu', () => {
    mockAdminState();
    render(<Header />);
    fireEvent.click(screen.getAllByText('Projects')[0]);

    expect(hrefs()).toContain('/programs');
    expect(hrefs()).not.toContain('/explore');
    expect(hrefs()).not.toContain('/my-courses');
  });

  it('shows them to the board', () => {
    mockAdminState({ user: { uid: 'admin1' }, isAdmin: true });
    render(<Header />);
    fireEvent.click(screen.getAllByText('Projects')[0]);

    expect(hrefs()).toContain('/explore');
    expect(hrefs()).toContain('/my-courses');
  });
});

describe('the Learning System link', () => {
  const finished = { isMember: true, privacyAcceptedAt: '2026-12-01' };
  beforeEach(() => mockUseLearnAccess.mockReset().mockReturnValue(false));

  it('goes straight to learn.uuais.com for accounts with access', () => {
    mockUseLearnAccess.mockReturnValue(true);
    mockAdminState({ user: { uid: 'u1' }, profile: finished });
    render(<Header />);
    fireEvent.click(screen.getAllByText('Projects')[0]);

    const links = screen.getAllByRole('link', { name: 'Learn' });
    expect(links.length).toBe(2); // desktop dropdown and mobile menu
    links.forEach((link) => {
      expect(link).toHaveAttribute('href', 'https://learn.uuais.com');
      expect(link).not.toHaveAttribute('target');
    });
    expect(mockUseLearnAccess).toHaveBeenLastCalledWith('u1');
  });

  it('stays hidden without access, for admins too', () => {
    mockAdminState({ user: { uid: 'u1' }, profile: finished, isAdmin: true });
    render(<Header />);
    fireEvent.click(screen.getAllByText('Projects')[0]);
    expect(screen.queryByText('Learn')).not.toBeInTheDocument();
  });

  it('asks only for finished members', () => {
    for (const profile of [
      null,
      { isMember: true },
      { ...finished, isMember: false },
    ]) {
      mockAdminState({ user: { uid: 'u1' }, profile });
      render(<Header />).unmount();
    }
    mockUseLearnAccess.mock.calls.forEach(([uid]) =>
      expect(uid).toBeUndefined(),
    );
  });
});
