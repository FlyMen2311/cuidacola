/** The lines of the account menu that lead somewhere (spec 023, D4). */
export type Section = 'profile' | 'pets' | 'offer' | 'gallery' | 'data' | 'blocked';

const BY_PATH: Record<string, Section> = {
  '/profile': 'profile',
  '/pets': 'pets',
  // One pet belongs to «Mis mascotas».
  '/pet': 'pets',
  '/sitter': 'offer',
  '/gallery': 'gallery',
  '/data': 'data',
  '/blocked': 'blocked',
};

/** Which line of the account menu an address belongs to, to mark it as the current one. */
export function sectionOf(path: string): Section | null {
  return BY_PATH[path.replace(/\/+$/, '') || '/'] ?? null;
}
