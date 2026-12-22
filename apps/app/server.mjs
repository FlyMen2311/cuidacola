// The web app, served by Node: Expo Router renders each page on the server, so that the first
// response already holds the content (spec 005, FR-010). Run it with `pnpm serve` after `pnpm build`.
import path from 'node:path';
import compression from 'compression';
import { createRequestHandler } from 'expo-server/adapter/express';
import express from 'express';
import { androidAssetLinks, appleAssociation } from './app-links.mjs';

const root = process.cwd();
const port = Number(process.env.PORT ?? 8080);
const app = express();

app.disable('x-powered-by');
// Not logged: a reset link carries a one-time token in its query, and nothing here needs it.

// What nginx added before, now that it no longer stands in front.
app.use((_request, response, next) => {
  response.set({
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  });
  next();
});

app.get('/healthz', (_request, response) => {
  response.type('text/plain').send('ok');
});

// Links that open the app (spec 012, T015). Each is published only when its identifiers are set.
const assetLinks = androidAssetLinks(process.env);
const association = appleAssociation(process.env);
app.get('/.well-known/assetlinks.json', (_request, response) => {
  if (assetLinks) response.json(assetLinks);
  else response.sendStatus(404);
});
app.get('/.well-known/apple-app-site-association', (_request, response) => {
  if (association) response.type('application/json').send(JSON.stringify(association));
  else response.sendStatus(404);
});

// A sitter that is not public is a page that does not exist: the 404 is what tells a search engine
// to drop it, and the person gets a way back. The page itself would answer 200 (and say so).
const API =
  process.env.API_INTERNAL_URL ?? process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
const GONE = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>No disponible · Cuidacola</title></head><body style="font-family:system-ui,sans-serif;background:#faf7f2;color:#1f2a24;display:grid;place-items:center;min-height:100vh;margin:0"><main style="text-align:center;padding:24px"><h1>Este cuidador ya no está disponible</h1><p><a href="/search" style="color:#1f6f54;font-weight:600">Buscar otro cuidador</a></p></main></body></html>`;
app.get('/sitters/:id', async (request, response, next) => {
  try {
    const found = await fetch(`${API}/v1/sitters/${encodeURIComponent(request.params.id)}`, {
      headers: process.env.INTERNAL_API_KEY
        ? { 'x-internal-key': process.env.INTERNAL_API_KEY }
        : {},
    });
    if (found.status === 404) {
      return response.status(404).set('X-Robots-Tag', 'noindex').type('html').send(GONE);
    }
  } catch {
    // The API is not answering: the page will say so by itself.
  }
  next();
});

app.use(compression());
app.use(
  express.static(path.join(root, 'dist/client'), {
    // The fonts and icons live under `.pnpm`, and a folder starting with a dot is ignored by default:
    // without this they answer 404 and the whole web falls back to a system font.
    dotfiles: 'allow',
    // Files in `_expo`, and the fonts and images, carry a hash of their content in their name.
    setHeaders(response, file) {
      if (file.includes(`${path.sep}_expo${path.sep}`) || /\.[0-9a-f]{32}\.\w+$/.test(file)) {
        response.set('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (file.endsWith('.mjs')) {
        // A module worker is refused unless it is served as JavaScript.
        response.set({
          'Content-Type': 'text/javascript',
          'Cache-Control': 'public, max-age=3600',
        });
      }
    },
  }),
);
app.use(createRequestHandler({ build: path.join(root, 'dist/server') }));

app.listen(port, () => {
  console.log(`Cuidacola web on http://localhost:${port}`);
});
