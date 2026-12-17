import { describe, expect, it } from 'vitest';
import { homeSchema } from './schema';
import { leaveWish, takeWish } from './wish';

describe('what the welcome screen asks the search for', () => {
  it('is taken once: coming back to the search does not repeat it', () => {
    leaveWish({ postalCode: '46006', service: 'walks' });
    expect(takeWish()).toEqual({ postalCode: '46006', service: 'walks' });
    expect(takeWish()).toBeNull();
  });

  it('is the last one', () => {
    leaveWish({ postalCode: '46006', service: 'walks' });
    leaveWish({ postalCode: '28004', service: 'boarding' });
    expect(takeWish()).toEqual({ postalCode: '28004', service: 'boarding' });
  });

  it('follows the rules of the search', () => {
    expect(homeSchema.parse({ postalCode: ' 46006 ', service: 'visits' }).postalCode).toBe('46006');
    const wrong = homeSchema.safeParse({ postalCode: '460', service: 'visits' });
    expect(wrong.error?.issues[0]?.message).toBe('postalCode');
  });
});
