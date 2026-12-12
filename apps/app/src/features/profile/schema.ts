import { z } from 'zod';

// Messages are translation keys under `errors`. The server checks the same rules.
const text = (max: number) => z.string().trim().min(1, 'required').max(max, 'tooLong');
const PHONE = /^(\+[1-9]\d{7,14}|[6-9]\d{8})$/;

export const profileSchema = z.object({
  firstName: text(60),
  lastName: text(60),
  postalCode: z
    .string()
    .trim()
    .regex(/^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/, 'postalCode'),
  city: text(80),
  phone: z
    .string()
    .refine((value) => !value.trim() || PHONE.test(value.replace(/[\s().-]/g, '')), 'phone'),
  /** What they come for; everybody can search, so only caring changes anything. */
  role: z.enum(['search', 'sitter', 'both']),
});
