import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { safeJsonParse } from '../utils/safeJson.js';
import { generateInterviewQuestions, reviewInterviewAnswer } from '../ai/interviewGenerator.service.js';

const router = Router();
router.use(authenticate);

const createInterviewSchema = z.object({
  title: z.string().trim().min(2).max(160),
  company: z.string().max(140).optional().nullable(),
  role: z.string().max(140).optional().nullable(),
  type: z.enum(['TECHNICAL', 'BEHAVIORAL', 'HR', 'SCENARIO', 'PROBLEM_SOLVING', 'MIXED']).default('MIXED'),
  applicationId: z.string().optional().nullable(),
  resumeId: z.string().optional().nullable(),
  jobDescriptionId: z.string().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

router.post('/', validate(createInterviewSchema), async (req, res, next) => {
  try {
    const data = req.body as z.infer<typeof createInterviewSchema>;
    const interview = await prisma.interview.create({
      data: {
        userId: req.user!.id,
        title: data.title,
        company: data.company,
        role: data.role,
        type: data.type,
        applicationId: data.applicationId || null,
        resumeId: data.resumeId || null,
        jobDescriptionId: data.jobDescriptionId || null,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
        notes: data.notes,
      },
      include: { questions: true },
    });
    sendSuccess(res, interview, 201);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const interviews = await prisma.interview.findMany({
      where: { userId: req.user!.id },
      include: {
        questions: { select: { id: true, category: true, isSaved: true } },
        _count: { select: { questions: true, sessions: true } },
      },
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'desc' }],
    });
    sendSuccess(res, interviews);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const interview = await prisma.interview.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      include: {
        questions: {
          orderBy: { createdAt: 'asc' },
          include: { answers: { orderBy: { createdAt: 'desc' } } },
        },
        sessions: { orderBy: { startedAt: 'desc' } },
      },
    });
    if (!interview) throw AppError.notFound('Interview not found.');

    sendSuccess(res, {
      ...interview,
      questions: interview.questions.map((q) => ({
        ...q,
        answers: q.answers.map((a) => ({
          ...a,
          strengths: safeJsonParse<string[]>(a.strengths, []),
          improvements: safeJsonParse<string[]>(a.improvements, []),
        })),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/questions', validate(z.object({ count: z.coerce.number().int().min(3).max(10).default(6) })), async (req, res, next) => {
  try {
    const interview = await prisma.interview.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      include: { resume: true, jobDescription: true },
    });
    if (!interview) throw AppError.notFound('Interview not found.');

    const { count } = req.body as { count: number };
    const generated = await generateInterviewQuestions({
      role: interview.role || interview.title,
      company: interview.company || undefined,
      type: interview.type,
      resumeText: interview.resume?.rawText || undefined,
      jobDescription: interview.jobDescription?.description || undefined,
      count,
    });

    const created = await prisma.$transaction(
      generated.questions.map((q) =>
        prisma.interviewQuestion.create({
          data: {
            interviewId: interview.id,
            category: q.category,
            difficulty: q.difficulty,
            question: q.question,
            sampleGuidance: q.sampleGuidance,
          },
        })
      )
    );

    sendSuccess(res, { isDemoMode: generated.isDemoMode, questions: created }, 201);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/sessions', async (req, res, next) => {
  try {
    const interview = await prisma.interview.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!interview) throw AppError.notFound('Interview not found.');
    const session = await prisma.interviewSession.create({
      data: { userId: req.user!.id, interviewId: interview.id, status: 'IN_PROGRESS' },
    });
    sendSuccess(res, session, 201);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/:id/answers',
  validate(z.object({ questionId: z.string().min(1), answerText: z.string().trim().min(10).max(5000), sessionId: z.string().optional() })),
  async (req, res, next) => {
    try {
      const { questionId, answerText, sessionId } = req.body as { questionId: string; answerText: string; sessionId?: string };
      const question = await prisma.interviewQuestion.findFirst({
        where: { id: questionId, interview: { id: String(req.params.id), userId: req.user!.id } },
      });
      if (!question) throw AppError.notFound('Interview question not found.');

      const review = await reviewInterviewAnswer({
        question: question.question,
        category: question.category,
        answerText,
      });

      const saved = await prisma.interviewAnswer.create({
        data: {
          questionId: question.id,
          sessionId: sessionId || null,
          answerText,
          feedback: review.feedback,
          strengths: JSON.stringify(review.strengths),
          improvements: JSON.stringify(review.improvements),
          clarityScore: review.clarityScore,
          isDemoMode: review.isDemoMode,
          tokensUsed: review.tokensUsed,
          estimatedCostUsd: review.estimatedCostUsd,
        },
      });

      sendSuccess(
        res,
        {
          ...saved,
          strengths: review.strengths,
          improvements: review.improvements,
        },
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.interview.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Interview not found.');
    await prisma.interview.delete({ where: { id: existing.id } });
    sendSuccess(res, { message: 'Interview deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
