import { z } from 'zod';

export const createComplaintSchema = z.object({
  subject: z.string().min(3).max(150).trim(),
  description: z.string().min(10).max(2000).trim(),
  category: z.string().min(2).max(80).trim(),
  incidentDate: z.coerce.date(),
  incidentLocation: z.string().min(3).max(200).trim(),
});

export const assignComplaintSchema = z.object({
  assignedToId: z.string().uuid(),
});

export const updateComplaintStatusSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED']),
  resolutionNotes: z.string().max(1000).trim().optional(),
});
