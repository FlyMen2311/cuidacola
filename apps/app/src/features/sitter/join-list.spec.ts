import { describe, expect, it } from 'vitest';

import { joinList } from './join-list';

describe('joinList', () => {
  it('writes nothing, one, two and many the Spanish way', () => {
    expect(joinList([])).toBe('');
    expect(joinList(['lunes'])).toBe('lunes');
    expect(joinList(['lunes', 'martes'])).toBe('lunes y martes');
    expect(joinList(['lunes', 'martes', 'viernes'])).toBe('lunes, martes y viernes');
  });
});
