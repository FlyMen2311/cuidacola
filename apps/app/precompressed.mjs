// The code, styles and fonts of the web, compressed once while building: as small as they get, which takes too
// long to do for each answer. Run it on a folder with `node precompressed.mjs dist/client`.
import { readdirSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';
import express from 'express';

const compress = promisify(brotliCompress);
const WORTH_IT = /\.(js|mjs|css|ttf)$/;
const COPY = '.br';

export async function compressAll(root) {
  const files = (await readdir(root, { recursive: true })).filter((file) => WORTH_IT.test(file));
  await Promise.all(
    files.map(async (file) => {
      const whole = await readFile(path.join(root, file));
      const small = await compress(whole, {
        params: { [constants.BROTLI_PARAM_SIZE_HINT]: whole.length },
      });
      await writeFile(path.join(root, file + COPY), small);
    }),
  );
  return files.length;
}

/** Serves a folder, with the compressed copy of each file that has one to whoever takes it. */
export function serveFiles(root) {
  const copies = new Set(
    readdirSync(root, { recursive: true })
      .filter((file) => file.endsWith(COPY))
      .map((file) => `/${file.slice(0, -COPY.length).split(path.sep).join('/')}`),
  );
  const files = express.static(root, {
    // The fonts and icons live under `.pnpm`, and a folder starting with a dot is ignored by default:
    // without this they answer 404 and the whole web falls back to a system font.
    dotfiles: 'allow',
    // Files in `_expo`, and the fonts and images, carry a hash of their content in their name.
    setHeaders(response, sent) {
      const file = sent.endsWith(COPY) ? sent.slice(0, -COPY.length) : sent;
      if (file !== sent) {
        response.type(path.extname(file)).set('Content-Encoding', 'br');
      }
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
  });
  return (request, response, next) => {
    let name;
    try {
      name = decodeURIComponent(request.path);
    } catch {
      return files(request, response, next);
    }
    if (!copies.has(name)) return files(request, response, next);
    response.vary('Accept-Encoding');
    if (request.acceptsEncodings('br')) request.url = request.path + COPY;
    files(request, response, next);
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  console.log(`Compressed ${await compressAll(process.argv[2])} files`);
}
