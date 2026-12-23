import { z } from 'zod';
import { isSafeExternalUrl } from '../utils/urlValidator.js';

const optionalSafeUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || isSafeExternalUrl(v), { message: 'Must be a valid http(s) URL' })
  .optional()
  .nullable();

export const profileSettingsSchema = z.object({
  headline: z.string().trim().max(160).optional().nullable(),
  bio: z.string().trim().max(1500).optional().nullable(),
  location: z.string().trim().max(120).optional().nullable(),
  targetRole: z.string().trim().max(120).optional().nullable(),
  experienceYears: z.number().int().min(0).max(50).optional().nullable(),
  linkedinUrl: optionalSafeUrl,
  githubUrl: optionalSafeUrl,
  portfolioUrl: optionalSafeUrl,
  emailNotifications: z.boolean().optional(),
  interviewReminders: z.boolean().optional(),
  skillReminders: z.boolean().optional(),
  themePreference: z.enum(['light', 'dark', 'system']).optional(),
});
