import { euros } from '../../sitter/money';
import type { Result } from '../api';

// One description of the map for every platform: MapLibre on the web and on phones reads the same
// style specification, so the pins look the same everywhere.

/** OpenFreeMap: free, no key, commercial use allowed. Before launch, our own tiles (spec 005). */
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

/** Source of the sitters, clustered; layers refer to it by this id. */
export const SOURCE = 'sitters';
/** Source of the selected sitter alone, drawn over the clusters so that it is never hidden in one. */
export const SELECTED = 'selected';

// Colours of `packages/design-tokens/theme.css`; a test keeps them equal.
export const COLORS = {
  forest: '#1f6f54',
  forestDeep: '#164f3c',
  coral: '#ff7a59',
  sun: '#ffc857',
  ink: '#1f2a24',
  surface: '#ffffff',
} as const;

export const CLUSTER_RADIUS = 48;
const FONT = ['Noto Sans Bold'];
// Metres → pixels, as a function of zoom: the circle of an area keeps its real size on the ground.
// At the zoom 0 of 512 px tiles a pixel is about 78 km across at the equator; Spain sits near 40°N.
const METRES_PER_PIXEL_AT_ZOOM_0 = 78_271.5 * Math.cos((40 * Math.PI) / 180);

export interface Pin {
  type: 'Feature';
  id: number;
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: { sitterId: string; name: string; radiusM: number; price: string };
}

export interface Pins {
  type: 'FeatureCollection';
  features: Pin[];
}

/** "15 €" for the cheapest service, which is what the pin shows. */
export function cheapest(prices: Result['prices']): number | null {
  const all = [prices.boarding, prices.visits, prices.walks].filter(
    (value): value is number => typeof value === 'number',
  );
  return all.length ? Math.min(...all) : null;
}

/** A pin says the price as every other price in the app does ("9,50 €"). */
export const priceLabel = (cents: number | null) => (cents === null ? '' : euros(cents));

export function toPins(sitters: Result[]): Pins {
  return {
    type: 'FeatureCollection',
    features: sitters.map((sitter, index) => ({
      type: 'Feature',
      // Layers need a number to tell features apart; the sitter id travels in the properties.
      id: index,
      geometry: { type: 'Point', coordinates: [sitter.area.lng, sitter.area.lat] },
      properties: {
        sitterId: sitter.id,
        name: sitter.firstName,
        radiusM: sitter.area.radiusM,
        price: priceLabel(cheapest(sitter.prices)),
      },
    })),
  };
}

/** Only the sitter whose card is showing; nothing when there is none. */
export function selectedPin(sitters: Result[], selectedId: string | null): Pins {
  return {
    type: 'FeatureCollection',
    features: toPins(sitters).features.filter((pin) => pin.properties.sitterId === selectedId),
  };
}

/** West, south, east, north of every area, or null when there is nothing to show. */
export function boundsOf(sitters: Result[]): [number, number, number, number] | null {
  if (!sitters.length) return null;
  const lngs = sitters.map((one) => one.area.lng);
  const lats = sitters.map((one) => one.area.lat);
  // The circle itself, not only its centre, has to fit: 1 degree of latitude is about 111 km.
  const margin = Math.max(...sitters.map((one) => one.area.radiusM)) / 111_320;
  return [
    Math.min(...lngs) - margin,
    Math.min(...lats) - margin,
    Math.max(...lngs) + margin,
    Math.max(...lats) + margin,
  ];
}

/** Radius in pixels of a circle of `metres` on the ground, for every zoom (doubles per level). */
const onGround = (metres: number) => [
  'interpolate',
  ['exponential', 2],
  ['zoom'],
  0,
  metres / METRES_PER_PIXEL_AT_ZOOM_0,
  22,
  (metres / METRES_PER_PIXEL_AT_ZOOM_0) * 2 ** 22,
];

const single = ['!', ['has', 'point_count']];

