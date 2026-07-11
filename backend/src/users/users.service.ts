import { Injectable } from '@nestjs/common';
import { OAuthProvider, Prisma, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type PublicUser = Pick<
  User,
  'id' | 'email' | 'name' | 'avatarUrl' | 'locale' | 'createdAt' | 'bonusDays'
>;

const PUBLIC_SELECT = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
  locale: true,
  createdAt: true,
  bonusDays: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  publicById(id: string): Promise<PublicUser | null> {
    return this.prisma.user.findUnique({ where: { id }, select: PUBLIC_SELECT });
  }

  createLocal(input: { email: string; passwordHash: string; name?: string; locale?: string }): Promise<User> {
    return this.prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
        name: input.name,
        locale: input.locale ?? 'en',
      },
    });
  }

  /**
   * Find a user by an existing OAuth identity, or create/link one.
   * If a local user with the same email exists, the OAuth identity is linked to it.
   */
  async findOrCreateFromOAuth(params: {
    provider: OAuthProvider;
    providerUserId: string;
    email: string;
    name?: string;
    avatarUrl?: string;
  }): Promise<User> {
    const existingIdentity = await this.prisma.oAuthAccount.findUnique({
      where: { provider_providerUserId: { provider: params.provider, providerUserId: params.providerUserId } },
      include: { user: true },
    });
    if (existingIdentity) return existingIdentity.user;

    const email = params.email.toLowerCase();

    return this.prisma.$transaction(async (tx) => {
      let user = await tx.user.findUnique({ where: { email } });
      if (!user) {
        user = await tx.user.create({
          data: { email, name: params.name, avatarUrl: params.avatarUrl },
        });
      }
      await tx.oAuthAccount.create({
        data: { provider: params.provider, providerUserId: params.providerUserId, userId: user.id },
      });
      return user;
    });
  }
}
