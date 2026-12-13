import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { UnauthorizedError } from '../../errors/AppError.js';
import { recordAuditLog } from '../../lib/audit.js';
import { prisma } from '../../lib/prisma.js';
import { hashToken, parseDurationMs, signAccessToken } from '../../middleware/auth.js';

function createRawRefreshToken(): string {
  return crypto.randomBytes(48).toString('hex');
}

function refreshExpiryDate(): Date {
  return new Date(Date.now() + parseDurationMs(env.REFRESH_TOKEN_TTL));
}

export async function loginAdmin(email: string, password: string, requestId?: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !user.isActive) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const rawRefresh = createRawRefreshToken();
  const familyId = crypto.randomUUID();

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    await tx.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawRefresh),
        tokenFamilyId: familyId,
        expiresAt: refreshExpiryDate(),
      },
    });
    await recordAuditLog(
      {
        userId: user.id,
        action: 'LOGIN',
        entityType: 'AUTH',
        entityId: user.id,
        description: 'Administrator signed in',
        requestId,
      },
      tx,
    );
  });

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    displayName: user.displayName,
  });

  return {
    accessToken,
    refreshToken: rawRefresh,
    user: { id: user.id, email: user.email, displayName: user.displayName },
  };
}

export async function rotateRefreshToken(rawRefresh: string, requestId?: string) {
  const tokenHash = hashToken(rawRefresh);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!existing || !existing.user.isActive) {
    throw new UnauthorizedError('Invalid refresh session', 'REFRESH_INVALID');
  }

  // Reuse detection: if a previously rotated/revoked token is replayed, revoke entire family
  if (existing.revokedAt) {
    await prisma.$transaction(async (tx) => {
      await tx.refreshToken.updateMany({
        where: { tokenFamilyId: existing.tokenFamilyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await recordAuditLog(
        {
          userId: existing.userId,
          action: 'REFRESH_TOKEN_REUSE_DETECTED',
          entityType: 'AUTH',
          entityId: existing.userId,
          description: 'Revoked token reuse detected; invalidated token family',
          requestId,
        },
        tx,
      );
    });
    throw new UnauthorizedError('Session invalidated due to token reuse', 'REFRESH_REUSE');
  }

  if (existing.expiresAt <= new Date()) {
    throw new UnauthorizedError('Refresh session expired', 'REFRESH_EXPIRED');
  }

  const nextRaw = createRawRefreshToken();
  const nextId = crypto.randomUUID();
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.create({
      data: {
        id: nextId,
        userId: existing.userId,
        tokenHash: hashToken(nextRaw),
        tokenFamilyId: existing.tokenFamilyId,
        expiresAt: refreshExpiryDate(),
      },
    });
    await tx.refreshToken.update({
      where: { id: existing.id },
      data: {
        revokedAt: now,
        replacedByTokenId: nextId,
      },
    });
  });

  const accessToken = signAccessToken({
    sub: existing.user.id,
    email: existing.user.email,
    displayName: existing.user.displayName,
  });

  return {
    accessToken,
    refreshToken: nextRaw,
    user: {
      id: existing.user.id,
      email: existing.user.email,
      displayName: existing.user.displayName,
    },
  };
}

export async function logoutSession(rawRefresh?: string, userId?: string, requestId?: string) {
  if (rawRefresh) {
    const existing = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(rawRefresh) },
    });
    if (existing) {
      await prisma.refreshToken.updateMany({
        where: { tokenFamilyId: existing.tokenFamilyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  }
  if (userId) {
    await recordAuditLog({
      userId,
      action: 'LOGOUT',
      entityType: 'AUTH',
      entityId: userId,
      description: 'Administrator signed out',
      requestId,
    });
  }
}

export async function logoutAllSessions(userId: string, requestId?: string) {
  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await recordAuditLog(
      {
        userId,
        action: 'LOGOUT_ALL',
        entityType: 'AUTH',
        entityId: userId,
        description: 'Revoked all active administrator sessions',
        requestId,
      },
      tx,
    );
  });
}

export async function changeAdminPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  requestId?: string,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new UnauthorizedError('User not found');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Current password is incorrect', 'INVALID_CREDENTIALS');
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  const rawRefresh = createRawRefreshToken();
  const familyId = crypto.randomUUID();
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash, passwordChangedAt: now },
    });
    await tx.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: now },
    });
    await tx.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawRefresh),
        tokenFamilyId: familyId,
        expiresAt: refreshExpiryDate(),
      },
    });
    await recordAuditLog(
      {
        userId: user.id,
        action: 'PASSWORD_CHANGE',
        entityType: 'AUTH',
        entityId: user.id,
        description: 'Administrator password changed and prior sessions revoked',
        requestId,
      },
      tx,
    );
  });

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    displayName: user.displayName,
  });
  return { accessToken, refreshToken: rawRefresh };
}

export async function getAdminProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      displayName: true,
      lastLoginAt: true,
      passwordChangedAt: true,
      createdAt: true,
    },
  });
  if (!user) throw new UnauthorizedError('Session user not found');
  return user;
}
