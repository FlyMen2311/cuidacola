export const SERVICES = ['boarding', 'visits', 'walks'] as const;
export type Service = (typeof SERVICES)[number];
export type Prices = Record<Service, number | null>;

export interface ShownPrice {
  cents: number;
  /** What it pays for: a night, a visit or a walk. */
  service: Service;
  /** The lowest of what they offer, and not the one that was asked for. */
  from: boolean;
}

/** One price for a sitter, always with what it pays for: that of the service asked for, or the lowest. */
export function shownPrice(prices: Prices, wanted?: Service): ShownPrice | null {
  const asked = wanted && prices[wanted];
  if (wanted && asked) return { cents: asked, service: wanted, from: false };
  let lowest: ShownPrice | null = null;
  for (const service of SERVICES) {
    const cents = prices[service];
    if (cents && (!lowest || cents < lowest.cents)) lowest = { cents, service, from: true };
  }
  return lowest;
}
