// src/workers/webhooks/types.ts

/**
 * Webhook payload sent to callback URLs.
 *
 * WEBHOOK-01: Minimal payload with job status and video URL
 */
export interface WebhookPayload {
  /** Job ID from original render request */
  jobId: string;
  /** Job completion status */
  status: 'completed' | 'failed';
  /** URL to rendered video (only present on success) */
  videoUrl?: string;
  /** Error message (only present on failure) */
  error?: string;
}

/**
 * Webhook delivery failure record.
 *
 * WEBHOOK-04: Failed deliveries persist for observability
 */
export interface WebhookFailure {
  /** Job ID that triggered the webhook */
  jobId: string;
  /** Target webhook URL */
  url: string;
  /** Payload that failed to deliver */
  payload: WebhookPayload;
  /** Error message from delivery attempt */
  error: string;
  /** Number of delivery attempts made */
  attempts: number;
  /** ISO timestamp of last delivery attempt */
  lastAttempt: string;
}
