import { z } from 'zod';

export const createBarangaySchema = z.object({
  code: z.string().min(2).max(20).trim().toUpperCase(),
  name: z.string().min(2).max(120).trim(),
  address: z.string().min(4).max(255).trim(),
  contactEmail: z.string().email().optional().or(z.literal('')),
  contactPhone: z.string().max(30).trim().optional(),
  settings: z.record(z.unknown()).optional(),
});

export const updateBarangaySchema = z.object({
  name: z.string().min(2).max(120).trim().optional(),
  address: z.string().min(4).max(255).trim().optional(),
  contactEmail: z.string().email().optional().or(z.literal('')).nullable(),
  contactPhone: z.string().max(30).trim().optional().nullable(),
  settings: z.record(z.unknown()).optional(),
});

export const updateBarangayStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

export const assignOfficialSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[a-z]/)
    .regex(/[0-9]/),
  firstName: z.string().min(1).max(80).trim(),
  lastName: z.string().min(1).max(80).trim(),
  role: z.enum(['BARANGAY_CAPTAIN', 'BARANGAY_STAFF']),
});
