import { z } from 'zod';

export const resumeComparisonSchema = z.object({
  previous: z.object({
    text: z.string().max(50000),
    skills: z.array(z.string()).max(100),
  }),
  current: z.object({
    text: z.string().max(50000),
    skills: z.array(z.string()).max(100),
  }),
});
