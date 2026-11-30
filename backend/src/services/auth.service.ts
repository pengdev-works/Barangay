import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../helpers/errors';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../helpers/jwt';
import { generateReferenceNumber } from '../helpers/refGenerator';
import { recordAuditLog } from '../helpers/audit';

const SALT_ROUNDS = 12;

function sanitizeUser(user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  signatureUrl?: string | null;
  role: string;
  barangayId: string | null;
  accountStatus: string;
  barangay?: { id: string; name: string; code: string; status: string } | null;
  resident?: { id: string; verificationStatus: string; residentCode: string } | null;
}) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl ?? null,
    signatureUrl: user.signatureUrl ?? null,
    role: user.role,
    barangayId: user.barangayId,
    accountStatus: user.accountStatus,
    barangay: user.barangay ?? null,
    resident: user.resident ?? null,
  };
}

export async function registerResident(
  input: {
    email: string;
    password: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    suffix?: string;
    barangayId: string;
    birthDate: Date;
    gender: 'MALE' | 'FEMALE' | 'OTHER';
    civilStatus: 'SINGLE' | 'MARRIED' | 'WIDOWED' | 'SEPARATED';
    contactNumber?: string;
    purokOrSitio: string;
    address: string;
  },
  ipAddress?: string
) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw ConflictError('An account with this email already exists.');
  }

  const barangay = await prisma.barangay.findUnique({ where: { id: input.barangayId } });
  if (!barangay || barangay.status !== 'ACTIVE') {
    throw BadRequestError('Selected barangay is invalid or inactive.');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const residentCode = generateReferenceNumber('RES');

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        role: 'RESIDENT',
        barangayId: input.barangayId,
        accountStatus: 'PENDING_VERIFICATION',
      },
    });

    const resident = await tx.resident.create({
      data: {
        barangayId: input.barangayId,
        userId: user.id,
        residentCode,
        firstName: input.firstName,
        middleName: input.middleName,
        lastName: input.lastName,
        suffix: input.suffix,
        birthDate: input.birthDate,
        gender: input.gender,
        civilStatus: input.civilStatus,
        contactNumber: input.contactNumber,
        email: input.email,
        purokOrSitio: input.purokOrSitio,
        address: input.address,
        verificationStatus: 'PENDING',
      },
    });

    // Notify barangay staff/captains of pending verification
    const officials = await tx.user.findMany({
      where: {
        barangayId: input.barangayId,
        role: { in: ['BARANGAY_CAPTAIN', 'BARANGAY_STAFF'] },
        accountStatus: 'ACTIVE',
      },
      select: { id: true },
    });

    if (officials.length > 0) {
      await tx.notification.createMany({
        data: officials.map((o) => ({
          userId: o.id,
          barangayId: input.barangayId,
          title: 'New Resident Verification Request',
          message: `${input.firstName} ${input.lastName} registered and is awaiting verification.`,
          type: 'VERIFICATION',
          relatedEntityType: 'Resident',
          relatedEntityId: resident.id,
        })),
      });
    }

    await recordAuditLog(
      {
        userId: user.id,
        barangayId: input.barangayId,
        action: 'RESIDENT_REGISTERED',
        entityType: 'Resident',
        entityId: resident.id,
        summary: `New resident account registered (${resident.residentCode}) pending verification.`,
        ipAddress,
      },
      tx
    );

    return { user, resident };
  });

  return {
    user: sanitizeUser({
      ...result.user,
      resident: {
        id: result.resident.id,
        verificationStatus: result.resident.verificationStatus,
        residentCode: result.resident.residentCode,
      },
    }),
  };
}

export async function loginUser(email: string, password: string, ipAddress?: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      barangay: { select: { id: true, name: true, code: true, status: true } },
      resident: { select: { id: true, verificationStatus: true, residentCode: true } },
    },
  });

  if (!user) {
    throw UnauthorizedError('Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw UnauthorizedError('Invalid email or password');
  }

  if (user.accountStatus === 'SUSPENDED') {
    throw ForbiddenError('Your account has been suspended. Please contact an administrator.');
  }

  if (user.barangay && user.barangay.status === 'INACTIVE' && user.role !== 'MUNICIPAL_ADMIN') {
    throw ForbiddenError('Your assigned barangay is currently inactive.');
  }

  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    barangayId: user.barangayId,
  });
  const refreshToken = signRefreshToken(user.id);
  const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: { refreshTokenHash, lastLoginAt: new Date() },
  });

  await recordAuditLog({
    userId: user.id,
    barangayId: user.barangayId,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user.id,
    summary: `User ${user.role} logged in.`,
    ipAddress,
  });

  return {
    accessToken,
    refreshToken,
    user: sanitizeUser(user),
  };
}

