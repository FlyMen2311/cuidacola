import { publicSitter } from '@cuidacola/api-client';
import type { Metadata } from 'expo-server';

import { API_URL } from '../profile/api';
import { SITE_NAME, SITE_URL } from '../seo/site';
import type { PublicSitter } from './api';

/** The server reaches the API by its own address, which is not always the one the browser uses. */
const SERVER_API_URL = process.env.API_INTERNAL_URL ?? API_URL;

/** Everything the first response needs about a sitter, or null when there is no such public sitter. */
export async function loadSitter(id: string): Promise<PublicSitter | null> {
  try {
    const { data } = await publicSitter({
      path: { id },
      baseUrl: SERVER_API_URL,
      // Only set on the server (it is not a public variable): the API does not count these calls
      // against the one address of the web server, which makes them for every visitor.
      headers: process.env.INTERNAL_API_KEY
        ? { 'x-internal-key': process.env.INTERNAL_API_KEY }
        : {},
    });
    return data ?? null;
  } catch {
    return null;
  }
}

const SERVICE_NAME = {
  boarding: 'Alojamiento',
  visits: 'Visitas a domicilio',
  walks: 'Paseos',
} as const;
const services = ['boarding', 'visits', 'walks'] as const;

const shorten = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;

/** Title, description, card and canonical address: first name, initial and city, nothing else (FR-002). */
export function sitterMetadata(sitter: PublicSitter): Metadata {
  const name = `${sitter.firstName} ${sitter.lastInitial}.`;
  const offered = services
    .filter((service) => sitter.prices[service])
    .map((service) => SERVICE_NAME[service].toLowerCase());
  const title = `${name}, cuidador de mascotas en ${sitter.city} · ${SITE_NAME}`;
  const description = shorten(
    `${sitter.description} Ofrece ${offered.join(', ')} en ${sitter.city}.`,
    155,
  );
  const url = SITE_URL ? `${SITE_URL}/sitters/${sitter.id}` : undefined;
  const photo = sitter.photo ? `${API_URL}${sitter.photo}` : undefined;
  return {
    title,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: {
      title,
      description,
      type: 'profile',
      siteName: SITE_NAME,
      locale: 'es_ES',
      ...(url ? { url } : {}),
      ...(photo ? { images: [{ url: photo, alt: name }] } : {}),
    },
    twitter: { card: photo ? 'summary_large_image' : 'summary', title, description },
  };
}

/** schema.org description of the service, for the search engines that show rich results. */
export function sitterJsonLd(sitter: PublicSitter): Record<string, unknown> {
  const offers = services
    .filter((service) => sitter.prices[service])
    .map((service) => ({
      '@type': 'Offer',
      name: SERVICE_NAME[service],
      priceCurrency: 'EUR',
      price: ((sitter.prices[service] ?? 0) / 100).toFixed(2),
    }));
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Cuidado de mascotas',
    name: `${sitter.firstName} ${sitter.lastInitial}., cuidador de mascotas`,
    description: sitter.description,
    areaServed: { '@type': 'City', name: sitter.city },
    provider: {
      '@type': 'Person',
      givenName: sitter.firstName,
      address: { '@type': 'PostalAddress', addressLocality: sitter.city, addressCountry: 'ES' },
      ...(sitter.photo ? { image: `${API_URL}${sitter.photo}` } : {}),
    },
    ...(offers.length ? { offers } : {}),
    ...(sitter.rating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: sitter.rating.average,
            reviewCount: sitter.rating.count,
          },
        }
      : {}),
  };
}
