import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { safeJsonParse } from '../utils/safeJson.js';
import { logActivity } from '../services/audit.service.js';

const router = Router();
router.use(authenticate);

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  headline: z.string().max(160).optional().nullable(),
  bio: z.string().max(1000).optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  location: z.string().max(120).optional().nullable(),
  currentTitle: z.string().max(120).optional().nullable(),
  targetRole: z.string().max(120).optional().nullable(),
  experienceYears: z.coerce.number().int().min(0).max(60).optional().nullable(),
  linkedinUrl: z.string().url().optional().or(z.literal('')).nullable(),
  githubUrl: z.string().url().optional().or(z.literal('')).nullable(),
  portfolioUrl: z.string().url().optional().or(z.literal('')).nullable(),
  preferredLocations: z.array(z.string()).optional(),
  emailNotifications: z.boolean().optional(),
  interviewReminders: z.boolean().optional(),
  skillReminders: z.boolean().optional(),
  themePreference: z.enum(['light', 'dark', 'system']).optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        profile: true,
      },
    });
    sendSuccess(res, {
      ...user,
      profile: user?.profile
        ? {
            ...user.profile,
            preferredLocations: safeJsonParse<string[]>(user.profile.preferredLocations, []),
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/', validate(updateProfileSchema), async (req, res, next) => {
  try {
    const { fullName, preferredLocations, ...profileFields } = req.body as z.infer<typeof updateProfileSchema>;

    await prisma.$transaction(async (tx) => {
      if (fullName) {
        await tx.user.update({ where: { id: req.user!.id }, data: { fullName } });
      }
      await tx.userProfile.upsert({
        where: { userId: req.user!.id },
        create: {
          userId: req.user!.id,
          ...profileFields,
          preferredLocations: preferredLocations ? JSON.stringify(preferredLocations) : null,
        },
        update: {
          ...profileFields,
          ...(preferredLocations !== undefined ? { preferredLocations: JSON.stringify(preferredLocations) } : {}),
        },
      });
    });

    await logActivity({ userId: req.user!.id, action: 'PROFILE_UPDATED', entityType: 'UserProfile', entityId: req.user!.id });
    const updated = await prisma.userProfile.findUnique({ where: { userId: req.user!.id } });
    sendSuccess(res, { ...updated, preferredLocations: safeJsonParse<string[]>(updated?.preferredLocations, []) });
  } catch (err) {
    next(err);
  }
});

router.get('/export', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [user, resumes, applications, skills, goals, matches, interviews] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, fullName: true, role: true, createdAt: true, profile: true },
      }),
      prisma.resume.findMany({ where: { userId }, select: { id: true, title: true, fileName: true, version: true, createdAt: true } }),
      prisma.jobApplication.findMany({ where: { userId }, include: { statusHistory: true } }),
      prisma.userSkill.findMany({ where: { userId }, include: { skill: true } }),
      prisma.learningGoal.findMany({ where: { userId }, include: { milestones: true } }),
      prisma.jobMatch.findMany({ where: { userId } }),
      prisma.interview.findMany({ where: { userId }, include: { questions: true } }),
    ]);

    res.setHeader('Content-Disposition', 'attachment; filename="careerlens-data-export.json"');
    sendSuccess(res, { exportedAt: new Date().toISOString(), user, resumes, applications, skills, goals, matches, interviews });
  } catch (err) {
    next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    await prisma.user.delete({ where: { id: req.user!.id } });
    res.clearCookie('cl_refresh_token', { path: '/api/auth' });
    sendSuccess(res, { message: 'Your account and personal records have been permanently deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
