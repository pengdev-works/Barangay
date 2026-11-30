import { z } from 'zod';

export const createResidentSchema = z.object({
  firstName: z.string().min(1).max(80).trim(),
  middleName: z.string().max(80).trim().optional().nullable(),
  lastName: z.string().min(1).max(80).trim(),
  suffix: z.string().max(20).trim().optional().nullable(),
  birthDate: z.coerce.date(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  civilStatus: z.enum(['SINGLE', 'MARRIED', 'WIDOWED', 'SEPARATED']).default('SINGLE'),
  contactNumber: z.string().max(20).trim().optional().nullable(),
  email: z.string().email().toLowerCase().trim().optional().or(z.literal('')).nullable(),
  purokOrSitio: z.string().min(1).max(100).trim(),
  address: z.string().min(3).max(255).trim(),
  residencyStatus: z.enum(['PERMANENT', 'TEMPORARY', 'TRANSFERRED', 'DECEASED']).default('PERMANENT'),
  isVoter: z.boolean().default(false),
  isIndigent: z.boolean().default(false),
});

export const updateResidentSchema = createResidentSchema.partial();

export const verifyResidentSchema = z.object({
  verificationStatus: z.enum(['VERIFIED', 'REJECTED']),
  verificationNotes: z.string().max(500).trim().optional(),
});

export const archiveResidentSchema = z.object({
  isArchived: z.boolean(),
});
