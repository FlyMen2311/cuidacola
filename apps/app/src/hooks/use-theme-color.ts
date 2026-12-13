import { useCSSVariable } from 'uniwind';

export type ThemeColor =
  | 'forest'
  | 'coral'
  | 'sun'
  | 'surface'
  | 'ink'
  | 'muted'
  | 'line'
  | 'danger';

/** A theme colour for places that take a value instead of a class (SVGs, spinners). */
export function useThemeColor(name: ThemeColor): string {
  return String(useCSSVariable(`--color-${name}`));
}
