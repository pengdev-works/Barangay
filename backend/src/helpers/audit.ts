import { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma';

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface AuditInput {
  userId?: string | null;
  barangayId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  ipAddress?: string | null;
}

export async function recordAuditLog(input: AuditInput, client: DbClient = prisma): Promise<void> {
  await client.auditLog.create({
    data: {
      userId: input.userId ?? null,
      barangayId: input.barangayId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      summary: input.summary,
      ipAddress: input.ipAddress ?? null,
    },
  });
}
