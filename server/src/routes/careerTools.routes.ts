import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { classifySkillPortfolio } from '../services/skillTaxonomy.service.js';
import { compareResumeVersions } from '../services/resumeComparison.service.js';
import { compareJobOffers } from '../services/offerComparison.service.js';
import { buildInterviewCadence } from '../services/interviewCadence.service.js';
import { offerComparisonSchema } from '../validators/offerComparison.validator.js';
import { resumeComparisonSchema } from '../validators/resumeComparison.validator.js';

const router = Router();
router.use(authenticate);

const taxonomySchema = z.object({
  skills: z.array(z.string().min(1)).min(1).max(100),
});

const cadenceSchema = z.object({
  interviewDateIso: z.string().min(8),
  weakCategories: z.array(z.string()).max(10).default([]),
});

router.post('/skill-taxonomy', validate(taxonomySchema), (req, res) => {
  sendSuccess(res, classifySkillPortfolio(req.body.skills));
});

router.post('/resume-diff', validate(resumeComparisonSchema), (req, res) => {
  sendSuccess(res, compareResumeVersions(req.body.previous, req.body.current));
});

router.post('/offer-comparison', validate(offerComparisonSchema), (req, res) => {
  sendSuccess(res, compareJobOffers(req.body.offers, req.body.remoteSavingsUsd));
});

router.post('/interview-cadence', validate(cadenceSchema), (req, res) => {
  sendSuccess(res, buildInterviewCadence(req.body.interviewDateIso, req.body.weakCategories));
});

export default router;
