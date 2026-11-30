import { BlotterStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequestError, ForbiddenError, NotFoundError } from '../helpers/errors';
import { parsePagination, paginatedMeta, PaginationQuery } from '../helpers/pagination';
import { generateReferenceNumber } from '../helpers/refGenerator';
import { recordAuditLog } from '../helpers/audit';

export async function listBlotters(
  barangayId: string,
  query: PaginationQuery & { status?: string; search?: string }
) {
  const { page, limit, skip, sortOrder } = parsePagination(query);
  const where: Prisma.BlotterRecordWhereInput = { barangayId };

  if (query.status) {
    where.status = query.status as BlotterStatus;
  }
  if (query.search) {
    where.OR = [
      { caseNumber: { contains: query.search, mode: 'insensitive' } },
      { complainantName: { contains: query.search, mode: 'insensitive' } },
      { respondentName: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.blotterRecord.findMany({
      where,
      skip,
      take: limit,
      orderBy: { incidentDate: sortOrder },
      include: {
        recordedBy: { select: { id: true, firstName: true, lastName: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.blotterRecord.count({ where }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}

export async function getBlotterById(id: string, barangayId: string) {
  const record = await prisma.blotterRecord.findUnique({
    where: { id },
    include: {
      recordedBy: { select: { id: true, firstName: true, lastName: true } },
      assignedTo: { select: { id: true, firstName: true, lastName: true } },
    },
  });
  if (!record) throw NotFoundError('Blotter record not found');
  if (record.barangayId !== barangayId) throw ForbiddenError('Cross-barangay access denied');
  return record;
}

export async function createBlotter(
  barangayId: string,
  actorId: string,
  input: {
    complaintId?: string | null;
    incidentDate: Date;
    incidentLocation: string;
    complainantName: string;
    respondentName: string;
    narrative: string;
    actionTaken?: string;
    assignedToId?: string | null;
  }
) {
  if (input.complaintId) {
    const complaint = await prisma.complaint.findUnique({ where: { id: input.complaintId } });
    if (!complaint || complaint.barangayId !== barangayId) {
      throw BadRequestError('Linked complaint does not belong to this barangay');
    }
  }

  const caseNumber = generateReferenceNumber('BLT');
  const history = [
    {
      timestamp: new Date().toISOString(),
      actorId,
      action: 'CASE_RECORDED',
      note: input.actionTaken || 'Initial blotter entry recorded',
    },
  ];

  const created = await prisma.blotterRecord.create({
    data: {
      caseNumber,
      barangayId,
      complaintId: input.complaintId || null,
      incidentDate: input.incidentDate,
      incidentLocation: input.incidentLocation,
      complainantName: input.complainantName,
      respondentName: input.respondentName,
      narrative: input.narrative,
      actionTaken: input.actionTaken ?? null,
      recordedById: actorId,
      assignedToId: input.assignedToId || null,
      actionHistory: history,
    },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId,
    action: 'BLOTTER_CREATED',
    entityType: 'BlotterRecord',
    entityId: created.id,
    summary: `Recorded confidential blotter case ${caseNumber}.`,
  });

  return created;
}

export async function updateBlotter(
  id: string,
  barangayId: string,
  actorId: string,
  input: {
    status?: BlotterStatus;
    actionTaken?: string;
    assignedToId?: string | null;
    actionNote?: string;
  }
) {
  const existing = await prisma.blotterRecord.findUnique({ where: { id } });
  if (!existing) throw NotFoundError('Blotter record not found');
  if (existing.barangayId !== barangayId) throw ForbiddenError('Cross-barangay access denied');

  const currentHistory = Array.isArray(existing.actionHistory) ? existing.actionHistory : [];
  const nextHistory = [
    ...currentHistory,
    {
      timestamp: new Date().toISOString(),
      actorId,
      action: input.status ? `STATUS_${input.status}` : 'CASE_UPDATED',
      note: input.actionNote || input.actionTaken || 'Blotter record updated',
    },
  ];

  const updated = await prisma.blotterRecord.update({
    where: { id },
    data: {
      ...(input.status ? { status: input.status } : {}),
      ...(input.actionTaken !== undefined ? { actionTaken: input.actionTaken } : {}),
      ...(input.assignedToId !== undefined ? { assignedToId: input.assignedToId } : {}),
      actionHistory: nextHistory as Prisma.InputJsonValue,
    },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId,
    action: 'BLOTTER_UPDATED',
    entityType: 'BlotterRecord',
    entityId: id,
    summary: `Updated blotter case ${existing.caseNumber}.`,
  });

  return updated;
}
