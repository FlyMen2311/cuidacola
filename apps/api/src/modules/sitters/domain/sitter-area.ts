/** Radius of the circle the map draws around a sitter. */
export const AREA_RADIUS_M = 600;

// The centre of a postal code would tell anybody which postal code it is (FR-002), so the map never
// draws it. Two shifts hide it:
// - one shared by the whole postal code (300 to 900 m): averaging the sitters of one code, however
//   many, leads to this shifted point and never to the real centre;
// - one for each sitter (up to 250 m): so two neighbours do not sit on the same spot.
// Both are derived from a secret, not from chance: a new random shift on every request could be
// averaged away.
const CODE_SHIFT_M = { min: 300, max: 900 };
const SITTER_SHIFT_M = 250;
const METRES_PER_DEGREE = 111_320;

export interface Area {
  lat: number;
  lng: number;
  radiusM: number;
}

/**
 * Two numbers in [0, 1) for a label: the same ones every time, and impossible to predict without a
 * secret. Provided from outside so that this file stays pure.
 */
export type Noise = (label: string) => [number, number];

const round = (degrees: number) => Math.round(degrees * 1e4) / 1e4;

/** Where to draw a sitter: a circle that does not contain, nor reveal, their postal code. */
export function sitterArea(
  noise: Noise,
  sitter: { id: string; postalCode: string; lat: number; lng: number },
): Area {
  const [codeAngle, codeFraction] = noise(`code:${sitter.postalCode}`);
  const [ownAngle, ownFraction] = noise(`sitter:${sitter.id}`);
  const code = CODE_SHIFT_M.min + (CODE_SHIFT_M.max - CODE_SHIFT_M.min) * codeFraction;
  // The square root spreads the points evenly over the disc instead of crowding its centre.
  const own = SITTER_SHIFT_M * Math.sqrt(ownFraction);

  const north = code * Math.cos(2 * Math.PI * codeAngle) + own * Math.cos(2 * Math.PI * ownAngle);
  const east = code * Math.sin(2 * Math.PI * codeAngle) + own * Math.sin(2 * Math.PI * ownAngle);
  const lngScale = METRES_PER_DEGREE * Math.cos((sitter.lat * Math.PI) / 180);

  return {
    lat: round(sitter.lat + north / METRES_PER_DEGREE),
    lng: round(sitter.lng + east / lngScale),
    radiusM: AREA_RADIUS_M,
  };
}
