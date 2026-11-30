import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequestError, ForbiddenError, NotFoundError } from '../helpers/errors';
import { parsePagination, paginatedMeta, PaginationQuery } from '../helpers/pagination';
import { generateReferenceNumber } from '../helpers/refGenerator';
import { recordAuditLog } from '../helpers/audit';

export async function listResidents(
  barangayId: string,
  query: PaginationQuery & {
    search?: string;
    verificationStatus?: string;
    residencyStatus?: string;
    purokOrSitio?: string;
    isArchived?: string;
  }
) {
  const { page, limit, skip, sortOrder } = parsePagination(query);
  const where: Prisma.ResidentWhereInput = {
    barangayId,
    isArchived: query.isArchived === 'true',
  };

  if (query.verificationStatus) {
    where.verificationStatus = query.verificationStatus as 'PENDING' | 'VERIFIED' | 'REJECTED';
  }
  if (query.residencyStatus) {
    where.residencyStatus = query.residencyStatus as 'PERMANENT' | 'TEMPORARY' | 'TRANSFERRED' | 'DECEASED';
  }
  if (query.purokOrSitio) {
    where.purokOrSitio = { contains: query.purokOrSitio, mode: 'insensitive' };
  }
  if (query.search) {
    where.OR = [
      { firstName: { contains: query.search, mode: 'insensitive' } },
      { lastName: { contains: query.search, mode: 'insensitive' } },
      { residentCode: { contains: query.search, mode: 'insensitive' } },
      { address: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.resident.findMany({
      where,
      skip,
      take: limit,
      orderBy: { lastName: sortOrder === 'desc' ? 'desc' : 'asc' },
      include: {
        householdMembership: {
          include: { household: { select: { id: true, householdNumber: true } } },
        },
      },
    }),
    prisma.resident.count({ where }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}

export async function getResidentById(
  id: string,
  actor: { role: string; barangayId: string | null; residentId?: string | null }
) {
  const resident = await prisma.resident.findUnique({
    where: { id },
    include: {
      barangay: { select: { id: true, name: true, code: true } },
      householdMembership: {
        include: { household: true },
      },
    },
  });

  if (!resident) {
    throw NotFoundError('Resident record not found');
  }

  if (actor.role === 'RESIDENT') {
    if (actor.residentId !== resident.id) {
      throw ForbiddenError('You may only view your own resident record');
    }
  } else if (actor.role !== 'MUNICIPAL_ADMIN' && resident.barangayId !== actor.barangayId) {
    throw ForbiddenError('Cannot access resident record from another barangay');
  }

  return resident;
}

export async function createResident(
  barangayId: string,
  input: {
    firstName: string;
    middleName?: string | null;
    lastName: string;
    suffix?: string | null;
    birthDate: Date;
    gender: 'MALE' | 'FEMALE' | 'OTHER';
    civilStatus: 'SINGLE' | 'MARRIED' | 'WIDOWED' | 'SEPARATED';
    contactNumber?: string | null;
    email?: string | null;
    purokOrSitio: string;
    address: string;
    residencyStatus: 'PERMANENT' | 'TEMPORARY' | 'TRANSFERRED' | 'DECEASED';
    isVoter: boolean;
    isIndigent: boolean;
  },
  actorId: string
) {
  const residentCode = generateReferenceNumber('RES');
  const resident = await prisma.resident.create({
    data: {
      barangayId,
      residentCode,
      firstName: input.firstName,
      middleName: input.middleName || null,
      lastName: input.lastName,
      suffix: input.suffix || null,
      birthDate: input.birthDate,
      gender: input.gender,
      civilStatus: input.civilStatus,
      contactNumber: input.contactNumber || null,
      email: input.email || null,
      purokOrSitio: input.purokOrSitio,
      address: input.address,
      residencyStatus: input.residencyStatus,
      isVoter: input.isVoter,
      isIndigent: input.isIndigent,
      verificationStatus: 'VERIFIED',
      verifiedById: actorId,
      verifiedAt: new Date(),
    },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId,
    action: 'RESIDENT_CREATED',
    entityType: 'Resident',
    entityId: resident.id,
    summary: `Created resident record ${resident.residentCode}.`,
  });

  return resident;
}

export async function updateResident(
  id: string,
  barangayId: string,
  input: Record<string, unknown>,
  actorId: string
) {
  const existing = await prisma.resident.findUnique({ where: { id } });
  if (!existing) {
    throw NotFoundError('Resident not found');
  }
  if (existing.barangayId !== barangayId) {
    throw ForbiddenError('Cannot modify resident from another barangay');
  }

  const updated = await prisma.resident.update({
    where: { id },
    data: input,
  });

  await recordAuditLog({
    userId: actorId,
    barangayId,
    action: 'RESIDENT_UPDATED',
    entityType: 'Resident',
    entityId: id,
    summary: `Updated resident record ${existing.residentCode}.`,
  });

  return updated;
}

export async function verifyResident(
  id: string,
  barangayId: string,
  verificationStatus: 'VERIFIED' | 'REJECTED',
  verificationNotes: string | undefined,
  actorId: string
) {
  const existing = await prisma.resident.findUnique({ where: { id } });
  if (!existing) {
    throw NotFoundError('Resident not found');
  }
  if (existing.barangayId !== barangayId) {
    throw ForbiddenError('Cannot verify resident from another barangay');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.resident.update({
      where: { id },
      data: {
        verificationStatus,
        verificationNotes: verificationNotes ?? null,
        verifiedById: actorId,
        verifiedAt: new Date(),
      },
    });

    if (existing.userId) {
      await tx.user.update({
        where: { id: existing.userId },
        data: {
          accountStatus: verificationStatus === 'VERIFIED' ? 'ACTIVE' : 'PENDING_VERIFICATION',
        },
      });

      await tx.notification.create({
        data: {
          userId: existing.userId,
          barangayId,
          title:
            verificationStatus === 'VERIFIED'
              ? 'Resident Account Verified'
              : 'Resident Verification Rejected',
          message:
            verificationStatus === 'VERIFIED'
              ? 'Your resident account has been verified. You can now submit certificate requests and complaints.'
              : `Your verification was not approved. ${verificationNotes || 'Please contact your barangay hall.'}`,
          type: 'VERIFICATION',
          relatedEntityType: 'Resident',
          relatedEntityId: id,
        },
      });
    }

    await recordAuditLog(
      {
        userId: actorId,
        barangayId,
        action: `RESIDENT_${verificationStatus}`,
        entityType: 'Resident',
        entityId: id,
        summary: `Marked resident ${existing.residentCode} as ${verificationStatus}.`,
      },
      tx
    );

    return updated;
  });
}

export async function archiveResident(
  id: string,
  barangayId: string,
  isArchived: boolean,
  actorId: string
) {
  const existing = await prisma.resident.findUnique({ where: { id } });
  if (!existing) {
    throw NotFoundError('Resident not found');
  }
  if (existing.barangayId !== barangayId) {
    throw ForbiddenError('Cannot archive resident from another barangay');
  }
  if (existing.isArchived === isArchived) {
    throw BadRequestError(`Resident is already ${isArchived ? 'archived' : 'active'}`);
  }

  const updated = await prisma.resident.update({
    where: { id },
    data: {
      isArchived,
      archivedAt: isArchived ? new Date() : null,
    },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId,
    action: isArchived ? 'RESIDENT_ARCHIVED' : 'RESIDENT_RESTORED',
    entityType: 'Resident',
    entityId: id,
    summary: `${isArchived ? 'Archived' : 'Restored'} resident ${existing.residentCode}.`,
  });

  return updated;
}
