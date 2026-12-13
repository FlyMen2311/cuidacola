import { Readable } from 'node:stream';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';

/** Webhook signatures are checked against the exact bytes that arrived, so those routes keep them. */
const SIGNED = /\/webhooks\/[a-z]+$/;

declare module 'fastify' {
  interface FastifyRequest {
    rawBody?: Buffer;
  }
}

export function keepRawBody(app: NestFastifyApplication): void {
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('preParsing', async (request, _reply, payload) => {
      if (!SIGNED.test(request.url.split('?')[0] ?? '')) return payload;
      const chunks: Buffer[] = [];
      for await (const chunk of payload) chunks.push(Buffer.from(chunk));
      const raw = Buffer.concat(chunks);
      request.rawBody = raw;
      return Readable.from(raw);
    });
}
