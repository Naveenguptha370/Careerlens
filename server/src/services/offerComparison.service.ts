export interface JobOfferInput {
  id: string;
  company: string;
  baseSalaryUsd: number;
  annualBonusUsd?: number;
  annualEquityUsd?: number;
  isRemote?: boolean;
}

export interface RankedOfferResult {
  id: string;
  company: string;
  totalAnnualCompUsd: number;
  effectiveValueUsd: number;
}

/**
 * Compare job offers by total annualized compensation plus estimated remote-work savings.
 */
export function compareJobOffers(offers: JobOfferInput[], remoteSavingsUsd = 4000): RankedOfferResult[] {
  return offers
    .map((offer) => {
      const totalAnnualCompUsd = Math.round(
        offer.baseSalaryUsd + (offer.annualBonusUsd ?? 0) + (offer.annualEquityUsd ?? 0)
      );
      const effectiveValueUsd = totalAnnualCompUsd + (offer.isRemote ? remoteSavingsUsd : 0);
      return {
        id: offer.id,
        company: offer.company,
        totalAnnualCompUsd,
        effectiveValueUsd,
      };
    })
    .sort((a, b) => b.effectiveValueUsd - a.effectiveValueUsd);
}
