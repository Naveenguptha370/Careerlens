import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import { parsePagination, sendSuccess } from '../utils/apiResponse.js';
import { safeJsonParse } from '../utils/safeJson.js';

const router = Router();
router.use(authenticate);

const createJobSchema = z.object({
  title: z.string().trim().min(2).max(160),
  company: z.string().trim().min(1).max(140),
  location: z.string().max(120).optional().nullable(),
  workMode: z.enum(['REMOTE', 'HYBRID', 'ONSITE']).optional().nullable(),
  experienceLevel: z.enum(['ENTRY', 'MID', 'SENIOR', 'LEAD']).optional().nullable(),
  salaryRange: z.string().max(80).optional().nullable(),
  sourceUrl: z.string().url().optional().or(z.literal('')).nullable(),
  description: z.string().trim().min(20).max(20000),
  requiredSkills: z.array(z.string()).optional().default([]),
  preferredSkills: z.array(z.string()).optional().default([]),
});

function formatJob(j: {
  id: string;
  userId: string | null;
  title: string;
  company: string;
  location: string | null;
  workMode: string | null;
  experienceLevel: string | null;
  salaryRange: string | null;
  sourceUrl: string | null;
  description: string;
  requiredSkills: string | null;
  preferredSkills: string | null;
  keywords: string | null;
  isCatalog: boolean;
  createdAt: Date;
  savedJobs?: Array<{ id: string }>;
}) {
  return {
    id: j.id,
    title: j.title,
    company: j.company,
    location: j.location,
    workMode: j.workMode,
    experienceLevel: j.experienceLevel,
    salaryRange: j.salaryRange,
    sourceUrl: j.sourceUrl,
    description: j.description,
    requiredSkills: safeJsonParse<string[]>(j.requiredSkills, []),
    preferredSkills: safeJsonParse<string[]>(j.preferredSkills, []),
    keywords: safeJsonParse<string[]>(j.keywords, []),
    isCatalog: j.isCatalog,
    isOwner: j.userId !== null,
    isSaved: Boolean(j.savedJobs && j.savedJobs.length > 0),
    createdAt: j.createdAt,
  };
}

router.get('/saved', async (req, res, next) => {
  try {
    const saved = await prisma.savedJob.findMany({
      where: { userId: req.user!.id },
      include: { jobDescription: true },
      orderBy: { createdAt: 'desc' },
    });
    sendSuccess(
      res,
      saved.map((s) => ({
        id: s.id,
        notes: s.notes,
        savedAt: s.createdAt,
        job: formatJob({ ...s.jobDescription, savedJobs: [{ id: s.id }] }),
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post('/saved', validate(z.object({ jobDescriptionId: z.string().min(1), notes: z.string().max(500).optional() })), async (req, res, next) => {
  try {
    const { jobDescriptionId, notes } = req.body as { jobDescriptionId: string; notes?: string };
    const job = await prisma.jobDescription.findFirst({
      where: { id: jobDescriptionId, OR: [{ isCatalog: true }, { userId: req.user!.id }] },
    });
    if (!job) throw AppError.notFound('Job listing not found');

    const saved = await prisma.savedJob.upsert({
      where: { userId_jobDescriptionId: { userId: req.user!.id, jobDescriptionId } },
      create: { userId: req.user!.id, jobDescriptionId, notes },
      update: { notes },
    });
    sendSuccess(res, saved, 201);
  } catch (err) {
    next(err);
  }
});

router.delete('/saved/:jobId', async (req, res, next) => {
  try {
    await prisma.savedJob.deleteMany({
      where: { userId: req.user!.id, OR: [{ id: req.params.jobId }, { jobDescriptionId: req.params.jobId }] },
    });
    sendSuccess(res, { message: 'Removed from saved jobs.' });
  } catch (err) {
    next(err);
  }
});

router.post('/saved/:id/apply', async (req, res, next) => {
  try {
    const saved = await prisma.savedJob.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
      include: { jobDescription: true },
    });
    if (!saved) throw AppError.notFound('Saved job not found');

    const application = await prisma.$transaction(async (tx) => {
      const app = await tx.jobApplication.create({
        data: {
          userId: req.user!.id,
          jobDescriptionId: saved.jobDescriptionId,
          company: saved.jobDescription.company,
          role: saved.jobDescription.title,
          location: saved.jobDescription.location,
          workMode: saved.jobDescription.workMode,
          salaryRange: saved.jobDescription.salaryRange,
          jobUrl: saved.jobDescription.sourceUrl,
          jobDescription: saved.jobDescription.description,
          status: 'APPLIED',
          appliedDate: new Date(),
        },
      });
      await tx.applicationStatusHistory.create({
        data: { applicationId: app.id, fromStatus: null, toStatus: 'APPLIED', note: 'Converted from saved job listing.' },
      });
      return app;
    });

    sendSuccess(res, application, 201);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>, 20);
    const search = (req.query.search as string)?.trim() || '';
    const location = (req.query.location as string)?.trim() || '';
    const workMode = (req.query.workMode as string)?.trim() || '';
    const level = (req.query.experienceLevel as string)?.trim() || '';

    const where = {
      AND: [
        { OR: [{ isCatalog: true }, { userId: req.user!.id }] },
        ...(search
          ? [
              {
                OR: [
                  { title: { contains: search } },
                  { company: { contains: search } },
                  { description: { contains: search } },
                  { requiredSkills: { contains: search } },
                ],
              },
            ]
          : []),
        ...(location ? [{ location: { contains: location } }] : []),
        ...(workMode ? [{ workMode }] : []),
        ...(level ? [{ experienceLevel: level }] : []),
      ],
    };

    const [total, items] = await Promise.all([
      prisma.jobDescription.count({ where }),
      prisma.jobDescription.findMany({
        where,
        include: { savedJobs: { where: { userId: req.user!.id }, select: { id: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    sendSuccess(res, items.map(formatJob), 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate(createJobSchema), async (req, res, next) => {
  try {
    const data = req.body as z.infer<typeof createJobSchema>;
    const job = await prisma.jobDescription.create({
      data: {
        userId: req.user!.id,
        title: data.title,
        company: data.company,
        location: data.location,
        workMode: data.workMode,
        experienceLevel: data.experienceLevel,
        salaryRange: data.salaryRange,
        sourceUrl: data.sourceUrl || null,
        description: data.description,
        requiredSkills: JSON.stringify(data.requiredSkills),
        preferredSkills: JSON.stringify(data.preferredSkills),
        isCatalog: false,
      },
    });
    sendSuccess(res, formatJob(job), 201);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const job = await prisma.jobDescription.findFirst({
      where: { id: req.params.id, OR: [{ isCatalog: true }, { userId: req.user!.id }] },
      include: { savedJobs: { where: { userId: req.user!.id }, select: { id: true } } },
    });
    if (!job) throw AppError.notFound('Job description not found');
    sendSuccess(res, formatJob(job));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.jobDescription.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Job description not found or not editable');
    await prisma.jobDescription.delete({ where: { id: existing.id } });
    sendSuccess(res, { message: 'Job description deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
