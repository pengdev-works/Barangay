import { ComplaintStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequestError, ForbiddenError, NotFoundError } from '../helpers/errors';
import { parsePagination, paginatedMeta, PaginationQuery } from '../helpers/pagination';
import { generateReferenceNumber } from '../helpers/refGenerator';
import { recordAuditLog } from '../helpers/audit';

export async function listComplaints(
  barangayId: string,
  actor: { role: string; residentId?: string | null },
  query: PaginationQuery & { status?: string; search?: string }
) {
  const { page, limit, skip, sortOrder } = parsePagination(query);
  const where: Prisma.ComplaintWhereInput = { barangayId };

  if (actor.role === 'RESIDENT') {
    if (!actor.residentId) return { items: [], meta: paginatedMeta(0, page, limit) };
    where.complainantId = actor.residentId;
  }

  if (query.status) {
    where.status = query.status as ComplaintStatus;
  }
  if (query.search) {
    where.OR = [
      { referenceNumber: { contains: query.search, mode: 'insensitive' } },
      { subject: { contains: query.search, mode: 'insensitive' } },
      { category: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.complaint.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: sortOrder },
      include: {
        complainant: { select: { id: true, firstName: true, lastName: true, residentCode: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, role: true } },
      },
    }),
    prisma.complaint.count({ where }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}

export async function getComplaintById(
  id: string,
  barangayId: string,
  actor: { role: string; residentId?: string | null }
) {
  const complaint = await prisma.complaint.findUnique({
    where: { id },
    include: {
      complainant: { select: { id: true, firstName: true, lastName: true, residentCode: true } },
      assignedTo: { select: { id: true, firstName: true, lastName: true, role: true } },
    },
  });

  if (!complaint) throw NotFoundError('Complaint not found');
  if (complaint.barangayId !== barangayId) throw ForbiddenError('Cross-barangay access denied');
  if (actor.role === 'RESIDENT' && complaint.complainantId !== actor.residentId) {
    throw ForbiddenError('You may only view your own complaints');
  }

  return complaint;
}

export async function createComplaint(
  barangayId: string,
  actor: { id: string; residentId?: string | null },
  input: {
    subject: string;
    description: string;
    category: string;
    incidentDate: Date;
    incidentLocation: string;
  }
) {
  if (!actor.residentId) {
    throw BadRequestError('Only verified residents can submit complaints');
  }

  const referenceNumber = generateReferenceNumber('CMP');
  const created = await prisma.complaint.create({
    data: {
      referenceNumber,
      barangayId,
      complainantId: actor.residentId,
      subject: input.subject,
      description: input.description,
      category: input.category,
      incidentDate: input.incidentDate,
      incidentLocation: input.incidentLocation,
      status: 'SUBMITTED',
    },
  });

  await recordAuditLog({
    userId: actor.id,
    barangayId,
    action: 'COMPLAINT_SUBMITTED',
    entityType: 'Complaint',
    entityId: created.id,
    summary: `Submitted complaint ${referenceNumber}.`,
  });

  return created;
}

export async function assignComplaint(
  id: string,
  barangayId: string,
  assignedToId: string,
  actorId: string
) {
  const existing = await prisma.complaint.findUnique({ where: { id } });
  if (!existing) throw NotFoundError('Complaint not found');
  if (existing.barangayId !== barangayId) throw ForbiddenError('Cross-barangay access denied');

  const assignee = await prisma.user.findUnique({ where: { id: assignedToId } });
  if (!assignee || assignee.barangayId !== barangayId) {
    throw BadRequestError('Assignee must belong to the same barangay');
  }

  const updated = await prisma.complaint.update({
    where: { id },
    data: { assignedToId, status: 'ASSIGNED' },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId,
    action: 'COMPLAINT_ASSIGNED',
    entityType: 'Complaint',
    entityId: id,
    summary: `Assigned complaint ${existing.referenceNumber} to ${assignee.firstName} ${assignee.lastName}.`,
  });

  return updated;
}

export async function updateComplaintStatus(
  id: string,
  barangayId: string,
  status: 'UNDER_REVIEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'DISMISSED',
  resolutionNotes: string | undefined,
  actorId: string
) {
  const existing = await prisma.complaint.findUnique({
    where: { id },
    include: { complainant: { select: { userId: true } } },
  });
  if (!existing) throw NotFoundError('Complaint not found');
  if (existing.barangayId !== barangayId) throw ForbiddenError('Cross-barangay access denied');

  return prisma.$transaction(async (tx) => {
    const updated = await tx.complaint.update({
      where: { id },
      data: {
        status,
        resolutionNotes: resolutionNotes ?? existing.resolutionNotes,
        resolvedAt: status === 'RESOLVED' || status === 'DISMISSED' ? new Date() : existing.resolvedAt,
      },
    });

    if (existing.complainant.userId) {
      await tx.notification.create({
        data: {
          userId: existing.complainant.userId,
          barangayId,
          title: 'Complaint Status Updated',
          message: `Your complaint (${existing.referenceNumber}) is now ${status.replace(/_/g, ' ')}.`,
          type: 'COMPLAINT_UPDATE',
          relatedEntityType: 'Complaint',
          relatedEntityId: id,
        },
      });
    }

    await recordAuditLog(
      {
        userId: actorId,
        barangayId,
        action: 'COMPLAINT_STATUS_UPDATED',
        entityType: 'Complaint',
        entityId: id,
        summary: `Updated complaint ${existing.referenceNumber} status to ${status}.`,
      },
      tx
    );

    return updated;
  });
}
