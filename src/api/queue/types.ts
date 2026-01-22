// src/api/queue/types.ts
import type { UnifiedEditingInstruction } from '../../shared/types';

/**
 * Data stored with each render job in the queue.
 */
export interface RenderJobData {
  /** The editing instruction to render (supports both block-based and scene-based formats) */
  instruction: UnifiedEditingInstruction;
  /** When the job was submitted */
  submittedAt: string;
  /** Optional callback URL for webhook notification */
  webhookUrl?: string;
}

/**
 * Result returned when a render job completes successfully.
 */
export interface RenderJobResult {
  /** URL to the rendered video */
  outputUrl: string;
  /** Render duration in milliseconds */
  renderDurationMs: number;
  /** Timestamp when render completed */
  completedAt: string;
}

/**
 * Job status values returned by the status API.
 */
export type JobStatus =
  | 'waiting'      // In queue, not yet picked up
  | 'active'       // Currently rendering
  | 'completed'    // Successfully rendered
  | 'failed'       // Render failed
  | 'delayed';     // Scheduled for later (retry backoff)
