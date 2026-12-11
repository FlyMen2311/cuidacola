import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { z } from 'zod';

/** OpenAPI 3.0 only allows null in a nullable enum if the list names it; Zod leaves it out. */
function withNullableEnums<T>(schema: T): T {
  return JSON.parse(JSON.stringify(schema), (_key, value) =>
    value?.nullable && value.enum && !value.enum.includes(null)
      ? { ...value, enum: [...value.enum, null] }
      : value,
  );
}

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
      return { schema: withNullableEnums(converted) };
    },
  });
}
