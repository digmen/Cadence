import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/test-utils';

const referrals = jest.fn();
const shareReferral = jest.fn();
jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: {
    referrals: () => referrals(),
    shareReferral: () => shareReferral(),
  },
}));

import { ReferralsPanel } from './referrals-panel';

const summary = {
  code: 'abc123',
  referralCount: 2,
  bonusDays: 14,
  bonusCap: 90,
  trialEndsAt: new Date(Date.now() + 19 * 86_400_000).toISOString(),
  shareBonusClaimed: false,
  hasBluesky: false,
};

describe('ReferralsPanel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    referrals.mockResolvedValue(summary);
  });

  it('shows the invite link, counts, and a disabled share button without Bluesky', async () => {
    renderWithProviders(<ReferralsPanel />);

    // Link contains the referral code.
    const input = (await screen.findByDisplayValue(/ref=abc123/)) as HTMLInputElement;
    expect(input.value).toContain('/register?ref=abc123');

    // Counts render (2 friends, +14 bonus days).
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('+14')).toBeInTheDocument();

    // Share is disabled until a Bluesky account is connected.
    expect(screen.getByRole('button', { name: /Share & get \+7 days/ })).toBeDisabled();
  });
});
