import { Asset } from 'expo-asset';
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { EARLY_PRESSES } from '../hooks/early-presses';

// The brand font is registered by JavaScript, so without this the browser only asks for it after
// both bundles ran, and until then the page is painted in the serif of the browser. Declaring the
// fonts in the HTML, and asking for them there, puts the brand in the first paint.
const FONTS = [
  {
    token: 'body',
    family: 'PlusJakartaSans_400Regular',
    file: require('@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf'),
  },
  {
    token: 'semibold',
    family: 'PlusJakartaSans_600SemiBold',
    file: require('@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf'),
  },
  {
    token: 'heading',
    family: 'PlusJakartaSans_800ExtraBold',
    file: require('@expo-google-fonts/plus-jakarta-sans/800ExtraBold/PlusJakartaSans_800ExtraBold.ttf'),
  },
].map(({ file, ...font }) => ({ ...font, href: Asset.fromModule(file).uri }));

// The tokens name one font because native takes a single name; the web also gets a sans to wait
// with. No quotes in here: React would escape them.
const FONT_CSS = [
  ...FONTS.map(
    ({ family, href }) =>
      `@font-face{font-family:${family};src:url(${href}) format(truetype);font-display:swap}`,
  ),
  `:root{${FONTS.map(({ token, family }) => `--font-${token}:${family},system-ui,sans-serif`).join(';')}}`,
].join('');

/**
 * The HTML shell of the web export, here so that screen readers get the real language.
 * Expo hands over the stylesheets and scripts through the document context: a shell
 * that does not place them produces a page with no styles and no JavaScript.
 */
export default function Html({ children }: PropsWithChildren) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();

  return (
    <html {...htmlAttributes} lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#fbf7f2" />
        {FONTS.map(({ href }) => (
          <link key={href} rel="preload" as="font" type="font/ttf" href={href} crossOrigin="" />
        ))}
        <style>{FONT_CSS}</style>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own text, with nothing of anyone in it. */}
        <script dangerouslySetInnerHTML={{ __html: EARLY_PRESSES }} />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
