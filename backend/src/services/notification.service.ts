import { prisma } from '../config/prisma';
import { ForbiddenError, NotFoundError } from '../helpers/errors';

export async function listNotifications(userId: string) {
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);
  return { items, unreadCount };
}

export async function markAsRead(id: string, userId: string) {
  const existing = await prisma.notification.findUnique({ where: { id } });
  if (!existing) throw NotFoundError('Notification not found');
  if (existing.userId !== userId) throw ForbiddenError('Access denied');

  return prisma.notification.update({
    where: { id },
    data: { isRead: true, readAt: new Date() },
  });
}

export async function markAllAsRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
}
