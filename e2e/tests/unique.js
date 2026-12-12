import { randomBytes } from 'node:crypto';

/**
 * A value no other test has, even one running at the same millisecond in another project: the
 * browser projects run side by side, and a clock alone gives them the same name and the same email.
 */
export const unique = () => `${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
