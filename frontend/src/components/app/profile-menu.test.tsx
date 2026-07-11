import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';

const replace = jest.fn();
jest.mock('@/i18n/navigation', () => ({
  __esModule: true,
  useRouter: () => ({ replace }),
  usePathname: () => '/dashboard',
  Link: ({ children, href }: { children: React.ReactNode; href: unknown }) => (
    <a href={typeof href === 'string' ? href : '#'}>{children}</a>
  ),
}));

const logout = jest.fn().mockResolvedValue({ ok: true });
jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { logout: () => logout() },
}));

import { ProfileMenu } from './profile-menu';

const user = { id: 'u1', email: 'ann.blake@example.com', name: null, avatarUrl: null, locale: 'en' };

describe('ProfileMenu', () => {
  beforeEach(() => jest.clearAllMocks());

  it('opens the dropdown and shows the signed-in email', async () => {
    renderWithProviders(<ProfileMenu user={user} />);
    expect(screen.queryByText('Signed in as')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('AB'));
    expect(screen.getByText('Signed in as')).toBeInTheDocument();
    expect(screen.getByText('ann.blake@example.com')).toBeInTheDocument();
  });

  it('switches language from the menu without scrolling', async () => {
    renderWithProviders(<ProfileMenu user={user} />);
    await userEvent.click(screen.getByText('AB'));
    await userEvent.click(screen.getByRole('button', { name: 'RU' }));
    expect(replace).toHaveBeenCalledWith('/dashboard', { locale: 'ru', scroll: false });
  });

  it('logs out and redirects to login', async () => {
    renderWithProviders(<ProfileMenu user={user} />);
    await userEvent.click(screen.getByText('AB'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));
    await waitFor(() => expect(logout).toHaveBeenCalled());
    expect(replace).toHaveBeenCalledWith('/login');
  });
});
