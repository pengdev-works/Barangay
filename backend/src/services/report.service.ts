import { Prisma, RequestStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { parsePagination, paginatedMeta, PaginationQuery } from '../helpers/pagination';

function buildDateFilter(startDate?: string, endDate?: string) {
  if (!startDate && !endDate) return undefined;
  const filter: Prisma.DateTimeFilter = {};
  if (startDate) filter.gte = new Date(startDate);
  if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    filter.lte = end;
  }
  return filter;
}

export async function getMunicipalDashboard(startDate?: string, endDate?: string) {
  const dateFilter = buildDateFilter(startDate, endDate);
  const requestWhere: Prisma.CertificateRequestWhereInput = dateFilter ? { createdAt: dateFilter } : {};

  const [
    totalBarangays,
    activeBarangays,
    totalResidents,
    totalHouseholds,
    pendingRequests,
    requestsByStatus,
    barangayStats,
    recentRequests,
  ] = await Promise.all([
    prisma.barangay.count(),
    prisma.barangay.count({ where: { status: 'ACTIVE' } }),
    prisma.resident.count({ where: { isArchived: false } }),
    prisma.household.count({ where: { status: 'ACTIVE' } }),
    prisma.certificateRequest.count({
      where: {
        ...requestWhere,
        status: { in: ['SUBMITTED', 'UNDER_REVIEW'] },
      },
    }),
    prisma.certificateRequest.groupBy({
      by: ['status'],
      where: requestWhere,
      _count: { _all: true },
    }),
    prisma.barangay.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        name: true,
        code: true,
        _count: {
          select: {
            residents: true,
            households: true,
            certificateRequests: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.certificateRequest.findMany({
      where: requestWhere,
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        referenceNumber: true,
        status: true,
        createdAt: true,
        barangay: { select: { name: true } },
        documentType: { select: { name: true } },
      },
    }),
  ]);

  return {
    summary: {
      totalBarangays,
      activeBarangays,
      totalResidents,
      totalHouseholds,
      pendingRequests,
    },
    requestsByStatus: requestsByStatus.map((r) => ({ status: r.status, count: r._count._all })),
    barangayStats,
    recentRequests,
  };
}

export async function getBarangayDashboard(barangayId: string, startDate?: string, endDate?: string) {
  const dateFilter = buildDateFilter(startDate, endDate);
  const requestWhere: Prisma.CertificateRequestWhereInput = {
    barangayId,
    ...(dateFilter ? { createdAt: dateFilter } : {}),
  };

  const [
    totalResidents,
    pendingVerifications,
    totalHouseholds,
    pendingRequests,
    openComplaints,
    openBlotters,
    requestsByStatus,
    recentRequests,
  ] = await Promise.all([
    prisma.resident.count({ where: { barangayId, isArchived: false } }),
    prisma.resident.count({ where: { barangayId, verificationStatus: 'PENDING', isArchived: false } }),
    prisma.household.count({ where: { barangayId, status: 'ACTIVE' } }),
    prisma.certificateRequest.count({
      where: { ...requestWhere, status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } },
    }),
    prisma.complaint.count({
      where: { barangayId, status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS'] } },
    }),
    prisma.blotterRecord.count({
      where: { barangayId, status: { in: ['OPEN', 'MEDIATION'] } },
    }),
    prisma.certificateRequest.groupBy({
      by: ['status'],
      where: requestWhere,
      _count: { _all: true },
    }),
    prisma.certificateRequest.findMany({
      where: requestWhere,
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        referenceNumber: true,
        status: true,
        createdAt: true,
        documentType: { select: { name: true } },
        resident: { select: { firstName: true, lastName: true } },
      },
    }),
  ]);

  return {
    summary: {
      totalResidents,
      pendingVerifications,
      totalHouseholds,
      pendingRequests,
      openComplaints,
      openBlotters,
    },
    requestsByStatus: requestsByStatus.map((r) => ({ status: r.status, count: r._count._all })),
    recentRequests,
  };
}

