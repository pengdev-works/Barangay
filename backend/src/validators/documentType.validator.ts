import { z } from 'zod';

export const createDocumentTypeSchema = z.object({
  code: z.string().min(2).max(30).trim().toUpperCase(),
  name: z.string().min(2).max(120).trim(),
  description: z.string().max(300).trim().optional().nullable(),
  fee: z.coerce.number().min(0).max(100000).default(0),
  templateKey: z
    .enum([
      'BARANGAY_CLEARANCE',
      'CERTIFICATE_OF_RESIDENCY',
      'CERTIFICATE_OF_INDIGENCY',
      'GENERIC_CERTIFICATE',
    ])
    .default('GENERIC_CERTIFICATE'),
  templatePdfUrl: z
    .string()
    .max(4_500_000)
    .refine(
      (val) => val.startsWith('data:application/pdf;base64,'),
      'Template must be a valid PDF file'
    )
    .optional()
    .nullable(),
  requirements: z.string().max(300).trim().optional().nullable(),
});

export const updateDocumentTypeSchema = createDocumentTypeSchema.partial().extend({
  isActive: z.boolean().optional(),
});
