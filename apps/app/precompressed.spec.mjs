import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { compressAll, serveFiles } from './precompressed.mjs';

const HASH = '0123456789abcdef0123456789abcdef';
const CODE = 'console.log("hola");\n'.repeat(400);

describe('files compressed while building', () => {
  let root;
  let server;
  let at;
  const get = (url, encoding) => fetch(at + url, { headers: { 'accept-encoding': encoding } });

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'cuidacola-'));
    await mkdir(path.join(root, '_expo'));
    await writeFile(path.join(root, '_expo', `entry-${HASH}.js`), CODE);
    await writeFile(path.join(root, 'worker.mjs'), CODE);
    await writeFile(path.join(root, `font.${HASH}.ttf`), CODE);
    await writeFile(path.join(root, 'icon.png'), CODE);
    await compressAll(root);
    const app = express();
    app.use(serveFiles(root));
    await new Promise((ready) => {
      server = app.listen(0, '127.0.0.1', ready);
    });
    at = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(async () => {
    server?.close();
    await rm(root, { recursive: true, force: true });
  });

  it('sends the small copy to whoever takes it, as what it is', async () => {
    const answer = await get(`/_expo/entry-${HASH}.js?v=1`, 'gzip, deflate, br');
    expect(answer.status).toBe(200);
    expect(answer.headers.get('content-encoding')).toBe('br');
    expect(answer.headers.get('content-type')).toMatch(/javascript/);
    expect(answer.headers.get('vary')).toMatch(/accept-encoding/i);
    expect(answer.headers.get('cache-control')).toContain('immutable');
    expect(Number(answer.headers.get('content-length'))).toBeLessThan(CODE.length / 10);
    expect(await answer.text()).toBe(CODE);
  });

  it('sends the file itself to whoever does not', async () => {
    const answer = await get(`/_expo/entry-${HASH}.js`, 'gzip');
    expect(answer.headers.get('content-encoding')).toBeNull();
    expect(answer.headers.get('vary')).toMatch(/accept-encoding/i);
    expect(await answer.text()).toBe(CODE);
  });

  it('keeps the type and the cache of the worker and the fonts', async () => {
    const worker = await get('/worker.mjs', 'br');
    expect(worker.headers.get('content-type')).toMatch(/^text\/javascript/);
    expect(worker.headers.get('cache-control')).toBe('public, max-age=3600');
    const font = await get(`/font.${HASH}.ttf`, 'br');
    expect(font.headers.get('content-encoding')).toBe('br');
    expect(font.headers.get('content-type')).toBe('font/ttf');
    expect(font.headers.get('cache-control')).toContain('immutable');
  });

  it('leaves pictures alone, and what does not exist to the next one', async () => {
    expect((await get('/icon.png', 'br')).headers.get('content-encoding')).toBeNull();
    expect((await get('/nothing.js', 'br')).status).toBe(404);
    expect((await get('/%E0%A4%A.js', 'br')).status).toBe(404);
  });

  it('writes a copy that opens to the same file', async () => {
    const small = await readFile(path.join(root, 'worker.mjs.br'));
    expect(brotliDecompressSync(small).toString()).toBe(CODE);
  });
});
