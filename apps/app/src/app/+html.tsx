import { Asset } from 'expo-asset';
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

// The brand font is registered by JavaScript, so without this the browser only asks for it after
// both bundles ran, and the headline is painted twice (fallback, then brand). Asking from the HTML
// puts the file in flight with the first request.
const FONTS = [
  require('@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf'),
  require('@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf'),
  require('@expo-google-fonts/plus-jakarta-sans/800ExtraBold/PlusJakartaSans_800ExtraBold.ttf'),
].map((module) => Asset.fromModule(module).uri);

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
        {FONTS.map((href) => (
          <link key={href} rel="preload" as="font" type="font/ttf" href={href} crossOrigin="" />
        ))}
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
