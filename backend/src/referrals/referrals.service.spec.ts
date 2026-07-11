import { BadRequestException } from '@nestjs/common';
import { ReferralsService, computeTrialEndsAt, BASE_TRIAL_DAYS, BONUS_CAP } from './referrals.service';

type AnyFn = jest.Mock;

function makePrisma() {
  const prisma: any = {
    user: { findUnique: jest.fn() as AnyFn, count: jest.fn() as AnyFn, update: jest.fn() as AnyFn },
    socialConnection: { count: jest.fn() as AnyFn, findFirst: jest.fn() as AnyFn },
  };
  // Run transactions inline against the same mock.
  prisma.$transaction = jest.fn(async (cb: any) => cb(prisma));
  return prisma;
}

describe('computeTrialEndsAt', () => {
  it('is createdAt + base + bonus days', () => {
    const created = new Date('2026-01-01T00:00:00Z');
    const end = computeTrialEndsAt(created, 14);
    const days = (end.getTime() - created.getTime()) / 86_400_000;
    expect(days).toBe(BASE_TRIAL_DAYS + 14);
  });
});

describe('ReferralsService.applyReferralOnSignup', () => {
  let prisma: any;
  let svc: ReferralsService;

  beforeEach(() => {
    prisma = makePrisma();
    svc = new ReferralsService(prisma, {} as any, {} as any, {} as any);
  });

  function wireReferrer(referrer: any, newUser: any, priorReferrals: number) {
    prisma.user.findUnique.mockImplementation(({ where }: any) => {
      if (where.referralCode) return Promise.resolve(referrer);
      if (where.id === newUser?.id) return Promise.resolve(newUser);
      if (where.id === referrer?.id) return Promise.resolve(referrer);
      return Promise.resolve(null);
    });
    prisma.user.count.mockResolvedValue(priorReferrals);
  }

  it('credits invited +14 and referrer +14 on the first referral', async () => {
    wireReferrer({ id: 'ref1', bonusDays: 0 }, { id: 'new1', referredById: null, bonusDays: 0 }, 0);
    await svc.applyReferralOnSignup('new1', 'CODE');

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'new1' }, data: expect.objectContaining({ referredById: 'ref1', bonusDays: { increment: 14 } }) }),
    );
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'ref1' }, data: { bonusDays: { increment: 14 } } }),
    );
  });

  it('credits the referrer +7 for a subsequent referral', async () => {
    wireReferrer({ id: 'ref1', bonusDays: 0 }, { id: 'new2', referredById: null, bonusDays: 0 }, 3);
    await svc.applyReferralOnSignup('new2', 'CODE');
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'ref1' }, data: { bonusDays: { increment: 7 } } }),
    );
  });

  it('ignores a self-referral', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'me', bonusDays: 0 });
    await svc.applyReferralOnSignup('me', 'CODE');
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('ignores an invalid / unknown code', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await svc.applyReferralOnSignup('new1', 'BAD');
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('does nothing when no code is provided', async () => {
    await svc.applyReferralOnSignup('new1', undefined);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('clamps the referrer bonus to the cap', async () => {
    // Referrer already at the cap → grantable is 0 → no referrer update.
    wireReferrer({ id: 'ref1', bonusDays: BONUS_CAP }, { id: 'new1', referredById: null, bonusDays: 0 }, 0);
    await svc.applyReferralOnSignup('new1', 'CODE');
    const referrerUpdate = prisma.user.update.mock.calls.find((c: any[]) => c[0].where.id === 'ref1');
    expect(referrerUpdate).toBeUndefined();
  });

  it('does not re-credit an already-referred user', async () => {
    wireReferrer({ id: 'ref1', bonusDays: 0 }, { id: 'new1', referredById: 'someoneElse', bonusDays: 0 }, 0);
    await svc.applyReferralOnSignup('new1', 'CODE');
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

describe('ReferralsService.share', () => {
  let prisma: any;
  let accounts: any;
  let registry: any;
  let config: any;
  let svc: ReferralsService;

  beforeEach(() => {
    prisma = makePrisma();
    accounts = { getPublishContext: jest.fn(), persistRotatedTokens: jest.fn() };
    registry = { get: jest.fn() };
    config = { get: jest.fn().mockReturnValue('http://localhost:3000') };
    svc = new ReferralsService(prisma, accounts, registry, config);
  });

  it('rejects when no Bluesky account is connected', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', bonusDays: 0, shareBonusClaimedAt: null, referralCode: 'c' });
    prisma.socialConnection.findFirst.mockResolvedValue(null);
    await expect(svc.share('u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('publishes to Bluesky and grants +7 once', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', bonusDays: 0, shareBonusClaimedAt: null, referralCode: 'code1', createdAt: new Date() });
    prisma.socialConnection.findFirst.mockResolvedValue({ id: 'conn1' });
    prisma.socialConnection.count.mockResolvedValue(1);
    prisma.user.count.mockResolvedValue(0);
    accounts.getPublishContext.mockResolvedValue({ platform: 'bluesky', tokens: { accessToken: 'a' } });
    const publish = jest.fn().mockResolvedValue({ externalId: 'at://x', updatedTokens: { accessToken: 'a2' } });
    registry.get.mockReturnValue({ publish });

    await svc.share('u1');

    expect(publish).toHaveBeenCalledTimes(1);
    expect(accounts.persistRotatedTokens).toHaveBeenCalledWith('conn1', { accessToken: 'a2' });
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'u1' }, data: expect.objectContaining({ bonusDays: { increment: 7 }, shareBonusClaimedAt: expect.any(Date) }) }),
    );
  });

  it('does not post again if the bonus was already claimed', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', bonusDays: 7, shareBonusClaimedAt: new Date(), referralCode: 'c', createdAt: new Date() });
    prisma.socialConnection.count.mockResolvedValue(1);
    prisma.user.count.mockResolvedValue(0);
    await svc.share('u1');
    expect(registry.get).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
