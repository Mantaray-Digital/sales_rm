import { compare } from 'bcryptjs';
import { prisma } from './prisma';

export async function verifyCredentials(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: {
      email,
      deletedAt: null,
    },
    include: {
      organization: true,
    },
  });

  if (!user || !user.passwordHash) {
    return null;
  }

  const isPasswordValid = await compare(password, user.passwordHash);

  if (!isPasswordValid) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationId: user.organizationId,
    teamId: user.teamId,
    image: user.avatarUrl,
  };
}

export async function linkOAuthProvider(
  userId: string,
  provider: string,
  providerId: string,
  email: string
) {
  const existingProvider = await prisma.oAuthProvider.findUnique({
    where: {
      provider_providerId: {
        provider,
        providerId,
      },
    },
  });

  if (!existingProvider) {
    await prisma.oAuthProvider.create({
      data: {
        userId,
        provider,
        providerId,
        email,
      },
    });
  }
}

export async function getUserByEmail(email: string) {
  return await prisma.user.findUnique({
    where: { email, deletedAt: null },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      organizationId: true,
      teamId: true,
      avatarUrl: true,
    },
  });
}
