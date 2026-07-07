import { GoogleStrategy } from './google.strategy';
import { GithubStrategy } from './github.strategy';
import { FacebookStrategy } from './facebook.strategy';
import type { AppConfigService } from '../../config/app-config.service';
import type { UsersService } from '../../users/users.service';

const config = {
  get: (k: string) => (k === 'API_BASE_URL' ? 'https://api.local' : 'x'),
} as unknown as AppConfigService;

function mockUsers() {
  return { findOrCreateFromOAuth: jest.fn().mockResolvedValue({ id: 'u1' }) } as unknown as jest.Mocked<
    Pick<UsersService, 'findOrCreateFromOAuth'>
  > &
    UsersService;
}

describe('OAuth profile mapping', () => {
  it('Google maps profile fields and returns the user', async () => {
    const users = mockUsers();
    const strat = new GoogleStrategy(config, users);
    const done = jest.fn();
    await strat.validate(
      'at',
      'rt',
      { id: 'g1', displayName: 'Alice', emails: [{ value: 'a@b.com' }], photos: [{ value: 'pic' }] } as never,
      done,
    );
    expect(users.findOrCreateFromOAuth).toHaveBeenCalledWith({
      provider: 'google',
      providerUserId: 'g1',
      email: 'a@b.com',
      name: 'Alice',
      avatarUrl: 'pic',
    });
    expect(done).toHaveBeenCalledWith(null, { id: 'u1' });
  });

  it('Google errors when the account has no email', async () => {
    const users = mockUsers();
    const strat = new GoogleStrategy(config, users);
    const done = jest.fn();
    await strat.validate('at', 'rt', { id: 'g1', emails: [] } as never, done);
    expect(done.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(users.findOrCreateFromOAuth).not.toHaveBeenCalled();
  });

  it('GitHub stringifies the id and falls back to a noreply email', async () => {
    const users = mockUsers();
    const strat = new GithubStrategy(config, users);
    const done = jest.fn();
    await strat.validate('at', 'rt', { id: 42, username: 'octo', displayName: 'Octo', photos: [{ value: 'p' }] } as never, done);
    const arg = users.findOrCreateFromOAuth.mock.calls[0][0];
    expect(arg.provider).toBe('github');
    expect(arg.providerUserId).toBe('42');
    expect(arg.email).toContain('users.noreply.github.com');
  });

  it('Facebook falls back to a local email when none is shared', async () => {
    const users = mockUsers();
    const strat = new FacebookStrategy(config, users);
    const done = jest.fn();
    await strat.validate('at', 'rt', { id: 'fb9', displayName: 'Bob' } as never, done);
    const arg = users.findOrCreateFromOAuth.mock.calls[0][0];
    expect(arg.provider).toBe('facebook');
    expect(arg.email).toBe('fb9@facebook.local');
  });
});
