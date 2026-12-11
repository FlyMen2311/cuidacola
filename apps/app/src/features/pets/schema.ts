import { z } from 'zod';

// Messages are translation keys under `errors`. The server checks the same rules.
export const petSchema = z
  .object({
    name: z.string().trim().min(1, 'required').max(40, 'tooLong'),
    species: z.enum(['dog', 'cat', 'other'], 'species'),
    size: z.enum(['small', 'medium', 'large']).or(z.literal('')),
    birthYear: z
      .string()
      .trim()
      .transform((typed, context) => {
        if (!typed) return null;
        const year = Number(typed);
        if (!/^\d{4}$/.test(typed) || year < 1950 || year > new Date().getFullYear()) {
          context.addIssue({ code: 'custom', message: 'birthYear' });
        }
        return year;
      }),
    notes: z.string().max(1000, 'tooLong'),
  })
  .superRefine((pet, context) => {
    if (pet.species === 'dog' && !pet.size) {
      context.addIssue({ code: 'custom', path: ['size'], message: 'size' });
    }
  });
