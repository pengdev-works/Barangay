import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { ConflictError, ForbiddenError, NotFoundError } from '../helpers/errors';
import { parsePagination, paginatedMeta, PaginationQuery } from '../helpers/pagination';
import { recordAuditLog } from '../helpers/audit';
import { Prisma } from '@prisma/client';

export async function listPublicBarangays() {
  return prisma.barangay.findMany({
    where: { status: 'ACTIVE' },
    select: {
      id: true,
      code: true,
      name: true,
      address: true,
      contactEmail: true,
      contactPhone: true,
    },
    orderBy: { name: 'asc' },
  });
}

export async function listBarangays(query: PaginationQuery & { search?: string; status?: string }) {
  const { page, limit, skip, sortOrder } = parsePagination(query);
  const where: Prisma.BarangayWhereInput = {};

  if (query.status === 'ACTIVE' || query.status === 'INACTIVE') {
    where.status = query.status;
  }
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { code: { contains: query.search, mode: 'insensitive' } },
      { address: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.barangay.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: sortOrder === 'desc' ? 'desc' : 'asc' },
      include: {
        _count: {
          select: {
            residents: true,
            households: true,
            certificateRequests: true,
            users: true,
          },
        },
      },
    }),
    prisma.barangay.count({ where }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}

export async function getBarangayById(id: string, actorRole: string, actorBarangayId: string | null) {
  if (actorRole !== 'MUNICIPAL_ADMIN' && actorBarangayId !== id) {
    throw ForbiddenError('Cannot access another barangay profile');
  }

  const barangay = await prisma.barangay.findUnique({
    where: { id },
    include: {
      users: {
        where: { role: { in: ['BARANGAY_CAPTAIN', 'BARANGAY_STAFF'] } },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          accountStatus: true,
        },
      },
      _count: {
        select: { residents: true, households: true, certificateRequests: true },
      },
    },
  });

  if (!barangay) {
    throw NotFoundError('Barangay not found');
  }
  return barangay;
}

export async function createBarangay(
  input: {
    code: string;
    name: string;
    address: string;
    contactEmail?: string;
    contactPhone?: string;
    settings?: Record<string, unknown>;
  },
  actorId: string
) {
  const existing = await prisma.barangay.findFirst({
    where: { OR: [{ code: input.code }, { name: input.name }] },
  });
  if (existing) {
    throw ConflictError('A barangay with this code or name already exists');
  }

  const barangay = await prisma.$transaction(async (tx) => {
    const created = await tx.barangay.create({
      data: {
        code: input.code,
        name: input.name,
        address: input.address,
        contactEmail: input.contactEmail || null,
        contactPhone: input.contactPhone || null,
        settings: (input.settings as Prisma.InputJsonValue) ?? {},
      },
    });

    // Seed default configurable document types for the new barangay
    await tx.documentType.createMany({
      data: [
        {
          barangayId: created.id,
          code: 'BRGY_CLEARANCE',
          name: 'Barangay Clearance',
          description: 'General purpose barangay clearance certificate',
          fee: 50,
          templateKey: 'BARANGAY_CLEARANCE',
          requirements: 'Valid ID, Cedula',
        },
        {
          barangayId: created.id,
          code: 'CERT_RESIDENCY',
          name: 'Certificate of Residency',
          description: 'Certifies bonafide residency in the barangay',
          fee: 50,
          templateKey: 'CERTIFICATE_OF_RESIDENCY',
          requirements: 'Valid ID',
        },
        {
          barangayId: created.id,
          code: 'CERT_INDIGENCY',
          name: 'Certificate of Indigency',
          description: 'Certifies indigent status for medical, educational, or legal assistance',
          fee: 0,
          templateKey: 'CERTIFICATE_OF_INDIGENCY',
          requirements: 'None',
        },
      ],
    });

    await recordAuditLog(
      {
        userId: actorId,
        barangayId: created.id,
        action: 'BARANGAY_CREATED',
        entityType: 'Barangay',
        entityId: created.id,
        summary: `Registered barangay ${created.name} (${created.code}).`,
      },
      tx
    );

    return created;
  });

  return barangay;
}

export async function updateBarangay(
  id: string,
  input: {
    name?: string;
    address?: string;
    contactEmail?: string | null;
    contactPhone?: string | null;
    settings?: Record<string, unknown>;
  },
  actorId: string,
  actorRole: string,
  actorBarangayId: string | null
) {
  if (actorRole !== 'MUNICIPAL_ADMIN' && actorBarangayId !== id) {
    throw ForbiddenError('Cannot update another barangay');
  }

  const updated = await prisma.barangay.update({
    where: { id },
    data: {
      ...(input.name !== undefined && actorRole === 'MUNICIPAL_ADMIN' ? { name: input.name } : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
      ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail || null } : {}),
      ...(input.contactPhone !== undefined ? { contactPhone: input.contactPhone || null } : {}),
      ...(input.settings !== undefined ? { settings: input.settings as Prisma.InputJsonValue } : {}),
    },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId: id,
    action: 'BARANGAY_UPDATED',
    entityType: 'Barangay',
    entityId: id,
    summary: `Updated barangay profile for ${updated.name}.`,
  });

  return updated;
}

export async function updateBarangayStatus(id: string, status: 'ACTIVE' | 'INACTIVE', actorId: string) {
  const updated = await prisma.barangay.update({
    where: { id },
    data: { status },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId: id,
    action: 'BARANGAY_STATUS_CHANGED',
    entityType: 'Barangay',
    entityId: id,
    summary: `Set barangay ${updated.name} status to ${status}.`,
  });

  return updated;
}

export async function assignBarangayOfficial(
  barangayId: string,
  input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: 'BARANGAY_CAPTAIN' | 'BARANGAY_STAFF';
  },
  actorId: string
) {
  const barangay = await prisma.barangay.findUnique({ where: { id: barangayId } });
  if (!barangay) {
    throw NotFoundError('Barangay not found');
  }

  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw ConflictError('A user with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const official = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      role: input.role,
      barangayId,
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
    barangayId,
    action: 'OFFICIAL_ASSIGNED',
    entityType: 'User',
    entityId: official.id,
    summary: `Assigned ${official.role} to ${barangay.name}.`,
  });

  return official;
}
