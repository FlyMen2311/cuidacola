import { z } from 'zod';

// Messages are translation keys under `errors`. The server checks the same rules.
/** "18", "9,50" → cents; empty → null. */
export const price = z
  .string()
  .trim()
  .transform((typed, context) => {
    if (!typed) return null;
    const cents = inCents(typed);
    if (cents === null) context.addIssue({ code: 'custom', message: 'price' });
    return cents;
  });

/** Cents, or null if it is not a price that can be asked for. */
export function inCents(typed: string) {
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(typed)) return null;
  const cents = Math.round(Number(typed.replace(',', '.')) * 100);
  return cents >= 100 && cents <= 50_000 ? cents : null;
}

/** A service that is off has no price, whatever was typed before; one that is on needs it. */
const service = z
  .object({ on: z.boolean(), price: z.string().trim() })
  .transform((typed, context) => {
    if (!typed.on) return null;
    const cents = inCents(typed.price);
    if (cents === null) context.addIssue({ code: 'custom', path: ['price'], message: 'price' });
    return cents;
  });

export const offerSchema = z
  .object({
    description: z.string().trim().min(40, 'descriptionShort').max(1000, 'tooLong'),
    services: z.object({ boarding: service, visits: service, walks: service }),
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
    if (Object.values(offer.services).every((cents) => cents === null)) {
      // On the first switch: a form takes to a field, not to a group of them.
      context.addIssue({
        code: 'custom',
        path: ['services', 'boarding', 'on'],
        message: 'noService',
      });
    }
    if (offer.pets.includes('dog') && offer.dogSizes.length === 0) {
      context.addIssue({ code: 'custom', path: ['dogSizes'], message: 'dogSizes' });
    }
  });

/** What the form holds while it is being filled in. */
export type OfferValues = z.input<typeof offerSchema>;
