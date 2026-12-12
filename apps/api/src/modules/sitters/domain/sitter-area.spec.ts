import { describe, expect, it } from 'vitest';
import { AREA_RADIUS_M, type Noise, sitterArea } from './sitter-area.js';

const at = { id: 'ana', postalCode: '28001', lat: 40, lng: -3 };

describe('sitterArea', () => {
  it('shifts north by the chosen amount when the noise says so', () => {
    // Angle 0 is due north; half of the range is 600 m for the code and 0 for the sitter.
    const noise: Noise = (label) => (label.startsWith('code:') ? [0, 0.5] : [0, 0]);
    const placed = sitterArea(noise, at);
    expect((placed.lat - at.lat) * 111_320).toBeCloseTo(600, -1);
    expect(placed.lng).toBeCloseTo(at.lng, 3);
    expect(placed.radiusM).toBe(AREA_RADIUS_M);
  });

  it('asks the noise for the postal code and for the sitter separately', () => {
    const asked: string[] = [];
    sitterArea((label) => {
      asked.push(label);
      return [0.1, 0.1];
    }, at);
    expect(asked).toEqual(['code:28001', 'sitter:ana']);
  });
});
