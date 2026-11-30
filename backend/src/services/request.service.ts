import { Prisma, RequestStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequestError, ForbiddenError, NotFoundError } from '../helpers/errors';
import { parsePagination, paginatedMeta, PaginationQuery } from '../helpers/pagination';
import { generateReferenceNumber } from '../helpers/refGenerator';
import { recordAuditLog } from '../helpers/audit';

export async function listRequests(
  barangayId: string,
  actor: { role: string; residentId?: string | null },
  query: PaginationQuery & { status?: string; documentTypeId?: string; search?: string }
) {
  const { page, limit, skip, sortOrder } = parsePagination(query);
  const where: Prisma.CertificateRequestWhereInput = { barangayId };

  if (actor.role === 'RESIDENT') {
    if (!actor.residentId) {
      return { items: [], meta: paginatedMeta(0, page, limit) };
    }
    where.residentId = actor.residentId;
  }

  if (query.status) {
    where.status = query.status as RequestStatus;
  }
  if (query.documentTypeId) {
    where.documentTypeId = query.documentTypeId;
  }
  if (query.search) {
    where.OR = [
      { referenceNumber: { contains: query.search, mode: 'insensitive' } },
      { purpose: { contains: query.search, mode: 'insensitive' } },
      { resident: { lastName: { contains: query.search, mode: 'insensitive' } } },
      { resident: { firstName: { contains: query.search, mode: 'insensitive' } } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.certificateRequest.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: sortOrder },
      include: {
        documentType: { select: { id: true, name: true, code: true, fee: true, templateKey: true } },
        resident: {
          select: {
            id: true,
            residentCode: true,
            firstName: true,
            middleName: true,
            lastName: true,
            suffix: true,
            purokOrSitio: true,
            address: true,
            birthDate: true,
            civilStatus: true,
          },
        },
      },
    }),
    prisma.certificateRequest.count({ where }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}

export async function getRequestById(
  id: string,
  barangayId: string,
  actor: { role: string; residentId?: string | null }
) {
  const reqRecord = await prisma.certificateRequest.findUnique({
    where: { id },
    include: {
      barangay: { select: { id: true, name: true, code: true, address: true, contactPhone: true } },
      documentType: true,
      resident: true,
      reviewedBy: { select: { id: true, firstName: true, lastName: true, role: true } },
      approvedBy: { select: { id: true, firstName: true, lastName: true, role: true, signatureUrl: true } },
      preparedBy: { select: { id: true, firstName: true, lastName: true, role: true } },
      releasedBy: { select: { id: true, firstName: true, lastName: true, role: true } },
      statusHistory: {
        include: { changedBy: { select: { id: true, firstName: true, lastName: true, role: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!reqRecord) throw NotFoundError('Certificate request not found');
  if (reqRecord.barangayId !== barangayId) {
    throw ForbiddenError('Cannot access certificate request from another barangay');
  }
  if (actor.role === 'RESIDENT' && reqRecord.residentId !== actor.residentId) {
    throw ForbiddenError('You may only view your own certificate requests');
  }

  return reqRecord;
}

export async function createRequest(
  barangayId: string,
  actor: { id: string; role: string; residentId?: string | null },
  input: { documentTypeId: string; purpose: string; residentId?: string }
) {
  const targetResidentId = actor.role === 'RESIDENT' ? actor.residentId : input.residentId;
  if (!targetResidentId) {
    throw BadRequestError('Resident ID is required');
  }

  const resident = await prisma.resident.findUnique({ where: { id: targetResidentId } });
  if (!resident || resident.barangayId !== barangayId) {
    throw ForbiddenError('Resident does not belong to this barangay');
  }
  if (resident.verificationStatus !== 'VERIFIED') {
    throw ForbiddenError('Resident must be verified before requesting official documents');
  }

  const docType = await prisma.documentType.findUnique({ where: { id: input.documentTypeId } });
  if (!docType || docType.barangayId !== barangayId || !docType.isActive) {
    throw BadRequestError('Selected document type is unavailable in this barangay');
  }

  const referenceNumber = generateReferenceNumber('REQ');

  return prisma.$transaction(async (tx) => {
    const created = await tx.certificateRequest.create({
      data: {
        referenceNumber,
        barangayId,
        residentId: resident.id,
        documentTypeId: docType.id,
        purpose: input.purpose,
        status: 'SUBMITTED',
      },
      include: {
        documentType: { select: { id: true, name: true, code: true, fee: true } },
      },
    });

    await tx.requestStatusHistory.create({
      data: {
        requestId: created.id,
        fromStatus: null,
        toStatus: 'SUBMITTED',
        changedById: actor.id,
        remarks: 'Request submitted',
      },
    });

    const officials = await tx.user.findMany({
      where: {
        barangayId,
        role: { in: ['BARANGAY_CAPTAIN', 'BARANGAY_STAFF'] },
        accountStatus: 'ACTIVE',
      },
      select: { id: true },
    });

    if (officials.length > 0) {
      await tx.notification.createMany({
        data: officials.map((o) => ({
          userId: o.id,
          barangayId,
          title: 'New Certificate Request',
          message: `${resident.firstName} ${resident.lastName} requested ${docType.name} (${referenceNumber}).`,
          type: 'REQUEST_SUBMITTED',
          relatedEntityType: 'CertificateRequest',
          relatedEntityId: created.id,
        })),
      });
    }

    await recordAuditLog(
      {
        userId: actor.id,
        barangayId,
        action: 'REQUEST_SUBMITTED',
        entityType: 'CertificateRequest',
        entityId: created.id,
        summary: `Submitted ${docType.name} request (${referenceNumber}).`,
      },
      tx
    );

    return created;
  });
}

export async function reviewRequest(
  id: string,
  barangayId: string,
  actorId: string,
  remarks?: string
) {
  const existing = await prisma.certificateRequest.findUnique({ where: { id } });
  if (!existing) throw NotFoundError('Request not found');
  if (existing.barangayId !== barangayId) throw ForbiddenError('Cross-barangay access denied');

  if (existing.status !== 'SUBMITTED' && existing.status !== 'CORRECTION_REQUIRED') {
    throw BadRequestError(`Cannot review a request in ${existing.status} status`);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.certificateRequest.update({
      where: { id },
      data: {
        status: 'UNDER_REVIEW',
        reviewedById: actorId,
        reviewedAt: new Date(),
        remarks: remarks ?? existing.remarks,
      },
    });

    await tx.requestStatusHistory.create({
      data: {
        requestId: id,
        fromStatus: existing.status,
        toStatus: 'UNDER_REVIEW',
        changedById: actorId,
        remarks: remarks || 'Reviewed by barangay staff',
      },
    });

    const captains = await tx.user.findMany({
      where: {
        barangayId,
        role: 'BARANGAY_CAPTAIN',
        accountStatus: 'ACTIVE',
      },
      select: { id: true },
    });

    if (captains.length > 0) {
      await tx.notification.createMany({
        data: captains.map((c) => ({
          userId: c.id,
          barangayId,
          title: 'Request Ready for Captain Approval',
          message: `Certificate request ${existing.referenceNumber} has been reviewed and awaits your approval.`,
          type: 'REQUEST_REVIEWED',
          relatedEntityType: 'CertificateRequest',
          relatedEntityId: id,
        })),
      });
    }

    await recordAuditLog(
      {
        userId: actorId,
        barangayId,
        action: 'REQUEST_REVIEWED',
        entityType: 'CertificateRequest',
        entityId: id,
        summary: `Moved request ${existing.referenceNumber} to UNDER_REVIEW.`,
      },
      tx
    );

    return updated;
  });
}

export async function decideRequest(
  id: string,
  barangayId: string,
  actorId: string,
  decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED',
  remarks?: string
) {
  const existing = await prisma.certificateRequest.findUnique({
    where: { id },
    include: { resident: { select: { userId: true } }, documentType: { select: { name: true } } },
  });
  if (!existing) throw NotFoundError('Request not found');
  if (existing.barangayId !== barangayId) throw ForbiddenError('Cross-barangay access denied');

  if (existing.status !== 'UNDER_REVIEW' && existing.status !== 'SUBMITTED') {
    throw BadRequestError(`Cannot make approval decision on a request in ${existing.status} status`);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.certificateRequest.update({
      where: { id },
      data: {
        status: decision,
        approvedById: actorId,
        approvedAt: new Date(),
        remarks: remarks ?? existing.remarks,
      },
    });

    await tx.requestStatusHistory.create({
      data: {
        requestId: id,
        fromStatus: existing.status,
        toStatus: decision,
        changedById: actorId,
        remarks: remarks || `Request ${decision.toLowerCase()}`,
      },
    });

    if (existing.resident.userId) {
      await tx.notification.create({
        data: {
          userId: existing.resident.userId,
          barangayId,
          title: `Request ${decision.replace(/_/g, ' ')}`,
          message: `Your ${existing.documentType.name} (${existing.referenceNumber}) status is now ${decision.replace(/_/g, ' ')}. ${remarks || ''}`.trim(),
          type: 'REQUEST_UPDATE',
          relatedEntityType: 'CertificateRequest',
          relatedEntityId: id,
        },
      });
    }

    await recordAuditLog(
      {
        userId: actorId,
        barangayId,
        action: `REQUEST_${decision}`,
        entityType: 'CertificateRequest',
        entityId: id,
        summary: `Request ${existing.referenceNumber} marked ${decision}.`,
      },
      tx
    );

    return updated;
  });
}

export async function prepareRequest(
  id: string,
  barangayId: string,
  actorId: string,
  targetStatus: 'PREPARED' | 'READY_FOR_RELEASE',
  remarks?: string
) {
  const existing = await prisma.certificateRequest.findUnique({
    where: { id },
    include: { resident: { select: { userId: true } }, documentType: { select: { name: true } } },
  });
  if (!existing) throw NotFoundError('Request not found');
  if (existing.barangayId !== barangayId) throw ForbiddenError('Cross-barangay access denied');

  if (existing.status !== 'APPROVED' && existing.status !== 'PREPARED') {
    throw BadRequestError('Request must be approved before preparation');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.certificateRequest.update({
      where: { id },
      data: {
        status: targetStatus,
        preparedById: actorId,
        preparedAt: new Date(),
        remarks: remarks ?? existing.remarks,
      },
    });

    await tx.requestStatusHistory.create({
      data: {
        requestId: id,
        fromStatus: existing.status,
        toStatus: targetStatus,
        changedById: actorId,
        remarks: remarks || `Document ${targetStatus.toLowerCase().replace(/_/g, ' ')}`,
      },
    });

    if (targetStatus === 'READY_FOR_RELEASE' && existing.resident.userId) {
      await tx.notification.create({
        data: {
          userId: existing.resident.userId,
          barangayId,
          title: 'Document Ready for Release',
          message: `Your ${existing.documentType.name} (${existing.referenceNumber}) is ready for pickup at the Barangay Hall.`,
          type: 'REQUEST_READY',
          relatedEntityType: 'CertificateRequest',
          relatedEntityId: id,
        },
      });
    }

    await recordAuditLog(
      {
        userId: actorId,
        barangayId,
        action: `REQUEST_${targetStatus}`,
        entityType: 'CertificateRequest',
        entityId: id,
        summary: `Request ${existing.referenceNumber} marked ${targetStatus}.`,
      },
      tx
    );

    return updated;
  });
}

export async function releaseRequest(
  id: string,
  barangayId: string,
  actorId: string,
  orNumber?: string,
  remarks?: string
) {
  const existing = await prisma.certificateRequest.findUnique({
    where: { id },
    include: { resident: { select: { userId: true } }, documentType: { select: { name: true } } },
  });
  if (!existing) throw NotFoundError('Request not found');
  if (existing.barangayId !== barangayId) throw ForbiddenError('Cross-barangay access denied');

  if (existing.status !== 'READY_FOR_RELEASE' && existing.status !== 'PREPARED') {
    throw BadRequestError('Document must be prepared or ready for release before releasing');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.certificateRequest.update({
      where: { id },
      data: {
        status: 'RELEASED',
        releasedById: actorId,
        releasedAt: new Date(),
        orNumber: orNumber ?? existing.orNumber,
        remarks: remarks ?? existing.remarks,
      },
    });

    await tx.requestStatusHistory.create({
      data: {
        requestId: id,
        fromStatus: existing.status,
        toStatus: 'RELEASED',
        changedById: actorId,
        remarks: remarks || (orNumber ? `Released (OR# ${orNumber})` : 'Released to resident'),
      },
    });

    if (existing.resident.userId) {
      await tx.notification.create({
        data: {
          userId: existing.resident.userId,
          barangayId,
          title: 'Document Released',
          message: `Your ${existing.documentType.name} (${existing.referenceNumber}) has been released.`,
          type: 'REQUEST_RELEASED',
          relatedEntityType: 'CertificateRequest',
          relatedEntityId: id,
        },
      });
    }

    await recordAuditLog(
      {
        userId: actorId,
        barangayId,
        action: 'REQUEST_RELEASED',
        entityType: 'CertificateRequest',
        entityId: id,
        summary: `Released document for request ${existing.referenceNumber}.`,
      },
      tx
    );

    return updated;
  });
}
