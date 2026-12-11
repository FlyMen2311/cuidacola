import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { z } from 'zod';

/** The contract is derived from the same schemas that validate the requests. */
export function openApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Cuidacola API')
    .setVersion('1')
    .addCookieAuth('better-auth.session_token')
    .build();
  return SwaggerModule.createDocument(app, config, {
    operationIdFactory: (_controller, method) => method,
    standardSchemaConverter: (schema, { schemaType }) => {
      const converted = z.toJSONSchema(schema as z.ZodType, {
        target: 'openapi-3.0',
        io: schemaType,
        // Transforms cannot be described; their input is what the client sends.
        unrepresentable: 'any',
      });
      return { schema: converted };
    },
  });
}
