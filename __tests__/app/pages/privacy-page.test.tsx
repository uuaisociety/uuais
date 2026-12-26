import { render, screen } from '@testing-library/react';
import { PrivacyPage } from '@/components/pages/PrivacyPage';

describe('PrivacyPage', () => {
  it('renders the page heading', () => {
    render(<PrivacyPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Privacy Policy',
    );
  });

  it('renders last updated date', () => {
    render(<PrivacyPage />);
    expect(screen.getByText(/Last updated:/)).toBeInTheDocument();
  });

  it('renders all section headings', () => {
    render(<PrivacyPage />);
    expect(screen.getByText('Introduction')).toBeInTheDocument();
    expect(screen.getByText('Information We Collect')).toBeInTheDocument();
    expect(screen.getByText('How We Use Your Information')).toBeInTheDocument();
    expect(
      screen.getByText('Referrals and the Referral Leaderboard'),
    ).toBeInTheDocument();
    expect(screen.getByText('Your Rights Under GDPR')).toBeInTheDocument();
    expect(screen.getByText('Data Retention')).toBeInTheDocument();
    expect(screen.getByText('Data Security')).toBeInTheDocument();
    expect(screen.getByText('Contact Us')).toBeInTheDocument();
    expect(screen.getByText('Policy Updates')).toBeInTheDocument();
    expect(screen.getByText('UUAIS Learning System')).toBeInTheDocument();
  });

  it('renders contact emails', () => {
    render(<PrivacyPage />);
    // it@uuais.com is both the general contact and where CV deletion requests go.
    expect(screen.getAllByText('it@uuais.com').length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getByText('contact@uuais.com')).toBeInTheDocument();
  });

  it('anchors the Learning System section linked from the learn.uuais.com terms', () => {
    const { container } = render(<PrivacyPage />);
    const section = container.querySelector('#learning-system');
    expect(section).not.toBeNull();
    expect(section).toHaveTextContent(
      '30 days after the last message or upload',
    );
    expect(section).toHaveTextContent('zero data retention');
    expect(section).toHaveTextContent('from our own usage records');
    expect(section).toHaveTextContent(
      'Superadmins can see your name, email, AI usage and cost',
    );
  });
});
