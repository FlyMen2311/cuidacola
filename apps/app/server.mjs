// The web app, served by Node: Expo Router renders each page on the server, so that the first
// response already holds the content (spec 005, FR-010). Run it with `pnpm serve` after `pnpm build`.
import path from 'node:path';
import compression from 'compression';
import { createRequestHandler } from 'expo-server/adapter/express';
import express from 'express';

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

app.use(compression());
app.use(
  express.static(path.join(root, 'dist/client'), {
    // Files in `_expo` carry a hash of their content in their name.
    setHeaders(response, file) {
      if (file.includes(`${path.sep}_expo${path.sep}`)) {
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
