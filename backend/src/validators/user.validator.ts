import { z } from 'zod';

export const createUserSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[a-z]/)
    .regex(/[0-9]/),
  firstName: z.string().min(1).max(80).trim(),
  lastName: z.string().min(1).max(80).trim(),
  role: z.enum(['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF']),
  barangayId: z.string().uuid().nullable().optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(80).trim().optional(),
  lastName: z.string().min(1).max(80).trim().optional(),
  role: z.enum(['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF']).optional(),
  barangayId: z.string().uuid().nullable().optional(),
});

export const updateUserStatusSchema = z.object({
  accountStatus: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']),
});
