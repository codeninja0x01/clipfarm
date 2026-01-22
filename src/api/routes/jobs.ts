// src/api/routes/jobs.ts
import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { getJobStatus } from '../queue/render-queue';

/**
 * Job status response schema.
 * Includes all information needed for clients to understand job progress.
 */
const jobStatusSchema = z.object({
  jobId: z.string().uuid(),
  status: z.enum(['waiting', 'active', 'completed', 'failed', 'delayed']),
  progress: z.number().min(0).max(100),
  createdAt: z.string().datetime(),
  processedAt: z.string().datetime().nullable(),
  finishedAt: z.string().datetime().nullable(),
  attemptsMade: z.number().int().nonnegative(),
  // Include original request data for reference
  request: z.object({
    templateId: z.string(),
    version: z.string(),
  }),
  // Result only present when completed
  result: z.object({
    outputUrl: z.string().url(),
    renderDurationMs: z.number(),
    completedAt: z.string().datetime(),
  }).nullable(),
  // Error only present when failed
  error: z.string().nullable(),
});

const notFoundSchema = z.object({
  error: z.string(),
});

/**
 * Job routes plugin.
 *
 * GET /api/v1/jobs/:id - Query job status
 */
export const jobRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const server = fastify.withTypeProvider<ZodTypeProvider>();

  /**
   * GET /jobs/:id - Query job status
   *
   * Requirements:
   * - API-02: Provide job status query endpoint
   *
   * Returns comprehensive status including:
   * - Current state (waiting, active, completed, failed, delayed)
   * - Progress percentage (0-100)
   * - Timestamps (created, processed, finished)
   * - Original request summary
   * - Result (if completed) or error (if failed)
   *
   * Recommended polling interval: 3-5 seconds
   * Response includes Retry-After header as guidance.
   */
  server.get(
    '/jobs/:id',
    {
      schema: {
        description: 'Query render job status',
        tags: ['jobs'],
        params: z.object({
          id: z.string().uuid(),
        }),
        response: {
          200: jobStatusSchema,
          404: notFoundSchema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params;

      const status = await getJobStatus(id);

      if (!status) {
        return reply.code(404).send({
          error: `Job "${id}" not found`,
        });
      }

      // Add Retry-After header for polling guidance
      // Recommend 5 seconds for waiting/active, no retry needed for terminal states
      if (status.status === 'waiting' || status.status === 'active') {
        reply.header('Retry-After', '5');
      }

      // Format response
      return reply.send({
        jobId: id,
        status: status.status,
        progress: status.progress,
        createdAt: new Date(status.createdAt).toISOString(),
        processedAt: status.processedAt ? new Date(status.processedAt).toISOString() : null,
        finishedAt: status.finishedAt ? new Date(status.finishedAt).toISOString() : null,
        attemptsMade: status.attemptsMade,
        request: {
          templateId: status.data.instruction.templateId,
          version: status.data.instruction.version,
        },
        result: status.result,
        error: status.error,
      });
    }
  );

  /**
   * GET /jobs - List recent jobs (optional, useful for debugging)
   *
   * Returns last N jobs for observability.
   * Not required by spec but useful for debugging.
   */
  server.get(
    '/jobs',
    {
      schema: {
        description: 'List recent jobs (debugging)',
        tags: ['jobs'],
        querystring: z.object({
          limit: z.coerce.number().int().min(1).max(100).default(10),
          status: z.enum(['waiting', 'active', 'completed', 'failed', 'delayed']).optional(),
        }),
        response: {
          200: z.object({
            jobs: z.array(z.object({
              jobId: z.string(),
              status: z.string(),
              createdAt: z.string(),
            })),
            total: z.number(),
          }),
        },
      },
    },
    async (request, reply) => {
      // Import queue for listing - avoid circular dependency
      const { renderQueue } = await import('../queue/render-queue');

      const { limit, status } = request.query;

      let jobs: any[] = [];

      if (status) {
        // Get jobs by specific status
        switch (status) {
          case 'waiting':
            jobs = await renderQueue.getWaiting(0, limit - 1);
            break;
          case 'active':
            jobs = await renderQueue.getActive(0, limit - 1);
            break;
          case 'completed':
            jobs = await renderQueue.getCompleted(0, limit - 1);
            break;
          case 'failed':
            jobs = await renderQueue.getFailed(0, limit - 1);
            break;
          case 'delayed':
            jobs = await renderQueue.getDelayed(0, limit - 1);
            break;
        }
      } else {
        // Get all recent jobs
        const [waiting, active, completed, failed, delayed] = await Promise.all([
          renderQueue.getWaiting(0, limit - 1),
          renderQueue.getActive(0, limit - 1),
          renderQueue.getCompleted(0, limit - 1),
          renderQueue.getFailed(0, limit - 1),
          renderQueue.getDelayed(0, limit - 1),
        ]);
        jobs = [...waiting, ...active, ...completed, ...failed, ...delayed];
      }

      // Sort by timestamp descending, take limit
      jobs.sort((a, b) => b.timestamp - a.timestamp);
      jobs = jobs.slice(0, limit);

      return reply.send({
        jobs: jobs.map(job => ({
          jobId: job.id,
          status: job.name, // BullMQ job name is our status tracking
          createdAt: new Date(job.timestamp).toISOString(),
        })),
        total: jobs.length,
      });
    }
  );
};
