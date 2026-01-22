// src/workers/render-worker.ts
import { Worker } from 'bullmq';
import type { RenderJobData, RenderJobResult } from '../api/queue/types';
import { executeRender } from './render-executor';
import { classifyAndThrow } from './error-classifier';
import { browserPool } from './browser-pool';

/**
 * BullMQ worker process for render jobs.
 *
 * This is the heart of async job processing:
 * - Picks up jobs from the 'render' queue
 * - Delegates rendering to executeRender
 * - Handles errors intelligently via classifyAndThrow
 * - Manages graceful shutdown to prevent orphaned processes
 *
 * Run via: npm run worker
 */

// Redis connection (must match render-queue.ts exactly)
const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  maxRetriesPerRequest: null,  // CRITICAL for BullMQ workers
};

// Create BullMQ worker
const worker = new Worker<RenderJobData, RenderJobResult>(
  'render',  // MUST match queue name in render-queue.ts
  async (job) => {
    console.log(`[Worker] Processing job ${job.id}`);

    try {
      const result = await executeRender(job.data, job);
      console.log(`[Worker] Job ${job.id} completed in ${result.renderDurationMs}ms`);
      return result;
    } catch (error) {
      console.error(`[Worker] Job ${job.id} failed:`, (error as Error).message);
      // Classify error and throw appropriately
      // This never returns - either throws UnrecoverableError or re-throws original
      classifyAndThrow(error as Error);
    }
  },
  {
    connection,
    concurrency: parseInt(process.env.WORKER_CONCURRENCY || '2', 10),
  }
);

// Event handlers for monitoring and debugging
worker.on('error', (err) => {
  console.error('[Worker] Error:', err.message);
});

worker.on('completed', (job, result) => {
  console.log(`[Worker] Job ${job.id} completed successfully (${result.renderDurationMs}ms)`);
});

worker.on('failed', (job, err) => {
  console.error(`[Worker] Job ${job?.id} failed permanently:`, err.message);
});

worker.on('stalled', (jobId) => {
  console.warn(`[Worker] Job ${jobId} stalled`);
});

// Graceful shutdown handling
let isShuttingDown = false;

const shutdown = async (signal: string) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`[Worker] Received ${signal}, shutting down gracefully...`);

  // Stop accepting new jobs, wait for current job to complete
  await worker.close();
  console.log('[Worker] Worker closed');

  // Close browser pool
  await browserPool.close();
  console.log('[Worker] Browser pool closed');

  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Startup log
console.log('[Worker] Render worker started');
console.log(`[Worker] Redis: ${connection.host}:${connection.port}`);
console.log(`[Worker] Concurrency: ${process.env.WORKER_CONCURRENCY || '2'}`);
