import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  firstName: z.string().min(1).max(80).trim(),
  middleName: z.string().max(80).trim().optional(),
  lastName: z.string().min(1).max(80).trim(),
  suffix: z.string().max(20).trim().optional(),
  barangayId: z.string().uuid('Please select a valid barangay'),
  birthDate: z.coerce.date(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  civilStatus: z.enum(['SINGLE', 'MARRIED', 'WIDOWED', 'SEPARATED']).default('SINGLE'),
  contactNumber: z.string().min(7).max(20).trim().optional(),
  purokOrSitio: z.string().min(1).max(100).trim(),
  address: z.string().min(3).max(255).trim(),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const updateProfileSchema = z.object({
  firstName: z.string().min(1).max(80).trim().optional(),
  lastName: z.string().min(1).max(80).trim().optional(),
  avatarUrl: z
    .string()
    .max(1_500_000)
    .refine(
      (val) =>
        val.startsWith('data:image/') ||
        val.startsWith('https://') ||
        val.startsWith('http://'),
      'Avatar must be a valid image data URL or HTTP(S) URL'
    )
    .nullable()
    .optional(),
  signatureUrl: z
    .string()
    .max(1_500_000)
    .refine(
      (val) =>
        val.startsWith('data:image/') ||
        val.startsWith('https://') ||
        val.startsWith('http://'),
      'Signature must be a valid image data URL or HTTP(S) URL'
    )
    .nullable()
    .optional(),
  contactNumber: z.string().min(7).max(20).trim().optional(),
  address: z.string().min(3).max(255).trim().optional(),
  purokOrSitio: z.string().min(1).max(100).trim().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});
