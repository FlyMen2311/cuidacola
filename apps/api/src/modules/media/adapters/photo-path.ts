import { z } from 'zod';

/** Where a photo is served, relative to the API's address. */
export const photoPath = (key: string) => `/v1/photos/${key}`;

export const photoResponse = z.object({ photo: z.string() });

/** For documenting a body or an answer that is the file itself. */
export const binary = { type: 'string', format: 'binary' } as const;
