import { z } from 'zod';

export const offerComparisonSchema = z.object({
  offers: z
    .array(
      z.object({
        id: z.string().min(1),
        company: z.string().min(1).max(120),
        baseSalaryUsd: z.number().min(0).max(5_000_000),
        annualBonusUsd: z.number().min(0).max(5_000_000).optional(),
        annualEquityUsd: z.number().min(0).max(5_000_000).optional(),
        isRemote: z.boolean().optional(),
      })
    )
    .min(1)
    .max(10),
  remoteSavingsUsd: z.number().min(0).max(50_000).optional(),
});
