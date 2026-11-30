import { z } from 'zod';

export const createBlotterSchema = z.object({
  complaintId: z.string().uuid().optional().nullable(),
  incidentDate: z.coerce.date(),
  incidentLocation: z.string().min(3).max(200).trim(),
  complainantName: z.string().min(2).max(150).trim(),
  respondentName: z.string().min(2).max(150).trim(),
  narrative: z.string().min(10).max(4000).trim(),
  actionTaken: z.string().max(1000).trim().optional(),
  assignedToId: z.string().uuid().optional().nullable(),
});

export const updateBlotterSchema = z.object({
  status: z.enum(['OPEN', 'MEDIATION', 'SETTLED', 'ESCALATED', 'CLOSED']).optional(),
  actionTaken: z.string().max(1000).trim().optional(),
  assignedToId: z.string().uuid().optional().nullable(),
  actionNote: z.string().max(500).trim().optional(),
});
