import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { TokenService } from './token.service';
import { ReferralsService } from '../referrals/referrals.service';

describe('AuthService', () => {
  let service: AuthService;
  let users: jest.Mocked<Pick<UsersService, 'findByEmail' | 'findById' | 'createLocal'>>;
  let tokens: jest.Mocked<Pick<TokenService, 'issue'>>;
  let referrals: jest.Mocked<Pick<ReferralsService, 'applyReferralOnSignup'>>;

  const tokenPair = { accessToken: 'a', refreshToken: 'r' };

  beforeEach(() => {
    users = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      createLocal: jest.fn(),
    };
    tokens = { issue: jest.fn().mockResolvedValue(tokenPair) };
    referrals = { applyReferralOnSignup: jest.fn().mockResolvedValue(undefined) };
    service = new AuthService(
      users as unknown as UsersService,
      tokens as unknown as TokenService,
      referrals as unknown as ReferralsService,
    );
  });

  describe('register', () => {
    it('creates a user with an argon2id hash and issues tokens', async () => {
      users.findByEmail.mockResolvedValue(null);
      users.createLocal.mockImplementation(async (input) => ({ id: 'u1', email: input.email }) as never);

      const result = await service.register({ email: 'a@b.com', password: 'password123' });

      expect(users.createLocal).toHaveBeenCalledTimes(1);
      const passedHash = users.createLocal.mock.calls[0][0].passwordHash;
      expect(passedHash).toMatch(/^\$argon2id\$/);
      await expect(argon2.verify(passedHash, 'password123')).resolves.toBe(true);
      expect(result.tokens).toEqual(tokenPair);
    });

    it('rejects a duplicate email', async () => {
      users.findByEmail.mockResolvedValue({ id: 'u1', email: 'a@b.com' } as never);
      await expect(service.register({ email: 'a@b.com', password: 'password123' })).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('validateCredentials', () => {
    it('returns the user on a correct password', async () => {
      const passwordHash = await argon2.hash('password123', { type: argon2.argon2id });
      users.findByEmail.mockResolvedValue({ id: 'u1', email: 'a@b.com', passwordHash } as never);
      await expect(service.validateCredentials('a@b.com', 'password123')).resolves.toMatchObject({ id: 'u1' });
    });

    it('rejects a wrong password', async () => {
      const passwordHash = await argon2.hash('password123', { type: argon2.argon2id });
      users.findByEmail.mockResolvedValue({ id: 'u1', email: 'a@b.com', passwordHash } as never);
      await expect(service.validateCredentials('a@b.com', 'wrong-password')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects when the user has no local password (OAuth-only)', async () => {
      users.findByEmail.mockResolvedValue({ id: 'u1', email: 'a@b.com', passwordHash: null } as never);
      await expect(service.validateCredentials('a@b.com', 'password123')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects an unknown email', async () => {
      users.findByEmail.mockResolvedValue(null);
      await expect(service.validateCredentials('none@b.com', 'password123')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });
  });
});
