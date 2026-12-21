import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import { parsePagination, sendSuccess } from '../utils/apiResponse.js';
import { createNotification, logActivity } from '../services/audit.service.js';

const router = Router();
router.use(authenticate);

const APP_STATUSES = ['WISHLIST', 'APPLIED', 'UNDER_REVIEW', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN'] as const;

const createApplicationSchema = z.object({
  company: z.string().trim().min(1).max(140),
  role: z.string().trim().min(1).max(160),
  location: z.string().max(120).optional().nullable(),
  workMode: z.enum(['REMOTE', 'HYBRID', 'ONSITE']).optional().nullable(),
  salaryRange: z.string().max(80).optional().nullable(),
  jobUrl: z.string().url().optional().or(z.literal('')).nullable(),
  jobDescription: z.string().max(20000).optional().nullable(),
  status: z.enum(APP_STATUSES).optional().default('WISHLIST'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().default('MEDIUM'),
  appliedDate: z.string().optional().nullable(),
  recruiterName: z.string().max(120).optional().nullable(),
  recruiterEmail: z.string().email().optional().or(z.literal('')).nullable(),
  notes: z.string().max(4000).optional().nullable(),
  statusNote: z.string().max(300).optional(),
});

const updateApplicationSchema = createApplicationSchema.partial();

router.post('/', validate(createApplicationSchema), async (req, res, next) => {
  try {
    const { statusNote, appliedDate, jobUrl, recruiterEmail, ...data } = req.body as z.infer<typeof createApplicationSchema>;
    const app = await prisma.$transaction(async (tx) => {
      const created = await tx.jobApplication.create({
        data: {
          ...data,
          userId: req.user!.id,
          jobUrl: jobUrl || null,
          recruiterEmail: recruiterEmail || null,
          appliedDate: appliedDate ? new Date(appliedDate) : data.status === 'APPLIED' ? new Date() : null,
        },
      });
      await tx.applicationStatusHistory.create({
        data: {
          applicationId: created.id,
          fromStatus: null,
          toStatus: created.status,
          note: statusNote || 'Application created.',
        },
      });
      return created;
    });

    await logActivity({ userId: req.user!.id, action: 'APPLICATION_CREATED', entityType: 'JobApplication', entityId: app.id });
    sendSuccess(res, app, 201);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>, 50, 100);
    const search = (req.query.search as string)?.trim() || '';
    const status = (req.query.status as string)?.trim() || '';
    const sortBy = req.query.sortBy === 'company' ? 'company' : req.query.sortBy === 'status' ? 'status' : 'updatedAt';
    const sortDir = req.query.sortDir === 'asc' ? 'asc' : 'desc';

    const where = {
      userId: req.user!.id,
      ...(status ? { status } : {}),
      ...(search ? { OR: [{ company: { contains: search } }, { role: { contains: search } }, { location: { contains: search } }] } : {}),
    };

    const [total, items] = await Promise.all([
      prisma.jobApplication.count({ where }),
      prisma.jobApplication.findMany({
        where,
        include: {
          statusHistory: { orderBy: { changedAt: 'desc' }, take: 5 },
          _count: { select: { interviews: true } },
        },
        orderBy: { [sortBy]: sortDir },
        skip,
        take: limit,
      }),
    ]);

    sendSuccess(res, items, 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const app = await prisma.jobApplication.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
      include: {
        statusHistory: { orderBy: { changedAt: 'desc' } },
        interviews: { orderBy: { scheduledAt: 'asc' } },
      },
    });
    if (!app) throw AppError.notFound('Application not found.');
    sendSuccess(res, app);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate(updateApplicationSchema), async (req, res, next) => {
  try {
    const existing = await prisma.jobApplication.findFirst({ where: { id: String(req.params.id), userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Application not found.');

    const { statusNote, appliedDate, jobUrl, recruiterEmail, ...data } = req.body as z.infer<typeof updateApplicationSchema>;
    const statusChanged = data.status && data.status !== existing.status;

    const updated = await prisma.$transaction(async (tx) => {
      const item = await tx.jobApplication.update({
        where: { id: existing.id },
        data: {
          ...data,
          ...(jobUrl !== undefined ? { jobUrl: jobUrl || null } : {}),
          ...(recruiterEmail !== undefined ? { recruiterEmail: recruiterEmail || null } : {}),
          ...(appliedDate !== undefined ? { appliedDate: appliedDate ? new Date(appliedDate) : null } : {}),
          ...(data.status === 'APPLIED' && !existing.appliedDate ? { appliedDate: new Date() } : {}),
        },
        include: { statusHistory: { orderBy: { changedAt: 'desc' } } },
      });

      if (statusChanged && data.status) {
        await tx.applicationStatusHistory.create({
          data: {
            applicationId: existing.id,
            fromStatus: existing.status,
            toStatus: data.status,
            note: statusNote || `Status moved from ${existing.status} to ${data.status}.`,
          },
        });
      }
      return item;
    });

    if (statusChanged && data.status === 'INTERVIEW') {
      await createNotification({
        userId: req.user!.id,
        type: 'INTERVIEW',
        title: 'Interview Stage Reached',
        message: `Congratulations! Your application for ${existing.role} at ${existing.company} moved to Interview.`,
        link: `/applications/${existing.id}`,
      });
    }

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.jobApplication.findFirst({ where: { id: String(req.params.id), userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Application not found.');
    await prisma.jobApplication.delete({ where: { id: existing.id } });
    sendSuccess(res, { message: 'Application deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
