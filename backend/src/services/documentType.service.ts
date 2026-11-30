import { prisma } from '../config/prisma';
import { ConflictError, ForbiddenError, NotFoundError } from '../helpers/errors';
import { recordAuditLog } from '../helpers/audit';

export async function listDocumentTypes(barangayId: string, activeOnly = false) {
  return prisma.documentType.findMany({
    where: {
      barangayId,
      ...(activeOnly ? { isActive: true } : {}),
    },
    orderBy: { name: 'asc' },
  });
}

export async function createDocumentType(
  barangayId: string,
  input: {
    code: string;
    name: string;
    description?: string | null;
    fee: number;
    templateKey: string;
    templatePdfUrl?: string | null;
    requirements?: string | null;
  },
  actorId: string
) {
  const existing = await prisma.documentType.findUnique({
    where: { barangayId_code: { barangayId, code: input.code } },
  });
  if (existing) {
    throw ConflictError('A document type with this code already exists in this barangay');
  }

  const docType = await prisma.documentType.create({
    data: {
      barangayId,
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      fee: input.fee,
      templateKey: input.templateKey,
      templatePdfUrl: input.templatePdfUrl ?? null,
      requirements: input.requirements ?? null,
    },
  });

  await recordAuditLog({
    userId: actorId,
    barangayId,
    action: 'DOCUMENT_TYPE_CREATED',
    entityType: 'DocumentType',
    entityId: docType.id,
    summary: `Created document type ${docType.name} (${docType.code}).`,
  });

  return docType;
}

export async function updateDocumentType(
  id: string,
  barangayId: string,
  input: Record<string, unknown>,
  actorId: string
) {
  const existing = await prisma.documentType.findUnique({ where: { id } });
  if (!existing) throw NotFoundError('Document type not found');
  if (existing.barangayId !== barangayId) {
    throw ForbiddenError('Cannot modify document type from another barangay');
  }

  const updated = await prisma.documentType.update({
    where: { id },
    data: input,
  });

  await recordAuditLog({
    userId: actorId,
    barangayId,
    action: 'DOCUMENT_TYPE_UPDATED',
    entityType: 'DocumentType',
    entityId: id,
    summary: `Updated document type ${updated.name}.`,
  });

  return updated;
}