export async function refreshUserSession(refreshToken: string) {
  let decoded: { sub: string };
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw UnauthorizedError('Invalid or expired refresh token');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    include: {
      barangay: { select: { id: true, name: true, code: true, status: true } },
      resident: { select: { id: true, verificationStatus: true, residentCode: true } },
    },
  });

  if (!user || !user.refreshTokenHash || user.accountStatus === 'SUSPENDED') {
    throw UnauthorizedError('Session is no longer valid');
  }

  const matches = await bcrypt.compare(refreshToken, user.refreshTokenHash);
  if (!matches) {
    throw UnauthorizedError('Invalid refresh token');
  }

  const newAccessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    barangayId: user.barangayId,
  });
  const newRefreshToken = signRefreshToken(user.id);
  const newRefreshHash = await bcrypt.hash(newRefreshToken, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: { refreshTokenHash: newRefreshHash },
  });

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    user: sanitizeUser(user),
  };
}

export async function logoutUser(userId: string) {
  await prisma.user.updateMany({
    where: { id: userId },
    data: { refreshTokenHash: null },
  });
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Do not leak whether email exists
    return { message: 'If an account with that email exists, a password reset link has been generated.' };
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + env.PASSWORD_RESET_EXPIRES_MINUTES * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: expiresAt,
    },
  });

  await recordAuditLog({
    userId: user.id,
    barangayId: user.barangayId,
    action: 'PASSWORD_RESET_REQUESTED',
    entityType: 'User',
    entityId: user.id,
    summary: 'Password reset token requested.',
  });

  return {
    message: 'If an account with that email exists, a password reset link has been generated.',
    ...(env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
  };
}

export async function resetPassword(token: string, newPassword: string) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await prisma.user.findFirst({
    where: {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { gt: new Date() },
    },
  });

  if (!user) {
    throw BadRequestError('Invalid or expired password reset token');
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      refreshTokenHash: null,
    },
  });

  await recordAuditLog({
    userId: user.id,
    barangayId: user.barangayId,
    action: 'PASSWORD_RESET_COMPLETED',
    entityType: 'User',
    entityId: user.id,
    summary: 'User completed password reset.',
  });
}

export async function getCurrentUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      barangay: { select: { id: true, name: true, code: true, address: true, status: true } },
      resident: true,
    },
  });
  if (!user) {
    throw NotFoundError('User not found');
  }
  const { passwordHash: _p, refreshTokenHash: _r, resetTokenHash: _rt, ...safe } = user;
  return safe;
}

export async function updateCurrentUserProfile(
  userId: string,
  input: {
    firstName?: string;
    lastName?: string;
    avatarUrl?: string | null;
    signatureUrl?: string | null;
    contactNumber?: string;
    address?: string;
    purokOrSitio?: string;
  }
) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: {
        ...(input.firstName ? { firstName: input.firstName } : {}),
        ...(input.lastName ? { lastName: input.lastName } : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
        ...(input.signatureUrl !== undefined ? { signatureUrl: input.signatureUrl } : {}),
      },
      include: { resident: true, barangay: { select: { id: true, name: true, code: true, status: true } } },
    });

    if (user.resident && (input.contactNumber || input.address || input.purokOrSitio || input.firstName || input.lastName)) {
      await tx.resident.update({
        where: { id: user.resident.id },
        data: {
          ...(input.firstName ? { firstName: input.firstName } : {}),
          ...(input.lastName ? { lastName: input.lastName } : {}),
          ...(input.contactNumber ? { contactNumber: input.contactNumber } : {}),
          ...(input.address ? { address: input.address } : {}),
          ...(input.purokOrSitio ? { purokOrSitio: input.purokOrSitio } : {}),
        },
      });
    }

    return sanitizeUser(user);
  });
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw NotFoundError('User not found');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw BadRequestError('Current password is incorrect');
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash, refreshTokenHash: null },
  });

  await recordAuditLog({
    userId: user.id,
    barangayId: user.barangayId,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user.id,
    summary: 'User changed account password.',
  });
}
