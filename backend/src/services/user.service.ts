import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../helpers/errors';
import { parsePagination, paginatedMeta, PaginationQuery } from '../helpers/pagination';
import { recordAuditLog } from '../helpers/audit';
import { Prisma, UserRole } from '@prisma/client';

export async function listUsers(
  query: PaginationQuery & { search?: string; role?: string; barangayId?: string; accountStatus?: string },
  actor: { role: UserRole; barangayId: string | null }
) {
  const { page, limit, skip, sortOrder } = parsePagination(query);
  const where: Prisma.UserWhereInput = {};

  if (actor.role !== 'MUNICIPAL_ADMIN') {
    where.barangayId = actor.barangayId;
  } else if (query.barangayId) {
    where.barangayId = query.barangayId;
  }

  if (query.role) {
    where.role = query.role as UserRole;
  }
  if (query.accountStatus) {
    where.accountStatus = query.accountStatus as 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  }
  if (query.search) {
    where.OR = [
      { firstName: { contains: query.search, mode: 'insensitive' } },
      { lastName: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: sortOrder },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        barangayId: true,
        accountStatus: true,
        lastLoginAt: true,
        createdAt: true,
        barangay: { select: { id: true, name: true, code: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}

export async function createOfficialUser(
  input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: 'MUNICIPAL_ADMIN' | 'BARANGAY_CAPTAIN' | 'BARANGAY_STAFF';
    barangayId?: string | null;
  },
  actorId: string
) {
  if (input.role !== 'MUNICIPAL_ADMIN' && !input.barangayId) {
    throw BadRequestError('Barangay officials must be assigned to a barangay');
  }

  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw ConflictError('Email is already registered');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      role: input.role,
      barangayId: input.role === 'MUNICIPAL_ADMIN' ? null : input.barangayId ?? null,
      accountStatus: 'ACTIVE',
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      barangayId: true,
      accountStatus: true,
      createdAt: true,
    },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId: user.barangayId,
    action: 'USER_CREATED',
    entityType: 'User',
    entityId: user.id,
    summary: `Created ${user.role} account.`,
  });

  return user;
}

export async function updateUser(
  id: string,
  input: {
    firstName?: string;
    lastName?: string;
    role?: 'MUNICIPAL_ADMIN' | 'BARANGAY_CAPTAIN' | 'BARANGAY_STAFF';
    barangayId?: string | null;
  },
  actorId: string
) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw NotFoundError('User not found');
  }

  const nextRole = input.role ?? existing.role;
  const nextBarangayId =
    nextRole === 'MUNICIPAL_ADMIN' ? null : input.barangayId !== undefined ? input.barangayId : existing.barangayId;

  if (nextRole !== 'MUNICIPAL_ADMIN' && !nextBarangayId) {
    throw BadRequestError('Barangay officials must be assigned to a barangay');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(input.firstName ? { firstName: input.firstName } : {}),
      ...(input.lastName ? { lastName: input.lastName } : {}),
      ...(input.role ? { role: input.role } : {}),
      barangayId: nextBarangayId,
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      barangayId: true,
      accountStatus: true,
    },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId: updated.barangayId,
    action: 'USER_UPDATED',
    entityType: 'User',
    entityId: updated.id,
    summary: `Updated user account (${updated.role}).`,
  });

  return updated;
}

export async function updateUserStatus(
  id: string,
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION',
  actorId: string
) {
  if (id === actorId && accountStatus === 'SUSPENDED') {
    throw ForbiddenError('You cannot suspend your own account');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { accountStatus },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      barangayId: true,
      accountStatus: true,
    },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId: updated.barangayId,
    action: 'USER_STATUS_CHANGED',
    entityType: 'User',
    entityId: updated.id,
    summary: `Changed user account status to ${accountStatus}.`,
  });

  return updated;
}
