import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccountsService } from '../accounts/accounts.service';
import { ConnectorRegistry } from '../accounts/connectors/connector.registry';
import { AppConfigService } from '../config/app-config.service';

// Soft-trial + referral economics. Nothing is ever locked — these only extend a displayed countdown.
export const BASE_TRIAL_DAYS = 7;
const REFERRED_BONUS = 14; // the invited user, for signing up via a link
const REFERRER_FIRST = 14; // referrer, for their 1st successful referral
const REFERRER_NEXT = 7; //   referrer, for each subsequent referral
const SHARE_BONUS = 7; //     one-time, for sharing Cadence on a connected Bluesky
export const BONUS_CAP = 90; // max total bonus days (anti-abuse)
const DAY_MS = 86_400_000;

export function computeTrialEndsAt(createdAt: Date, bonusDays: number): Date {
  return new Date(createdAt.getTime() + (BASE_TRIAL_DAYS + bonusDays) * DAY_MS);
}

export interface ReferralSummary {
  code: string;
  referralCount: number;
  bonusDays: number;
  bonusCap: number;
  trialEndsAt: string;
  shareBonusClaimed: boolean;
  hasBluesky: boolean;
}

@Injectable()
export class ReferralsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accounts: AccountsService,
    private readonly registry: ConnectorRegistry,
    private readonly config: AppConfigService,
  ) {}

  /** Days actually granted after clamping the running total to BONUS_CAP (never negative). */
  private grantable(current: number, add: number): number {
    return Math.max(0, Math.min(BONUS_CAP, current + add) - current);
  }

  referralLink(code: string): string {
    // No locale prefix — the i18n middleware redirects to /<locale>/register, preserving ?ref.
    return `${this.config.get('WEB_ORIGIN')}/register?ref=${code}`;
  }

  /**
   * Apply a referral code at signup: credit both the invited user and their referrer. Best-effort —
   * an invalid code, a self-referral, or an already-referred user is silently ignored.
   */
  async applyReferralOnSignup(newUserId: string, code?: string): Promise<void> {
    if (!code) return;
    const referrer = await this.prisma.user.findUnique({ where: { referralCode: code } });
    if (!referrer || referrer.id === newUserId) return;

    await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.findUnique({ where: { id: newUserId } });
      if (!newUser || newUser.referredById) return;

      // Count the referrer's prior referrals BEFORE we attach this one, to know if it's their first.
      const priorReferrals = await tx.user.count({ where: { referredById: referrer.id } });

      const invitedGrant = this.grantable(newUser.bonusDays, REFERRED_BONUS);
      await tx.user.update({
        where: { id: newUserId },
        data: { referredById: referrer.id, bonusDays: { increment: invitedGrant } },
      });

      const referrerAdd = priorReferrals === 0 ? REFERRER_FIRST : REFERRER_NEXT;
      const referrerGrant = this.grantable(referrer.bonusDays, referrerAdd);
      if (referrerGrant > 0) {
        await tx.user.update({
          where: { id: referrer.id },
          data: { bonusDays: { increment: referrerGrant } },
        });
      }
    });
  }

  async summary(userId: string): Promise<ReferralSummary> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('referrals.user_not_found');
    const referralCount = await this.prisma.user.count({ where: { referredById: userId } });
    const hasBluesky =
      (await this.prisma.socialConnection.count({ where: { userId, platform: 'bluesky' } })) > 0;
    return {
      code: user.referralCode,
      referralCount,
      bonusDays: user.bonusDays,
      bonusCap: BONUS_CAP,
      trialEndsAt: computeTrialEndsAt(user.createdAt, user.bonusDays).toISOString(),
      shareBonusClaimed: user.shareBonusClaimedAt != null,
      hasBluesky,
    };
  }

  /**
   * Publish a pre-filled post about Cadence to the user's connected Bluesky and grant a one-time
   * bonus. Verifiable because we own the publish path.
   */
  async share(userId: string): Promise<ReferralSummary> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('referrals.user_not_found');
    if (user.shareBonusClaimedAt) return this.summary(userId); // already claimed — no double post

    const conn = await this.prisma.socialConnection.findFirst({
      where: { userId, platform: 'bluesky' },
    });
    if (!conn) throw new BadRequestException('referrals.no_bluesky');

    const { tokens } = await this.accounts.getPublishContext(userId, conn.id);
    const link = this.referralLink(user.referralCode);
    const text = `I plan and publish across every social account from one calm dashboard with Cadence. Try it free: ${link}`;
    const result = await this.registry.get('bluesky').publish(tokens, { content: text });
    if (result.updatedTokens) {
      await this.accounts.persistRotatedTokens(conn.id, result.updatedTokens);
    }

    const grant = this.grantable(user.bonusDays, SHARE_BONUS);
    await this.prisma.user.update({
      where: { id: userId },
      data: { bonusDays: { increment: grant }, shareBonusClaimedAt: new Date() },
    });
    return this.summary(userId);
  }
}
