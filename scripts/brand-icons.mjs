// Renders the app icons from the brand mark. Run with: bash scripts/brand-icons.sh
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire('/repo/e2e/package.json')('@playwright/test');
const source = readFileSync('/repo/apps/app/src/components/brand/mark.ts', 'utf8');
const tail = source.match(/TAIL_PATH =\s*'([^']+)'/)[1];
const tip = source.match(/TIP_PATH =\s*'([^']+)'/)[1];

const FOREST = '#1f6f54';
const SUN = '#ffc857';
const CORAL = '#ff7a59';

// `scale` is the share of the canvas the mark occupies.
function svg({ size, scale, background, mark = SUN, dot = CORAL }) {
  const span = 72 / scale;
  const origin = 50 - span / 2;
  const fill = background
    ? `<rect x="${origin}" y="${origin}" width="${span}" height="${span}" fill="${background}"/>`
    : '';
  const path = mark ? `<path d="${tail}" fill="${mark}"/>` : '';
  const end = dot ? `<path d="${tip}" fill="${dot}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${origin} ${origin} ${span} ${span}">${fill}${path}${end}</svg>`;
}

const icons = {
  icon: { size: 1024, scale: 0.72, background: FOREST },
  favicon: { size: 48, scale: 0.84, background: FOREST },
  'splash-icon': { size: 1024, scale: 0.72, mark: FOREST },
  // Android crops adaptive icons, so the mark stays inside the central safe zone.
  'android-icon-foreground': { size: 1024, scale: 0.5 },
  'android-icon-background': { size: 1024, scale: 0.5, background: FOREST, mark: null, dot: null },
  'android-icon-monochrome': { size: 1024, scale: 0.5, mark: '#ffffff', dot: '#ffffff' },
};

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, options] of Object.entries(icons)) {
  await page.setViewportSize({ width: options.size, height: options.size });
  await page.setContent(`<body style="margin:0">${svg(options)}`);
  await page.screenshot({ path: `/repo/apps/app/assets/${name}.png`, omitBackground: true });
}
await browser.close();
