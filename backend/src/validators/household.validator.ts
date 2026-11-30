import { z } from 'zod';

export const createHouseholdSchema = z.object({
  householdNumber: z.string().min(1).max(50).trim(),
  address: z.string().min(3).max(255).trim(),
  purokOrSitio: z.string().min(1).max(100).trim(),
  headResidentId: z.string().uuid().optional().nullable(),
});

export const updateHouseholdSchema = z.object({
  householdNumber: z.string().min(1).max(50).trim().optional(),
  address: z.string().min(3).max(255).trim().optional(),
  purokOrSitio: z.string().min(1).max(100).trim().optional(),
  headResidentId: z.string().uuid().optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export const addHouseholdMemberSchema = z.object({
  residentId: z.string().uuid(),
  relationshipToHead: z.string().min(1).max(60).trim(),
  isHead: z.boolean().default(false),
});
