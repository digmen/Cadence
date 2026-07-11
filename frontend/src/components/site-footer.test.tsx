import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/test-utils';

jest.mock('@/i18n/navigation', () => ({
  __esModule: true,
  Link: ({ children, href, className }: { children: React.ReactNode; href: unknown; className?: string }) => (
    <a href={typeof href === 'string' ? href : '#'} className={className}>
      {children}
    </a>
  ),
}));

import { SiteFooter } from './site-footer';

describe('SiteFooter', () => {
  it('attributes the author to Digmen and links to their GitHub', () => {
    renderWithProviders(<SiteFooter />);
    const gh = screen.getByRole('link', { name: 'Digmen' });
    expect(gh).toHaveAttribute('href', 'https://github.com/digmen');
    expect(gh).toHaveAttribute('target', '_blank');
    expect(gh).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('links the legal + pricing pages', () => {
    renderWithProviders(<SiteFooter />);
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Pricing' })).toHaveAttribute('href', '/pricing');
  });
});
