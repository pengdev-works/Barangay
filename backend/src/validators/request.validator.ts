import { z } from 'zod';

export const createRequestSchema = z.object({
  documentTypeId: z.string().uuid(),
  purpose: z.string().min(3).max(300).trim(),
  residentId: z.string().uuid().optional(),
});

export const reviewRequestSchema = z.object({
  remarks: z.string().max(500).trim().optional(),
});

export const decisionRequestSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED', 'CORRECTION_REQUIRED']),
  remarks: z.string().max(500).trim().optional(),
});

export const prepareRequestSchema = z.object({
  status: z.enum(['PREPARED', 'READY_FOR_RELEASE']).default('READY_FOR_RELEASE'),
  remarks: z.string().max(500).trim().optional(),
});

export const releaseRequestSchema = z.object({
  orNumber: z.string().max(60).trim().optional(),
  remarks: z.string().max(500).trim().optional(),
});
