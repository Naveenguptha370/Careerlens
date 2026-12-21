import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { logActivity } from '../services/audit.service.js';

const router = Router();
router.use(authenticate, requireRole('ADMIN'));

router.get('/overview', async (_req, res, next) => {
  try {
    const [totalUsers, activeUsers, totalResumes, totalAnalyses, totalMatches, totalApplications, aiAgg, recentActivity] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'ACTIVE' } }),
      prisma.resume.count(),
      prisma.resumeAnalysis.count(),
      prisma.jobMatch.count(),
      prisma.jobApplication.count(),
      prisma.resumeAnalysis.aggregate({ _sum: { tokensUsed: true, estimatedCostUsd: true } }),
      prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
        select: { id: true, action: true, entityType: true, createdAt: true },
      }),
    ]);

    sendSuccess(res, {
      metrics: {
        totalUsers,
        activeUsers,
        totalResumes,
        totalAnalyses,
        totalMatches,
        totalApplications,
        totalAiTokens: aiAgg._sum.tokensUsed ?? 0,
        estimatedAiCostUsd: Number((aiAgg._sum.estimatedCostUsd ?? 0).toFixed(4)),
      },
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const search = (req.query.search as string)?.trim() || '';
    const users = await prisma.user.findMany({
      where: search ? { OR: [{ email: { contains: search } }, { fullName: { contains: search } }] } : undefined,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { resumes: true, jobApplications: true, resumeAnalyses: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    sendSuccess(res, users);
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/status', validate(z.object({ status: z.enum(['ACTIVE', 'SUSPENDED']) })), async (req, res, next) => {
  try {
    const target = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
    if (!target) throw AppError.notFound('User not found.');
    if (target.id === req.user!.id) throw AppError.badRequest('You cannot suspend your own administrator account.');

    const { status } = req.body as { status: 'ACTIVE' | 'SUSPENDED' };
    const updated = await prisma.user.update({
      where: { id: target.id },
      data: { status },
      select: { id: true, email: true, fullName: true, role: true, status: true },
    });

    if (status === 'SUSPENDED') {
      await prisma.refreshToken.updateMany({ where: { userId: target.id, revokedAt: null }, data: { revokedAt: new Date() } });
    }

    await logActivity({
      userId: req.user!.id,
      action: `ADMIN_USER_${status}`,
      entityType: 'User',
      entityId: target.id,
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

export default router;
