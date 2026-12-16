import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { REVIEW_DAYS } from './review-days';

const rules = (file: string) =>
  readFileSync(
    new URL(`../../../../api/src/modules/reviews/domain/${file}`, import.meta.url),
    'utf8',
  );

describe('REVIEW_DAYS', () => {
  it('is what the API applies, so what we explain is true', () => {
    expect(rules('review.ts')).toContain(`REVIEW_WINDOW_DAYS = ${REVIEW_DAYS};`);
    expect(rules('reply.ts')).toContain(`REPLY_WINDOW_DAYS = ${REVIEW_DAYS};`);
  });
});