export async function getResidentDashboard(userId: string, residentId: string | null | undefined, barangayId: string | null) {
  const [totalRequests, pendingRequests, totalComplaints, unreadNotifications, announcements] =
    await Promise.all([
      residentId ? prisma.certificateRequest.count({ where: { residentId } }) : 0,
      residentId
        ? prisma.certificateRequest.count({
            where: { residentId, status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'PREPARED', 'READY_FOR_RELEASE'] } },
          })
        : 0,
      residentId ? prisma.complaint.count({ where: { complainantId: residentId } }) : 0,
      prisma.notification.count({ where: { userId, isRead: false } }),
      prisma.announcement.findMany({
        where: {
          isPublished: true,
          OR: [{ scope: 'MUNICIPAL' }, ...(barangayId ? [{ barangayId }] : [])],
        },
        take: 5,
        orderBy: { publishedAt: 'desc' },
        select: { id: true, title: true, scope: true, category: true, publishedAt: true },
      }),
    ]);

  return {
    summary: { totalRequests, pendingRequests, totalComplaints, unreadNotifications },
    announcements,
  };
}

export async function getReportData(
  actor: { role: UserRole; barangayId: string | null },
  query: { barangayId?: string; startDate?: string; endDate?: string; status?: string; documentTypeCode?: string }
) {
  const effectiveBarangayId =
    actor.role === 'MUNICIPAL_ADMIN' ? query.barangayId || undefined : actor.barangayId!;

  const dateFilter = buildDateFilter(query.startDate, query.endDate);
  const where: Prisma.CertificateRequestWhereInput = {
    ...(effectiveBarangayId ? { barangayId: effectiveBarangayId } : {}),
    ...(dateFilter ? { createdAt: dateFilter } : {}),
    ...(query.status ? { status: query.status as RequestStatus } : {}),
    ...(query.documentTypeCode ? { documentType: { code: query.documentTypeCode } } : {}),
  };

  const rows = await prisma.certificateRequest.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 500,
    select: {
      referenceNumber: true,
      status: true,
      purpose: true,
      orNumber: true,
      createdAt: true,
      releasedAt: true,
      barangay: { select: { name: true, code: true } },
      documentType: { select: { name: true, code: true, fee: true } },
      resident:
        actor.role === 'MUNICIPAL_ADMIN'
          ? { select: { residentCode: true } }
          : { select: { residentCode: true, firstName: true, lastName: true } },
    },
  });

  return rows;
}

export function buildCsvReport(rows: Awaited<ReturnType<typeof getReportData>>, isMunicipalAdmin: boolean): string {
  const headers = isMunicipalAdmin
    ? ['Reference No', 'Barangay', 'Document Type', 'Fee', 'Status', 'Created At', 'Released At']
    : ['Reference No', 'Resident Code', 'Resident Name', 'Document Type', 'Fee', 'Status', 'OR No', 'Created At'];

  const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const lines = [headers.join(',')];
  for (const r of rows) {
    if (isMunicipalAdmin) {
      lines.push(
        [
          escape(r.referenceNumber),
          escape(r.barangay.name),
          escape(r.documentType.name),
          escape(r.documentType.fee),
          escape(r.status),
          escape(r.createdAt.toISOString()),
          escape(r.releasedAt ? r.releasedAt.toISOString() : ''),
        ].join(',')
      );
    } else {
      const resName = 'firstName' in r.resident ? `${r.resident.firstName} ${r.resident.lastName}` : '';
      lines.push(
        [
          escape(r.referenceNumber),
          escape(r.resident.residentCode),
          escape(resName),
          escape(r.documentType.name),
          escape(r.documentType.fee),
          escape(r.status),
          escape(r.orNumber ?? ''),
          escape(r.createdAt.toISOString()),
        ].join(',')
      );
    }
  }
  return lines.join('\n');
}

export async function listAuditLogs(
  actor: { role: UserRole; barangayId: string | null },
  query: PaginationQuery & { barangayId?: string; entityType?: string }
) {
  const { page, limit, skip, sortOrder } = parsePagination(query);
  const where: Prisma.AuditLogWhereInput = {};

  if (actor.role !== 'MUNICIPAL_ADMIN') {
    where.barangayId = actor.barangayId;
  } else if (query.barangayId) {
    where.barangayId = query.barangayId;
  }

  if (query.entityType) {
    where.entityType = query.entityType;
  }

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: sortOrder },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, role: true } },
        barangay: { select: { id: true, name: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}
