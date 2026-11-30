import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ForbiddenError, NotFoundError } from '../helpers/errors';
import { parsePagination, paginatedMeta, PaginationQuery } from '../helpers/pagination';
import { recordAuditLog } from '../helpers/audit';

export async function listAnnouncements(
  actor: { role: UserRole; barangayId: string | null },
  query: PaginationQuery & { scope?: string }
) {
  const { page, limit, skip, sortOrder } = parsePagination(query);
  const where: Prisma.AnnouncementWhereInput = {};

  if (actor.role === 'RESIDENT') {
    where.isPublished = true;
    where.OR = [{ scope: 'MUNICIPAL' }, { barangayId: actor.barangayId }];
  } else if (actor.role !== 'MUNICIPAL_ADMIN') {
    where.OR = [{ scope: 'MUNICIPAL', isPublished: true }, { barangayId: actor.barangayId }];
  }

  if (query.scope === 'MUNICIPAL' || query.scope === 'BARANGAY') {
    where.scope = query.scope;
  }

  const [items, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      skip,
      take: limit,
      orderBy: { publishedAt: sortOrder },
      include: {
        barangay: { select: { id: true, name: true } },
        author: { select: { id: true, firstName: true, lastName: true, role: true } },
      },
    }),
    prisma.announcement.count({ where }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}

export async function createAnnouncement(
  actor: { id: string; role: UserRole; barangayId: string | null },
  input: {
    title: string;
    content: string;
    category: string;
    scope?: 'MUNICIPAL' | 'BARANGAY';
    isPublished: boolean;
  }
) {
  const scope = actor.role === 'MUNICIPAL_ADMIN' ? input.scope ?? 'MUNICIPAL' : 'BARANGAY';
  const barangayId = scope === 'MUNICIPAL' ? null : actor.barangayId;

  return prisma.$transaction(async (tx) => {
    const created = await tx.announcement.create({
      data: {
        title: input.title,
        content: input.content,
        category: input.category,
        scope,
        barangayId,
        isPublished: input.isPublished,
        publishedAt: input.isPublished ? new Date() : null,
        authorId: actor.id,
      },
    });

    if (input.isPublished) {
      const targetUsers = await tx.user.findMany({
        where: {
          accountStatus: 'ACTIVE',
          id: { not: actor.id },
          ...(scope === 'BARANGAY' && barangayId ? { barangayId } : {}),
        },
        select: { id: true, barangayId: true },
      });

      if (targetUsers.length > 0) {
        await tx.notification.createMany({
          data: targetUsers.map((u) => ({
            userId: u.id,
            barangayId: barangayId ?? u.barangayId,
            title: `${scope === 'MUNICIPAL' ? 'Municipal' : 'Barangay'} Advisory: ${input.title}`,
            message: input.content.slice(0, 180),
            type: 'ANNOUNCEMENT',
            relatedEntityType: 'Announcement',
            relatedEntityId: created.id,
          })),
        });
      }
    }

    await recordAuditLog(
      {
        userId: actor.id,
        barangayId,
        action: 'ANNOUNCEMENT_CREATED',
        entityType: 'Announcement',
        entityId: created.id,
        summary: `Published ${scope.toLowerCase()} announcement: ${created.title}.`,
      },
      tx
    );

    return created;
  });
}

export async function updateAnnouncement(
  id: string,
  actor: { id: string; role: UserRole; barangayId: string | null },
  input: Record<string, unknown>
) {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw NotFoundError('Announcement not found');
  if (actor.role !== 'MUNICIPAL_ADMIN' && existing.barangayId !== actor.barangayId) {
    throw ForbiddenError('Cannot modify announcement from another barangay');
  }

  return prisma.announcement.update({
    where: { id },
    data: input,
  });
}

export async function deleteAnnouncement(
  id: string,
  actor: { id: string; role: UserRole; barangayId: string | null }
) {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw NotFoundError('Announcement not found');
  if (actor.role !== 'MUNICIPAL_ADMIN' && existing.barangayId !== actor.barangayId) {
    throw ForbiddenError('Cannot delete announcement from another barangay');
  }

  await prisma.announcement.delete({ where: { id } });
}
