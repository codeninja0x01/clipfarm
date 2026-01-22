// src/workers/render-executor.ts
import { bundle } from '@remotion/bundler';
import { selectComposition, renderMedia } from '@remotion/renderer';
import type { Job } from 'bullmq';
import fs from 'fs/promises';
import { browserPool } from './browser-pool';
import type { EditingInstruction } from '../shared/types';
import type { RenderJobData, RenderJobResult } from '../api/queue/types';
import { getCompositionId } from '../shared/registry';
import { uploadVideo } from './storage/uploader';

/**
 * Constants for Remotion rendering configuration.
 */
const ENTRY_POINT = './src/index.ts';
const RENDER_TIMEOUT_MS = parseInt(
  process.env.RENDER_TIMEOUT_MS || '300000',
  10
); // 5 minutes default
const OUTPUT_DIR = process.env.RENDER_OUTPUT_DIR || '/tmp';

/**
 * Execute a Remotion render job.
 *
 * This function bundles the Remotion project, selects the appropriate composition,
 * and renders the video to a local file with progress tracking.
 *
 * @param data - The render job data containing the editing instruction
 * @param job - The BullMQ job instance for progress updates
 * @returns Render result with output path and metadata
 * @throws Error if template is invalid, composition not found, or render fails
 */
export async function executeRender(
  data: RenderJobData,
  job: Job
): Promise<RenderJobResult> {
  const startTime = Date.now();
  const { instruction } = data;

  // Step 1: Bundle the Remotion project (0-10%)
  await job.updateProgress(10);
  const bundleLocation = await bundle({
    entryPoint: ENTRY_POINT,
    webpackOverride: (config) => config,
  });

  // Step 2: Get composition ID from registry (validates template/version)
  await job.updateProgress(20);
  // This throws if template/version is invalid - error will propagate to worker
  const compositionId = getCompositionId(
    instruction.templateId,
    instruction.version
  );

  // Step 3: Select composition with input props
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: compositionId,
    inputProps: instruction,
  });

  // Step 4: Get browser instance from pool
  const browser = await browserPool.getBrowser();

  // Step 5: Generate output path
  const outputPath = `${OUTPUT_DIR}/render-${job.id}.mp4`;

  // Step 6: Render video with progress tracking (30-90%)
  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    outputLocation: outputPath,
    inputProps: instruction,
    puppeteerInstance: browser,
    timeoutInMilliseconds: RENDER_TIMEOUT_MS,
    onProgress: ({ renderedFrames, encodedFrames }) => {
      // Scale progress from 30% to 90%
      // Total work is rendering + encoding (2x frame count)
      const totalWork = composition.durationInFrames * 2;
      const completed = renderedFrames + encodedFrames;
      const renderProgress = Math.floor((completed / totalWork) * 60);
      job.updateProgress(30 + Math.min(renderProgress, 60));
    },
  });

  // Step 7: Upload to GCS and cleanup temp file
  let videoUrl: string;
  try {
    // Upload rendered video to GCS
    videoUrl = await uploadVideo(
      outputPath,
      job.id!,
      instruction.templateId,
      instruction.version
    );

    console.log(`[Executor] Video uploaded to GCS: ${videoUrl}`);
  } finally {
    // Always cleanup temp file, even if upload fails
    try {
      await fs.unlink(outputPath);
      console.log(`[Executor] Cleaned up temp file: ${outputPath}`);
    } catch (unlinkError) {
      console.error(`[Executor] Failed to delete temp file ${outputPath}:`, (unlinkError as Error).message);
      // Don't throw - upload already succeeded or error will propagate
    }
  }

  // Step 8: Update to 100% and return result
  await job.updateProgress(100);

  return {
    outputUrl: videoUrl, // GCS public URL
    renderDurationMs: Date.now() - startTime,
    completedAt: new Date().toISOString(),
  };
}
