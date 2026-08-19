import { z } from 'zod';

export const addWordSchema = z.object({
  word: z
    .string()
    .min(2, 'Word must be at least 2 characters')
    .max(15, 'Word cannot exceed 15 characters')
    .regex(/^[a-zA-Z]+$/, 'Word must contain only letters (no spaces, numbers, or symbols)'),
});

export type AddWordInput = z.infer<typeof addWordSchema>;
