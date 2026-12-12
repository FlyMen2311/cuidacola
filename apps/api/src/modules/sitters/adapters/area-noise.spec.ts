import { describe, expect, it } from 'vitest';
import { areaNoise } from '../adapters/area-noise.js';
import { AREA_RADIUS_M, sitterArea as place } from '../domain/sitter-area.js';

const key = areaNoise('a-secret-of-at-least-thirty-two-characters');
const other = areaNoise('another-secret-of-at-least-thirty-two-chars');
const centre = { postalCode: '28001', lat: 40.4237, lng: -3.6882 };

/** Straight-line metres between two nearby points. */
const metres = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.hypot(
    (a.lat - b.lat) * 111_320,
    (a.lng - b.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180),
  );

describe('sitterArea (with the secret noise)', () => {
  it('gives the same answer every time', () => {
    const first = place(key, { id: 'ana', ...centre });
    expect(place(key, { id: 'ana', ...centre })).toEqual(first);
  });

  it('never draws the centre of the postal code', () => {
    for (let index = 0; index < 500; index++) {
      const area = place(key, { id: `sitter-${index}`, ...centre });
      // At least the shared shift, minus the sitter's own, which can pull back.
      expect(metres(area, centre)).toBeGreaterThan(300 - 250 - 20);
    }
  });

  it('does not lead back to the centre by averaging the sitters of one code', () => {
    const areas = Array.from({ length: 2000 }, (_, index) =>
      place(key, { id: `sitter-${index}`, ...centre }),
    );
    const mean = {
      lat: areas.reduce((sum, one) => sum + one.lat, 0) / areas.length,
      lng: areas.reduce((sum, one) => sum + one.lng, 0) / areas.length,
    };
    // The shared shift is at least 300 m and the sitters' own average out.
    expect(metres(mean, centre)).toBeGreaterThan(280);
  });

  it('places two sitters of the same code on different spots', () => {
    const one = place(key, { id: 'ana', ...centre });
    const two = place(key, { id: 'luis', ...centre });
    expect(metres(one, two)).toBeGreaterThan(1);
  });

  it('moves the whole code together, so neighbours stay neighbours', () => {
    const one = place(key, { id: 'ana', ...centre });
    const two = place(key, { id: 'luis', ...centre });
    expect(metres(one, two)).toBeLessThanOrEqual(500);
  });

  it('depends on the secret: without it the shift cannot be undone', () => {
    const area = place(key, { id: 'ana', ...centre });
    expect(metres(area, place(other, { id: 'ana', ...centre }))).toBeGreaterThan(1);
  });

  it('stays close enough to be useful', () => {
    for (let index = 0; index < 500; index++) {
      const area = place(key, { id: `sitter-${index}`, ...centre });
      expect(metres(area, centre)).toBeLessThan(1200);
      expect(area.radiusM).toBe(AREA_RADIUS_M);
    }
  });
});
