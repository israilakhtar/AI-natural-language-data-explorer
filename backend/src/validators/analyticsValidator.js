import { z } from 'zod';

export const askQuestionSchema = z.object({
  datasetId: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid datasetId'),
  question: z
    .string()
    .trim()
    .min(3, 'Question must be at least 3 characters')
    .max(600, 'Question must be at most 600 characters'),
});
