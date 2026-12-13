/**
 * "lunes, martes y viernes". `Intl.ListFormat` would do it, but Hermes (Android and iOS) does not
 * ship it: calling it crashed the sitter page on a phone while it worked in every browser.
 */
export function joinList(items: string[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}
