import { z } from 'zod';

export const createAnnouncementSchema = z.object({
  title: z.string().min(3).max(200).trim(),
  content: z.string().min(10).max(5000).trim(),
  category: z.string().min(2).max(60).trim().default('GENERAL'),
  scope: z.enum(['MUNICIPAL', 'BARANGAY']).optional(),
  isPublished: z.boolean().default(true),
});

export const updateAnnouncementSchema = createAnnouncementSchema.partial();
