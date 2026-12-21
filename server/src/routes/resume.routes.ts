import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import fsPromises from 'fs/promises';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { safeJsonParse } from '../utils/safeJson.js';
import { parseResumeFile } from '../services/resumeParser.service.js';
import { logActivity } from '../services/audit.service.js';

const router = Router();
router.use(authenticate);

fs.mkdirSync(env.uploadDirAbs, { recursive: true });

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
]);
const ALLOWED_EXTS = new Set(['.pdf', '.docx', '.doc']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.uploadDirAbs),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ALLOWED_EXTS.has(ext) ? ext : '.bin'}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: env.maxFileSizeBytes },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
      return cb(AppError.badRequest('Only PDF and DOCX resume files are allowed.', undefined, 'INVALID_FILE_TYPE'));
    }
    cb(null, true);
  },
});

const updateResumeSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  isPrimary: z.boolean().optional(),
});

function formatResume(r: {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  version: number;
  isPrimary: boolean;
  parsedData: string | null;
  createdAt: Date;
  updatedAt: Date;
  analyses?: Array<{ overallScore: number; createdAt: Date }>;
}) {
  return {
    id: r.id,
    title: r.title,
    fileName: r.fileName,
    mimeType: r.mimeType,
    fileSize: r.fileSize,
    version: r.version,
    isPrimary: r.isPrimary,
    parsedData: safeJsonParse(r.parsedData, null),
    latestScore: r.analyses?.[0]?.overallScore ?? null,
    lastAnalyzedAt: r.analyses?.[0]?.createdAt ?? null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

router.post('/upload', upload.single('file'), async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) {
      throw AppError.badRequest('Please attach a PDF or DOCX resume file.');
    }

    let rawText = '';
    let parsed = null;
    try {
      const result = await parseResumeFile(file.path, file.mimetype);
      rawText = result.rawText;
      parsed = result.parsed;
    } catch {
      // Allow storing valid file even if parser encounters unusual PDF layout
      rawText = '';
      parsed = null;
    }

    const existingCount = await prisma.resume.count({ where: { userId: req.user!.id } });
    const title = (req.body.title as string)?.trim() || file.originalname.replace(/\.(pdf|docx|doc)$/i, '');

    const resume = await prisma.resume.create({
      data: {
        userId: req.user!.id,
        title: title.slice(0, 120),
        fileName: path.basename(file.originalname),
        storedFileName: file.filename,
        mimeType: file.mimetype,
        fileSize: file.size,
        filePath: file.path,
        version: existingCount + 1,
        isPrimary: existingCount === 0,
        rawText,
        parsedData: parsed ? JSON.stringify(parsed) : null,
      },
    });

    await logActivity({ userId: req.user!.id, action: 'RESUME_UPLOADED', entityType: 'Resume', entityId: resume.id });
    sendSuccess(res, formatResume(resume), 201);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const resumes = await prisma.resume.findMany({
      where: { userId: req.user!.id },
      include: { analyses: { orderBy: { createdAt: 'desc' }, take: 1, select: { overallScore: true, createdAt: true } } },
      orderBy: [{ isPrimary: 'desc' }, { updatedAt: 'desc' }],
    });
    sendSuccess(res, resumes.map(formatResume));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const resume = await prisma.resume.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
      include: { analyses: { orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, overallScore: true, isDemoMode: true, createdAt: true } } },
    });
    if (!resume) throw AppError.notFound('Resume not found');
    sendSuccess(res, { ...formatResume(resume), rawText: resume.rawText, recentAnalyses: resume.analyses });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/download', async (req, res, next) => {
  try {
    const resume = await prisma.resume.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });
    if (!resume) throw AppError.notFound('Resume not found');
    const resolved = path.resolve(resume.filePath);
    if (!resolved.startsWith(env.uploadDirAbs) || !fs.existsSync(resolved)) {
      throw AppError.notFound('Resume file is unavailable on disk');
    }
    res.download(resolved, resume.fileName);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate(updateResumeSchema), async (req, res, next) => {
  try {
    const existing = await prisma.resume.findFirst({ where: { id: String(req.params.id), userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Resume not found');

    const { title, isPrimary } = req.body as z.infer<typeof updateResumeSchema>;

    const updated = await prisma.$transaction(async (tx) => {
      if (isPrimary) {
        await tx.resume.updateMany({ where: { userId: req.user!.id }, data: { isPrimary: false } });
      }
      return tx.resume.update({
        where: { id: existing.id },
        data: {
          ...(title ? { title } : {}),
          ...(isPrimary !== undefined ? { isPrimary } : {}),
        },
      });
    });

    sendSuccess(res, formatResume(updated));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.resume.findFirst({ where: { id: String(req.params.id), userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Resume not found');

    await prisma.resume.delete({ where: { id: existing.id } });
    await fsPromises.unlink(existing.filePath).catch(() => undefined);
    await logActivity({ userId: req.user!.id, action: 'RESUME_DELETED', entityType: 'Resume', entityId: existing.id });
    sendSuccess(res, { message: 'Resume deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
