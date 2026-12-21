import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { safeJsonParse } from '../utils/safeJson.js';

const router = Router();
router.use(authenticate);

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

router.get('/dashboard', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [applications, savedJobsCount, latestAnalysis, upcomingInterviews, skills, recentActivity] = await Promise.all([
      prisma.jobApplication.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } }),
      prisma.savedJob.count({ where: { userId } }),
      prisma.resumeAnalysis.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { overallScore: true, isDemoMode: true, createdAt: true } }),
      prisma.interview.findMany({
        where: { userId, status: 'SCHEDULED', OR: [{ scheduledAt: { gte: new Date() } }, { scheduledAt: null }] },
        orderBy: { scheduledAt: 'asc' },
        take: 5,
      }),
      prisma.userSkill.findMany({ where: { userId } }),
      prisma.activityLog.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 8 }),
    ]);

    const total = applications.length;
    const active = applications.filter((a) => ['APPLIED', 'UNDER_REVIEW', 'ASSESSMENT', 'INTERVIEW'].includes(a.status)).length;
    const interviews = applications.filter((a) => a.status === 'INTERVIEW').length;
    const offers = applications.filter((a) => a.status === 'OFFER').length;
    const rejected = applications.filter((a) => a.status === 'REJECTED').length;

    const avgSkillProgress = skills.length
      ? Math.round(skills.reduce((sum, s) => sum + s.proficiency, 0) / skills.length)
      : 0;

    const conversionRate = total > 0 ? Math.round(((interviews + offers) / total) * 100) : 0;

    const statusBreakdown = applications.reduce<Record<string, number>>((acc, app) => {
      acc[app.status] = (acc[app.status] ?? 0) + 1;
      return acc;
    }, {});

    sendSuccess(res, {
      stats: {
        totalApplications: total,
        activeApplications: active,
        interviewsScheduled: Math.max(interviews, upcomingInterviews.length),
        offersReceived: offers,
        rejectedApplications: rejected,
        savedJobs: savedJobsCount,
        resumeScore: latestAnalysis?.overallScore ?? null,
        resumeScoreIsDemo: latestAnalysis?.isDemoMode ?? false,
        conversionRate,
        skillProgress: avgSkillProgress,
      },
      statusBreakdown: Object.entries(statusBreakdown).map(([status, count]) => ({ status, count })),
      recentApplications: applications.slice(0, 6),
      upcomingInterviews,
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/applications', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [applications, interviews, analyses] = await Promise.all([
      prisma.jobApplication.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      prisma.interview.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      prisma.resumeAnalysis.findMany({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { overallScore: true, createdAt: true } }),
    ]);

    const monthlyMap = new Map<string, { month: string; applications: number; interviews: number; offers: number }>();

    for (const app of applications) {
      const k = monthKey(app.createdAt);
      const entry = monthlyMap.get(k) ?? { month: k, applications: 0, interviews: 0, offers: 0 };
      entry.applications += 1;
      if (app.status === 'OFFER') entry.offers += 1;
      monthlyMap.set(k, entry);
    }

    for (const int of interviews) {
      const k = monthKey(int.createdAt);
      const entry = monthlyMap.get(k) ?? { month: k, applications: 0, interviews: 0, offers: 0 };
      entry.interviews += 1;
      monthlyMap.set(k, entry);
    }

    const total = applications.length;
    const rejected = applications.filter((a) => a.status === 'REJECTED').length;
    const interviewCount = applications.filter((a) => ['INTERVIEW', 'OFFER'].includes(a.status)).length;
    const offers = applications.filter((a) => a.status === 'OFFER').length;

    sendSuccess(res, {
      monthlyTrend: [...monthlyMap.values()].sort((a, b) => a.month.localeCompare(b.month)),
      rates: {
        rejectionRate: total ? Math.round((rejected / total) * 100) : 0,
        interviewConversionRate: total ? Math.round((interviewCount / total) * 100) : 0,
        offerConversionRate: total ? Math.round((offers / total) * 100) : 0,
      },
      resumeScoreHistory: analyses.map((a) => ({
        date: a.createdAt.toISOString().slice(0, 10),
        score: a.overallScore,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/skills', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [skills, matches] = await Promise.all([
      prisma.userSkill.findMany({ where: { userId }, include: { skill: true } }),
      prisma.jobMatch.findMany({ where: { userId } }),
    ]);

    const requested = new Map<string, number>();
    for (const m of matches) {
      for (const s of [...safeJsonParse<string[]>(m.matchedSkills, []), ...safeJsonParse<string[]>(m.missingSkills, [])]) {
        requested.set(s, (requested.get(s) ?? 0) + 1);
      }
    }

    const statusCounts = skills.reduce<Record<string, number>>((acc, s) => {
      acc[s.status] = (acc[s.status] ?? 0) + 1;
      return acc;
    }, {});

    sendSuccess(res, {
      topRequestedSkills: [...requested.entries()]
        .map(([skill, count]) => ({ skill, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      skillStatusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
      skills: skills.map((s) => ({ name: s.skill.name, category: s.skill.category, proficiency: s.proficiency, status: s.status })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
