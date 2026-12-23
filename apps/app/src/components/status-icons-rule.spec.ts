import { describe, expect, it } from 'vitest';

import { pastButton, underHeader } from './status-icons-rule';

describe('the header behind the clock', () => {
  it('is there at the top and gone once the page has covered it', () => {
    expect(underHeader({ scrolled: 0, header: 200, inset: 40 })).toBe(true);
    expect(underHeader({ scrolled: 160, header: 200, inset: 40 })).toBe(false);
  });
});

describe('the page reaching the back button', () => {
  it('has not at the top, not even under the shortest header', () => {
    expect(pastButton({ scrolled: 0, header: 112, inset: 0 })).toBe(false);
  });

  it('has once the content touches the foot of the button', () => {
    expect(pastButton({ scrolled: 30, header: 112, inset: 0 })).toBe(true);
    expect(pastButton({ scrolled: 30, header: 300, inset: 0 })).toBe(false);
  });

  it('cannot tell before the header is measured', () => {
    expect(pastButton({ scrolled: 100, header: 0, inset: 0 })).toBe(false);
  });
});
