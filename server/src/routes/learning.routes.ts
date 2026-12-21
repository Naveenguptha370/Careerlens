import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { safeJsonParse } from '../utils/safeJson.js';

const router = Router();
router.use(authenticate);

const createGoalSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().max(1000).optional().nullable(),
  skillName: z.string().max(80).optional().nullable(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  targetDate: z.string().optional().nullable(),
  milestones: z.array(z.string().trim().min(1).max(200)).optional().default([]),
  resources: z.array(z.object({ title: z.string(), url: z.string(), type: z.string().optional() })).optional().default([]),
});

const updateGoalSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().max(1000).optional().nullable(),
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  progress: z.coerce.number().int().min(0).max(100).optional(),
  targetDate: z.string().optional().nullable(),
});

function formatGoal(g: {
  id: string;
  title: string;
  description: string | null;
  skillName: string | null;
  status: string;
  priority: string;
  progress: number;
  targetDate: Date | null;
  completedAt: Date | null;
  resources: string | null;
  createdAt: Date;
  updatedAt: Date;
  milestones?: Array<{ id: string; title: string; isCompleted: boolean; dueDate: Date | null; completedAt: Date | null; orderIndex: number }>;
}) {
  return {
    ...g,
    resources: safeJsonParse<Array<{ title: string; url: string; type?: string }>>(g.resources, []),
    milestones: g.milestones ?? [],
  };
}

router.get('/', async (req, res, next) => {
  try {
    const goals = await prisma.learningGoal.findMany({
      where: { userId: req.user!.id },
      include: { milestones: { orderBy: { orderIndex: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    sendSuccess(res, goals.map(formatGoal));
  } catch (err) {
    next(err);
  }
});

router.post('/', validate(createGoalSchema), async (req, res, next) => {
  try {
    const data = req.body as z.infer<typeof createGoalSchema>;
    const goal = await prisma.learningGoal.create({
      data: {
        userId: req.user!.id,
        title: data.title,
        description: data.description,
        skillName: data.skillName,
        priority: data.priority,
        targetDate: data.targetDate ? new Date(data.targetDate) : null,
        resources: JSON.stringify(data.resources),
        milestones: {
          create: data.milestones.map((title, idx) => ({ title, orderIndex: idx })),
        },
      },
      include: { milestones: { orderBy: { orderIndex: 'asc' } } },
    });
    sendSuccess(res, formatGoal(goal), 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate(updateGoalSchema), async (req, res, next) => {
  try {
    const existing = await prisma.learningGoal.findFirst({ where: { id: String(req.params.id), userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Learning goal not found.');

    const data = req.body as z.infer<typeof updateGoalSchema>;
    const updated = await prisma.learningGoal.update({
      where: { id: existing.id },
      data: {
        ...data,
        ...(data.targetDate !== undefined ? { targetDate: data.targetDate ? new Date(data.targetDate) : null } : {}),
        ...(data.status === 'COMPLETED' ? { completedAt: new Date(), progress: 100 } : {}),
      },
      include: { milestones: { orderBy: { orderIndex: 'asc' } } },
    });
    sendSuccess(res, formatGoal(updated));
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/milestones/:milestoneId', validate(z.object({ isCompleted: z.boolean() })), async (req, res, next) => {
  try {
    const goal = await prisma.learningGoal.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      include: { milestones: true },
    });
    if (!goal) throw AppError.notFound('Learning goal not found.');

    const milestone = goal.milestones.find((m) => m.id === req.params.milestoneId);
    if (!milestone) throw AppError.notFound('Milestone not found.');

    const { isCompleted } = req.body as { isCompleted: boolean };

    const updatedGoal = await prisma.$transaction(async (tx) => {
      await tx.learningMilestone.update({
        where: { id: milestone.id },
        data: { isCompleted, completedAt: isCompleted ? new Date() : null },
      });
      const all = await tx.learningMilestone.findMany({ where: { goalId: goal.id } });
      const completed = all.filter((m) => m.isCompleted).length;
      const progress = all.length ? Math.round((completed / all.length) * 100) : 0;
      const status = progress === 100 ? 'COMPLETED' : progress > 0 ? 'IN_PROGRESS' : 'NOT_STARTED';
      return tx.learningGoal.update({
        where: { id: goal.id },
        data: { progress, status, completedAt: status === 'COMPLETED' ? new Date() : null },
        include: { milestones: { orderBy: { orderIndex: 'asc' } } },
      });
    });

    sendSuccess(res, formatGoal(updatedGoal));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.learningGoal.findFirst({ where: { id: String(req.params.id), userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Learning goal not found.');
    await prisma.learningGoal.delete({ where: { id: existing.id } });
    sendSuccess(res, { message: 'Learning goal deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
