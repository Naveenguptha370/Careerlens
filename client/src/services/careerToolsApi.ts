import { api } from './api';

export interface RankedOfferItem {
  id: string;
  company: string;
  totalAnnualCompUsd: number;
  effectiveValueUsd: number;
}

export interface OfferInputPayload {
  id: string;
  company: string;
  baseSalaryUsd: number;
  annualBonusUsd?: number;
  annualEquityUsd?: number;
  isRemote?: boolean;
}

export const careerToolsApi = {
  compareOffers: (offers: OfferInputPayload[], remoteSavingsUsd = 4000) =>
    api.post<RankedOfferItem[]>('/career-tools/offer-comparison', { offers, remoteSavingsUsd }),

  classifySkillTaxonomy: (skills: string[]) =>
    api.post<{ byCategory: Record<string, string[]>; coveredCategories: number }>(
      '/career-tools/skill-taxonomy',
      { skills }
    ),
};