const priceLayout = {
  'text-field': ['get', 'price'],
  'text-font': FONT,
  'text-size': 14,
  // Above the dot, not on it.
  'text-anchor': 'bottom',
  'text-offset': [0, -0.9],
  'text-allow-overlap': false,
  // A little air between prices, so that two never touch.
  'text-padding': 10,
};
const priceText = {
  'text-color': COLORS.ink,
  'text-halo-color': COLORS.surface,
  'text-halo-width': 2.5,
};

/** The layers of the clustered source, bottom to top. */
export const layers = [
  {
    // The area: a soft circle that says "around here" without saying where. Only from the level of a
    // street: far out, twenty sitters of one postcode would pile up into a green stain, and the
    // dots and prices say it better. The one picked always shows its area (below).
    id: 'area',
    type: 'circle',
    filter: single,
    minzoom: 15,
    paint: {
      'circle-radius': onGround(600),
      'circle-color': COLORS.forest,
      'circle-opacity': 0.07,
      'circle-stroke-color': COLORS.forest,
      'circle-stroke-width': 1,
      'circle-stroke-opacity': 0.35,
    },
  },
  {
    id: 'cluster',
    type: 'circle',
    filter: ['has', 'point_count'],
    paint: {
      'circle-radius': ['step', ['get', 'point_count'], 20, 10, 26, 30, 32],
      'circle-color': COLORS.forest,
      'circle-stroke-color': COLORS.surface,
      'circle-stroke-width': 3,
    },
  },
  {
    id: 'cluster-count',
    type: 'symbol',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-font': FONT,
      'text-size': 15,
      'text-allow-overlap': true,
    },
    paint: { 'text-color': COLORS.surface },
  },
  {
    id: 'dot',
    type: 'circle',
    filter: single,
    paint: {
      'circle-radius': 6,
      'circle-color': COLORS.forest,
      'circle-stroke-color': COLORS.surface,
      'circle-stroke-width': 2.5,
    },
  },
  // Above the dots: a price is never half hidden by the dot of the sitter next to it.
  {
    id: 'price',
    type: 'symbol',
    filter: single,
    layout: priceLayout,
    paint: priceText,
  },
] as const;

/** The layers of the selected sitter, above everything else. */
export const selectedLayers = [
  {
    id: 'area-selected',
    type: 'circle',
    paint: {
      'circle-radius': onGround(600),
      'circle-color': COLORS.coral,
      'circle-opacity': 0.2,
      'circle-stroke-color': COLORS.coral,
      'circle-stroke-width': 2.5,
    },
  },
  {
    id: 'price-selected',
    type: 'symbol',
    // Below the dot, not above it: a cluster usually sits right over the sitter picked, and its
    // count and this price would be written on top of each other.
    layout: {
      ...priceLayout,
      'text-anchor': 'top',
      'text-offset': [0, 0.9],
      'text-allow-overlap': true,
    },
    paint: priceText,
  },
  {
    id: 'dot-selected',
    type: 'circle',
    paint: {
      'circle-radius': 9,
      'circle-color': COLORS.coral,
      'circle-stroke-color': COLORS.surface,
      'circle-stroke-width': 2.5,
    },
  },
] as const;

export interface Area {
  lat: number;
  lng: number;
  radiusKm: 5 | 10 | 25 | 50;
}

const RADII = [5, 10, 25, 50] as const;

/**
 * The part of the map in view as a search: its centre and the smallest radius, of those the API
 * knows, that reaches the corners. Zoomed out beyond 50 km it asks for 50, which is what there is.
 */
export function areaInView(
  centre: [number, number],
  bounds: [number, number, number, number],
): Area {
  const [lng, lat] = centre;
  const [west, south, east, north] = bounds;
  const toRad = Math.PI / 180;
  // Half the diagonal, by the haversine formula, on a sphere of 6371 km.
  const half = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const a =
      Math.sin(((lat2 - lat1) * toRad) / 2) ** 2 +
      Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(((lng2 - lng1) * toRad) / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(a));
  };
  const reach = half(south, west, north, east) / 2;
  return { lat, lng, radiusKm: RADII.find((km) => km >= reach) ?? 50 };
}
