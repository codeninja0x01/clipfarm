// src/api/server.ts
import 'dotenv/config';
import Fastify, { FastifyInstance } from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { renderRoutes } from './routes/render';
import { jobRoutes } from './routes/jobs';

/**
 * Build Fastify server with Zod type provider.
 *
 * Uses Zod for request/response validation with automatic TypeScript inference.
 */
export function buildServer(): FastifyInstance {
  const server = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
    },
  });

  // Set up Zod validation
  server.setValidatorCompiler(validatorCompiler);
  server.setSerializerCompiler(serializerCompiler);

  // Register routes
  server.register(renderRoutes, { prefix: '/api/v1' });
  server.register(jobRoutes, { prefix: '/api/v1' });

  // Health check endpoint
  server.get('/health', async () => ({ status: 'ok' }));

  return server;
}

/**
 * Start the server on configured port.
 */
export async function startServer(server: FastifyInstance): Promise<void> {
  const port = parseInt(process.env.PORT || '3000', 10);
  const host = process.env.HOST || '0.0.0.0';

  try {
    await server.listen({ port, host });
    console.log(`Server listening on ${host}:${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

// Allow running directly: node dist/api/server.js
if (require.main === module) {
  const server = buildServer();
  startServer(server);
}
