import type { Range } from './calendar';

const services = ['boarding', 'visits', 'walks'] as const;
type Service = (typeof services)[number];
const isDay = (text: unknown): text is string =>
  typeof text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(text);

/** The link from a cancelled booking to the form of another sitter, with the same stay filled in (spec 016). */
export function replacementLink(
  stay: { service: string; from: string; to: string; petIds: string[] },
  sitterId: string,
) {
  return {
    pathname: '/book',
    params: {
      sitter: sitterId,
      service: stay.service,
      from: stay.from,
      to: stay.to,
      pets: stay.petIds.join(','),
    },
  } as const;
}

export type Prefill = ReturnType<typeof prefillFrom>;

/** What a link may carry into the form. Anything missing or odd is left out: the form works the same without. */
export function prefillFrom(params: {
  service?: string;
  from?: string;
  to?: string;
  pets?: string;
}): { service: Service | undefined; range: Range | undefined; petIds: string[] } {
  const service = services.find((one) => one === params.service);
  const range =
    isDay(params.from) && isDay(params.to) && params.from <= params.to
      ? { from: params.from, to: params.to }
      : undefined;
  const petIds = (params.pets ?? '').split(',').filter(Boolean);
  return { service, range, petIds };
}
