import type { ThemeColor } from './use-theme-color';

/**
 * On the web the browser resolves the variable itself. A value read in JavaScript does not
 * exist yet while the page is pre-rendered, and hydration would never correct it.
 */
export function useThemeColor(name: ThemeColor): string {
  return `var(--color-${name})`;
}
