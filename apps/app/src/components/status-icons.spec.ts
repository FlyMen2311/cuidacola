import { describe, expect, it } from 'vitest';
import { underHeader } from './status-icons-rule';

describe('whether the clock of the phone is over the dark header', () => {
  it('is while the header is at the top', () => {
    expect(underHeader({ scrolled: 0, header: 300, inset: 40 })).toBe(true);
  });

  it('is not once the page has covered it', () => {
    // The page overlaps the last 28 px of the header.
    expect(underHeader({ scrolled: 260, header: 300, inset: 40 })).toBe(false);
    expect(underHeader({ scrolled: 240, header: 300, inset: 40 })).toBe(true);
  });

  it('is before the header has been measured', () => {
    expect(underHeader({ scrolled: 0, header: 0, inset: 40 })).toBe(true);
  });

  it('is when the page is pulled down', () => {
    expect(underHeader({ scrolled: -50, header: 300, inset: 40 })).toBe(true);
  });
});
