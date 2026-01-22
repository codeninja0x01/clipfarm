// src/api/routes/render.ts
import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { validateRenderRequest } from '../validation/extended-validation';
import { enqueueRenderJob } from '../queue/render-queue';
import { unifiedEditingInstructionSchema } from '../../shared/schemas';
import type { RenderJobData } from '../queue/types';

/**
 * Response schemas for OpenAPI documentation and type safety.
 */
const acceptedResponseSchema = z.object({
  jobId: z.string().uuid(),
  statusUrl: z.string(),
  message: z.string(),
});

const errorResponseSchema = z.object({
  error: z.string(),
  code: z.string().optional(),
});

/**
 * Render routes plugin.
 *
 * POST /api/v1/render - Submit a render request
 */
export const renderRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const server = fastify.withTypeProvider<ZodTypeProvider>();

  /**
   * POST /render - Submit a render request
   *
   * Requirements:
   * - API-01: Accept render requests via HTTP POST
   * - API-03: Return job ID immediately (202 Accepted)
   * - API-04: Reject invalid requests with 400
   * - VALID-01 through VALID-05: Comprehensive validation
   */
  server.post(
    '/render',
    {
      schema: {
        description: 'Submit a video render request (supports both block-based and scene-based formats)',
        tags: ['render'],
        body: unifiedEditingInstructionSchema,
        response: {
          202: acceptedResponseSchema,
          400: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      // Comprehensive validation (schema + extended rules)
      const validation = validateRenderRequest(request.body);

      if (!validation.success) {
        // API-04: Reject with 400 and clear error message
        return reply.code(400).send({
          error: validation.error,
          code: validation.code,
        });
      }

      // Generate job ID (UUID v4 for distributed safety)
      const jobId = uuidv4();

      // Prepare job data
      const jobData: RenderJobData = {
        instruction: validation.data,
        submittedAt: new Date().toISOString(),
        webhookUrl: validation.data.webhookUrl,
      };

      // Enqueue job (non-blocking)
      await enqueueRenderJob(jobId, jobData);

      // API-03: Return immediately with job ID
      return reply.code(202).send({
        jobId,
        statusUrl: `/api/v1/jobs/${jobId}`,
        message: 'Render job enqueued successfully',
      });
    }
  );
};
