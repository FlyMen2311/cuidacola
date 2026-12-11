import { z } from 'zod';

// Messages are translation keys under `errors`.
const email = z.string().trim().min(1, 'required').pipe(z.email('email'));
const newPassword = z.string().min(8, 'passwordShort');

export const signUpSchema = z.object({
  name: z.string().trim().min(1, 'required').max(60),
  email,
  password: newPassword,
  isAdult: z.boolean().refine(Boolean, 'isAdult'),
  acceptTerms: z.boolean().refine(Boolean, 'acceptTerms'),
});

export const signInSchema = z.object({ email, password: z.string().min(1, 'required') });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password: newPassword });
