import { z } from 'zod';

// Messages are translation keys under `errors`. The server checks the same rules.
/** "18", "9,50" → cents; empty → null. */
export const price = z
  .string()
  .trim()
  .transform((typed, context) => {
    if (!typed) return null;
    const cents = /^\d{1,3}([.,]\d{1,2})?$/.test(typed)
      ? Math.round(Number(typed.replace(',', '.')) * 100)
      : 0;
    if (cents < 100 || cents > 50_000) context.addIssue({ code: 'custom', message: 'price' });
    return cents;
  });

export const offerSchema = z
  .object({
    description: z.string().trim().min(40, 'descriptionShort').max(1000, 'tooLong'),
    boarding: price,
    visits: price,
    walks: price,
    pets: z.array(z.enum(['dog', 'cat', 'other'])).min(1, 'pets'),
    dogSizes: z.array(z.enum(['small', 'medium', 'large'])),
    maxPets: z
      .string()
      .trim()
      .regex(/^([1-9]|10)$/, 'maxPets')
      .transform(Number),
    weekdays: z.array(z.string()).min(1, 'weekdays'),
  })
  .superRefine((offer, context) => {
    if (offer.boarding === null && offer.visits === null && offer.walks === null) {
      context.addIssue({ code: 'custom', path: ['boarding'], message: 'noService' });
    }
    if (offer.pets.includes('dog') && offer.dogSizes.length === 0) {
      context.addIssue({ code: 'custom', path: ['dogSizes'], message: 'dogSizes' });
    }
  });
