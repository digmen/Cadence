import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';

const replace = jest.fn();
jest.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => '/login',
}));

import { LocaleSwitcher } from './locale-switcher';

describe('LocaleSwitcher', () => {
  beforeEach(() => jest.clearAllMocks());

  it('marks the active locale and switches on click', async () => {
    renderWithProviders(<LocaleSwitcher />);
    const en = screen.getByRole('button', { name: 'EN' });
    const ru = screen.getByRole('button', { name: 'RU' });
    expect(en).toHaveAttribute('aria-pressed', 'true');
    expect(ru).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(ru);
    expect(replace).toHaveBeenCalledWith('/login', { locale: 'ru', scroll: false });
  });

  it('does not switch when clicking the current locale', async () => {
    renderWithProviders(<LocaleSwitcher />);
    await userEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(replace).not.toHaveBeenCalled();
  });
});
