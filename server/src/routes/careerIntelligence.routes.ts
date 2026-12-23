import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { analyzeKeywordDensity } from '../services/atsKeywordDensity.service.js';
import { generateCoverLetterDraft } from '../services/coverLetterTemplate.service.js';
import { calculateInterviewReadiness } from '../services/interviewReadiness.service.js';
import { buildLearningRoadmap } from '../services/learningRoadmap.service.js';
import { computeSkillGapMatrix } from '../services/skillGap.service.js';
import {
  coverLetterSchema,
  interviewReadinessSchema,
  keywordDensitySchema,
  learningRoadmapSchema,
  skillGapSchema,
} from '../validators/careerIntelligence.validator.js';

const router = Router();

router.use(authenticate);

router.post('/skill-gap', validate(skillGapSchema), (req, res) => {
  const { userSkills, requirements } = req.body;
  sendSuccess(res, computeSkillGapMatrix(userSkills, requirements));
});

router.post('/keyword-density', validate(keywordDensitySchema), (req, res) => {
  const { resumeText, targetKeywords } = req.body;
  sendSuccess(res, analyzeKeywordDensity(resumeText, targetKeywords));
});

router.post('/cover-letter', validate(coverLetterSchema), (req, res) => {
  sendSuccess(res, generateCoverLetterDraft(req.body));
});

router.post('/learning-roadmap', validate(learningRoadmapSchema), (req, res) => {
  const { missingSkills, weeklyHours } = req.body;
  sendSuccess(res, buildLearningRoadmap(missingSkills, weeklyHours));
});

router.post('/interview-readiness', validate(interviewReadinessSchema), (req, res) => {
  const { skillReadinessPct, practiceClarityScores, applicationsCount } = req.body;
  sendSuccess(res, calculateInterviewReadiness(skillReadinessPct, practiceClarityScores, applicationsCount));
});

export default router;
