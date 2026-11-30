import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../helpers/errors';
import { parsePagination, paginatedMeta, PaginationQuery } from '../helpers/pagination';
import { recordAuditLog } from '../helpers/audit';

export async function listHouseholds(
  barangayId: string,
  query: PaginationQuery & { search?: string; purokOrSitio?: string; status?: string }
) {
  const { page, limit, skip, sortOrder } = parsePagination(query);
  const where: Prisma.HouseholdWhereInput = { barangayId };

  if (query.status === 'ACTIVE' || query.status === 'INACTIVE') {
    where.status = query.status;
  }
  if (query.purokOrSitio) {
    where.purokOrSitio = { contains: query.purokOrSitio, mode: 'insensitive' };
  }
  if (query.search) {
    where.OR = [
      { householdNumber: { contains: query.search, mode: 'insensitive' } },
      { address: { contains: query.search, mode: 'insensitive' } },
      { purokOrSitio: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.household.findMany({
      where,
      skip,
      take: limit,
      orderBy: { householdNumber: sortOrder === 'desc' ? 'desc' : 'asc' },
      include: {
        headResident: {
          select: { id: true, firstName: true, lastName: true, residentCode: true },
        },
        _count: { select: { members: true } },
      },
    }),
    prisma.household.count({ where }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}

export async function getHouseholdById(id: string, barangayId: string) {
  const household = await prisma.household.findUnique({
    where: { id },
    include: {
      headResident: {
        select: { id: true, firstName: true, lastName: true, residentCode: true },
      },
      members: {
        include: {
          resident: {
            select: {
              id: true,
              residentCode: true,
              firstName: true,
              middleName: true,
              lastName: true,
              gender: true,
              birthDate: true,
              residencyStatus: true,
            },
          },
        },
        orderBy: [{ isHead: 'desc' }, { joinedAt: 'asc' }],
      },
    },
  });

  if (!household) {
    throw NotFoundError('Household not found');
  }
  if (household.barangayId !== barangayId) {
    throw ForbiddenError('Cannot access household from another barangay');
  }

  return household;
}

export async function createHousehold(
  barangayId: string,
  input: {
    householdNumber: string;
    address: string;
    purokOrSitio: string;
    headResidentId?: string | null;
  },
  actorId: string
) {
  const existing = await prisma.household.findUnique({
    where: {
      barangayId_householdNumber: {
        barangayId,
        householdNumber: input.householdNumber,
      },
    },
  });
  if (existing) {
    throw ConflictError('Household number already exists in this barangay');
  }

  if (input.headResidentId) {
    const head = await prisma.resident.findUnique({ where: { id: input.headResidentId } });
    if (!head || head.barangayId !== barangayId) {
      throw BadRequestError('Selected household head does not belong to this barangay');
    }
  }

  const household = await prisma.$transaction(async (tx) => {
    const created = await tx.household.create({
      data: {
        barangayId,
        householdNumber: input.householdNumber,
        address: input.address,
        purokOrSitio: input.purokOrSitio,
        headResidentId: input.headResidentId || null,
      },
    });

    if (input.headResidentId) {
      await tx.householdMember.upsert({
        where: { residentId: input.headResidentId },
        update: {
          householdId: created.id,
          relationshipToHead: 'Head',
          isHead: true,
        },
        create: {
          householdId: created.id,
          residentId: input.headResidentId,
          relationshipToHead: 'Head',
          isHead: true,
        },
      });
    }

    await recordAuditLog(
      {
        userId: actorId,
        barangayId,
        action: 'HOUSEHOLD_CREATED',
        entityType: 'Household',
        entityId: created.id,
        summary: `Created household ${created.householdNumber}.`,
      },
      tx
    );

    return created;
  });

  return household;
}

export async function updateHousehold(
  id: string,
  barangayId: string,
  input: {
    householdNumber?: string;
    address?: string;
    purokOrSitio?: string;
    headResidentId?: string | null;
    status?: 'ACTIVE' | 'INACTIVE';
  },
  actorId: string
) {
  const existing = await prisma.household.findUnique({ where: { id } });
  if (!existing) throw NotFoundError('Household not found');
  if (existing.barangayId !== barangayId) {
    throw ForbiddenError('Cannot modify household from another barangay');
  }

  const updated = await prisma.household.update({
    where: { id },
    data: input,
  });

  await recordAuditLog({
    userId: actorId,
    barangayId,
    action: 'HOUSEHOLD_UPDATED',
    entityType: 'Household',
    entityId: id,
    summary: `Updated household ${updated.householdNumber}.`,
  });

  return updated;
}

export async function addHouseholdMember(
  householdId: string,
  barangayId: string,
  input: { residentId: string; relationshipToHead: string; isHead: boolean },
  actorId: string
) {
  const household = await prisma.household.findUnique({ where: { id: householdId } });
  if (!household) throw NotFoundError('Household not found');
  if (household.barangayId !== barangayId) {
    throw ForbiddenError('Cannot modify household from another barangay');
  }

  const resident = await prisma.resident.findUnique({ where: { id: input.residentId } });
  if (!resident || resident.barangayId !== barangayId) {
    throw BadRequestError('Resident does not belong to this barangay');
  }

  const existingMembership = await prisma.householdMember.findUnique({
    where: { residentId: input.residentId },
  });
  if (existingMembership && existingMembership.householdId !== householdId) {
    throw ConflictError('Resident is already assigned to another household');
  }

  return prisma.$transaction(async (tx) => {
    if (input.isHead) {
      await tx.householdMember.updateMany({
        where: { householdId, isHead: true },
        data: { isHead: false },
      });
      await tx.household.update({
        where: { id: householdId },
        data: { headResidentId: input.residentId },
      });
    }

    const member = await tx.householdMember.upsert({
      where: { residentId: input.residentId },
      update: {
        relationshipToHead: input.relationshipToHead,
        isHead: input.isHead,
      },
      create: {
        householdId,
        residentId: input.residentId,
        relationshipToHead: input.relationshipToHead,
        isHead: input.isHead,
      },
      include: {
        resident: { select: { id: true, firstName: true, lastName: true, residentCode: true } },
      },
    });

    await recordAuditLog(
      {
        userId: actorId,
        barangayId,
        action: 'HOUSEHOLD_MEMBER_ADDED',
        entityType: 'Household',
        entityId: householdId,
        summary: `Added resident ${resident.residentCode} to household ${household.householdNumber}.`,
      },
      tx
    );

    return member;
  });
}

export async function removeHouseholdMember(
  householdId: string,
  memberId: string,
  barangayId: string,
  actorId: string
) {
  const household = await prisma.household.findUnique({ where: { id: householdId } });
  if (!household) throw NotFoundError('Household not found');
  if (household.barangayId !== barangayId) {
    throw ForbiddenError('Cannot modify household from another barangay');
  }

  const member = await prisma.householdMember.findUnique({ where: { id: memberId } });
  if (!member || member.householdId !== householdId) {
    throw NotFoundError('Household member not found');
  }

  await prisma.$transaction(async (tx) => {
    await tx.householdMember.delete({ where: { id: memberId } });
    if (household.headResidentId === member.residentId) {
      await tx.household.update({
        where: { id: householdId },
        data: { headResidentId: null },
      });
    }

    await recordAuditLog(
      {
        userId: actorId,
        barangayId,
        action: 'HOUSEHOLD_MEMBER_REMOVED',
        entityType: 'Household',
        entityId: householdId,
        summary: `Removed member from household ${household.householdNumber}.`,
      },
      tx
    );
  });
}
