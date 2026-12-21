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

const createSkillSchema = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.enum(['TECHNICAL', 'SOFT', 'DOMAIN', 'TOOL']).default('TECHNICAL'),
  status: z.enum(['NOT_STARTED', 'LEARNING', 'FAMILIAR', 'PROFICIENT']).default('LEARNING'),
  proficiency: z.coerce.number().int().min(0).max(100).default(25),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  notes: z.string().max(500).optional().nullable(),
  targetDate: z.string().optional().nullable(),
});

const updateSkillSchema = createSkillSchema.partial();

router.get('/gap-analysis', async (req, res, next) => {
  try {
    const [userSkills, matches] = await Promise.all([
      prisma.userSkill.findMany({ where: { userId: req.user!.id }, include: { skill: true } }),
      prisma.jobMatch.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);

    const userSkillMap = new Map(userSkills.map((us) => [us.skill.name.toLowerCase(), us]));
    const gapCounts = new Map<string, { name: string; count: number; currentStatus: string; proficiency: number }>();

    for (const match of matches) {
      const missing = safeJsonParse<string[]>(match.missingSkills, []);
      for (const skillName of missing) {
        const key = skillName.toLowerCase();
        const existingUserSkill = userSkillMap.get(key);
        const current = gapCounts.get(key) ?? {
          name: skillName,
          count: 0,
          currentStatus: existingUserSkill?.status ?? 'NOT_STARTED',
          proficiency: existingUserSkill?.proficiency ?? 0,
        };
        current.count += 1;
        gapCounts.set(key, current);
      }
    }

    const gaps = [...gapCounts.values()].sort((a, b) => b.count - a.count);
    const totalMatches = matches.length;
    const proficientCount = userSkills.filter((s) => s.status === 'PROFICIENT').length;

    sendSuccess(res, {
      totalMatchesAnalyzed: totalMatches,
      totalTrackedSkills: userSkills.length,
      proficientCount,
      gaps,
      sourceNote: totalMatches
        ? 'Skill gaps are calculated directly from your saved Job Match results.'
        : 'Run at least one Job Match to populate personalized skill gaps from target roles.',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const skills = await prisma.userSkill.findMany({
      where: { userId: req.user!.id },
      include: { skill: true },
      orderBy: [{ priority: 'asc' }, { updatedAt: 'desc' }],
    });
    sendSuccess(res, skills);
  } catch (err) {
    next(err);
  }
});

router.post('/', validate(createSkillSchema), async (req, res, next) => {
  try {
    const data = req.body as z.infer<typeof createSkillSchema>;
    const skill = await prisma.skill.upsert({
      where: { name: data.name },
      create: { name: data.name, category: data.category },
      update: {},
    });

    const userSkill = await prisma.userSkill.upsert({
      where: { userId_skillId: { userId: req.user!.id, skillId: skill.id } },
      create: {
        userId: req.user!.id,
        skillId: skill.id,
        status: data.status,
        proficiency: data.proficiency,
        priority: data.priority,
        notes: data.notes,
        targetDate: data.targetDate ? new Date(data.targetDate) : null,
      },
      update: {
        status: data.status,
        proficiency: data.proficiency,
        priority: data.priority,
        notes: data.notes,
        targetDate: data.targetDate ? new Date(data.targetDate) : null,
      },
      include: { skill: true },
    });

    sendSuccess(res, userSkill, 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate(updateSkillSchema), async (req, res, next) => {
  try {
    const existing = await prisma.userSkill.findFirst({ where: { id: String(req.params.id), userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Skill record not found.');

    const data = req.body as z.infer<typeof updateSkillSchema>;
    const updated = await prisma.userSkill.update({
      where: { id: existing.id },
      data: {
        ...(data.status ? { status: data.status } : {}),
        ...(data.proficiency !== undefined ? { proficiency: data.proficiency } : {}),
        ...(data.priority ? { priority: data.priority } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.targetDate !== undefined ? { targetDate: data.targetDate ? new Date(data.targetDate) : null } : {}),
      },
      include: { skill: true },
    });
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.userSkill.findFirst({ where: { id: String(req.params.id), userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Skill record not found.');
    await prisma.userSkill.delete({ where: { id: existing.id } });
    sendSuccess(res, { message: 'Skill removed.' });
  } catch (err) {
    next(err);
  }
});

export default router;
