import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Result } from '../api';
import {
  boundsOf,
  COLORS,
  cheapest,
  layers,
  priceLabel,
  selectedLayers,
  selectedPin,
  toPins,
} from './map-style';

const sitter = (id: string, lat: number, lng: number, walks = 1500): Result =>
  ({
    id,
    firstName: id,
    prices: { walks },
    area: { lat, lng, radiusM: 600 },
  }) as unknown as Result;

describe('prices on the pins', () => {
  it('shows the cheapest service', () => {
    expect(cheapest({ boarding: 3000, walks: 1200 } as Result['prices'])).toBe(1200);
    expect(cheapest({} as Result['prices'])).toBeNull();
  });

  it('writes euros the Spanish way', () => {
    expect(priceLabel(1200)).toBe('12 €');
    expect(priceLabel(1250)).toBe('12,5 €');
    expect(priceLabel(null)).toBe('');
  });
});

describe('toPins', () => {
  it('puts longitude first, as GeoJSON wants, and keeps the sitter id', () => {
    const [pin] = toPins([sitter('ana', 40.4, -3.7)]).features;
    expect(pin?.geometry.coordinates).toEqual([-3.7, 40.4]);
    expect(pin?.properties).toMatchObject({ sitterId: 'ana', price: '15 €', radiusM: 600 });
  });

  it('gives every pin its own number', () => {
    const ids = toPins([sitter('a', 1, 1), sitter('b', 2, 2)]).features.map((one) => one.id);
    expect(new Set(ids).size).toBe(2);
  });
});

describe('boundsOf', () => {
  it('has nothing to fit when there is nobody', () => {
    expect(boundsOf([])).toBeNull();
  });

  it('contains every circle, not just the centres', () => {
    const [west, south, east, north] = boundsOf([
      sitter('a', 40, -3.8),
      sitter('b', 40.1, -3.6),
    ]) ?? [0, 0, 0, 0];
    expect(west).toBeLessThan(-3.8);
    expect(east).toBeGreaterThan(-3.6);
    expect(south).toBeLessThan(40);
    expect(north).toBeGreaterThan(40.1);
  });
});

describe('selectedPin', () => {
  const all = [sitter('ana', 40, -3.7), sitter('luis', 40.1, -3.6)];

  it('is only the sitter that was chosen', () => {
    const { features } = selectedPin(all, 'luis');
    expect(features.map((one) => one.properties.sitterId)).toEqual(['luis']);
  });

  it('is nothing when nobody is chosen or the sitter is gone', () => {
    expect(selectedPin(all, null).features).toEqual([]);
    expect(selectedPin(all, 'otra').features).toEqual([]);
  });
});

describe('layers', () => {
  it('have unique ids across both sources', () => {
    const ids = [...layers, ...selectedLayers].map((one) => one.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('never cluster the selected sitter', () => {
    for (const layer of selectedLayers) expect(layer).not.toHaveProperty('filter');
  });
});

describe('colours', () => {
  it('are the ones of the theme', () => {
    const theme = readFileSync(
      new URL('../../../../../../packages/design-tokens/theme.css', import.meta.url),
      'utf8',
    );
    const token = (name: string) =>
      theme.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`))?.[1];
    expect(COLORS).toMatchObject({
      forest: token('forest'),
      forestDeep: token('forest-deep'),
      coral: token('coral'),
      sun: token('sun'),
      ink: token('ink'),
      surface: token('surface'),
    });
  });
});
