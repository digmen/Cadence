import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';

jest.mock('@/i18n/navigation', () => ({
  __esModule: true,
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => '/dashboard',
  Link: ({ children, href }: { children: React.ReactNode; href: unknown }) => (
    <a href={typeof href === 'string' ? href : '#'}>{children}</a>
  ),
}));

const listAccounts = jest.fn();
const createPost = jest.fn();
jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: {
    listAccounts: () => listAccounts(),
    createPost: (body: unknown) => createPost(body),
  },
}));

import { ComposeModal } from './compose-modal';

const accounts = [
  { id: 'a1', platform: 'bluesky', displayName: '@alice', externalAccountId: 'did:1', demo: false, expiresAt: null, createdAt: '' },
  { id: 'a2', platform: 'x', displayName: '@alice-x', externalAccountId: 'x1', demo: true, expiresAt: null, createdAt: '' },
];

describe('ComposeModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listAccounts.mockResolvedValue(accounts);
    createPost.mockResolvedValue({ id: 'p1', text: 'hi', status: 'published', scheduledAt: null, createdAt: '', targets: [] });
  });

  it('does not render when closed', () => {
    renderWithProviders(<ComposeModal open={false} onClose={jest.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('publishes to multiple selected accounts and closes', async () => {
    const onClose = jest.fn();
    renderWithProviders(<ComposeModal open onClose={onClose} />);

    // Wait for the account chips to load.
    const chipAlice = await screen.findByRole('button', { name: /@alice$/ });
    const chipX = screen.getByRole('button', { name: '@alice-x' });

    await userEvent.type(screen.getByPlaceholderText('What do you want to share?'), 'Hello world');
    await userEvent.click(chipAlice);
    await userEvent.click(chipX);
    await userEvent.click(screen.getByRole('button', { name: 'Publish now' }));

    await waitFor(() => expect(createPost).toHaveBeenCalled());
    expect(createPost).toHaveBeenCalledWith(
      expect.objectContaining({ text: 'Hello world', connectionIds: ['a1', 'a2'], publishNow: true }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
