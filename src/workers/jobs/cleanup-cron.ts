// src/workers/jobs/cleanup-cron.ts
import cron, { type ScheduledTask } from 'node-cron';
import fs from 'fs/promises';
import path from 'path';

/**
 * Periodic cleanup job for orphaned render files.
 *
 * Runs daily at 3 AM to scan the render output directory and delete
 * files older than the configured threshold (default: 48 hours).
 *
 * This catches orphaned files from:
 * - Worker crashes during upload
 * - Network failures preventing upload completion
 * - Manual testing that doesn't trigger cleanup
 */

const RENDER_OUTPUT_DIR = process.env.RENDER_OUTPUT_DIR || '/tmp';
const CLEANUP_MAX_AGE_HOURS = parseInt(
  process.env.CLEANUP_MAX_AGE_HOURS || '48',
  10
);

let scheduledTask: ScheduledTask | null = null;

/**
 * Start the periodic cleanup job.
 *
 * Schedule: Daily at 3 AM (cron: '0 3 * * *')
 * - Scans RENDER_OUTPUT_DIR for render-*.mp4 files
 * - Deletes files older than CLEANUP_MAX_AGE_HOURS
 * - Logs each deletion with file age for observability
 * - Continues on individual file errors (doesn't abort job)
 */
export function startCleanupJob(): void {
  if (scheduledTask) {
    console.log('[Cleanup] Job already running');
    return;
  }

  scheduledTask = cron.schedule('0 3 * * *', async () => {
    console.log('[Cleanup] Starting orphaned file cleanup...');

    const maxAgeMs = CLEANUP_MAX_AGE_HOURS * 60 * 60 * 1000;
    const now = Date.now();
    let deletedCount = 0;
    let errorCount = 0;

    try {
      const files = await fs.readdir(RENDER_OUTPUT_DIR);
      const renderFiles = files.filter((file) => file.startsWith('render-') && file.endsWith('.mp4'));

      console.log(`[Cleanup] Found ${renderFiles.length} render files to check`);

      for (const file of renderFiles) {
        const filePath = path.join(RENDER_OUTPUT_DIR, file);

        try {
          const stats = await fs.stat(filePath);
          const ageMs = now - stats.mtimeMs;

          if (ageMs > maxAgeMs) {
            await fs.unlink(filePath);
            const ageHours = Math.round(ageMs / 1000 / 60 / 60);
            console.log(`[Cleanup] Deleted orphaned file: ${file} (${ageHours}h old)`);
            deletedCount++;
          }
        } catch (error) {
          console.error(`[Cleanup] Error processing ${file}:`, (error as Error).message);
          errorCount++;
          // Continue with other files
        }
      }

      console.log(`[Cleanup] Cleanup complete: ${deletedCount} deleted, ${errorCount} errors`);
    } catch (error) {
      console.error('[Cleanup] Job failed:', (error as Error).message);
    }
  });

  console.log(`[Cleanup] Job scheduled (daily at 3 AM, max age: ${CLEANUP_MAX_AGE_HOURS}h)`);
}

/**
 * Stop the periodic cleanup job.
 *
 * Called during worker graceful shutdown to prevent orphaned cron tasks.
 */
export function stopCleanupJob(): void {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('[Cleanup] Job stopped');
  }
}
