// src/workers/webhooks/sender.ts
import axios from 'axios';
import axiosRetry from 'axios-retry';
import type { WebhookPayload, WebhookFailure } from './types';

/**
 * Validate bearer token env var at module load.
 * WEBHOOK-02: Global token from env var for authentication
 */
const WEBHOOK_BEARER_TOKEN = process.env.WEBHOOK_BEARER_TOKEN;
if (!WEBHOOK_BEARER_TOKEN) {
  throw new Error(
    'WEBHOOK_BEARER_TOKEN environment variable is required for webhook delivery'
  );
}

/**
 * Axios client configured with retry logic.
 *
 * WEBHOOK-03: Failed deliveries retry with exponential backoff
 * - 3 retry attempts
 * - Exponential backoff
 * - Retries on: network errors, timeouts, 5xx, 429
 * - Does NOT retry on other 4xx errors (client errors)
 */
const webhookClient = axios.create({
  timeout: 10000, // 10 second timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosRetry(webhookClient, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) => {
    // Retry on network errors
    if (axiosRetry.isNetworkError(error)) {
      return true;
    }

    // Retry on timeout errors
    if (error.code === 'ECONNABORTED') {
      return true;
    }

    // Retry on 5xx server errors and 429 rate limit
    if (error.response) {
      const status = error.response.status;
      return status >= 500 || status === 429;
    }

    return false;
  },
});

/**
 * In-memory storage for webhook delivery failures.
 * WEBHOOK-04: Failed deliveries persist for observability
 *
 * TODO: Migrate to database in future for persistence across restarts
 */
const webhookFailures: WebhookFailure[] = [];

/**
 * Send webhook to callback URL.
 *
 * WEBHOOK-01: Delivers jobId, status, videoUrl to provided URL
 * WEBHOOK-02: Bearer token authentication
 * WEBHOOK-03: Retries with exponential backoff
 * WEBHOOK-04: Failed deliveries tracked
 *
 * @param url Target webhook URL
 * @param payload Webhook payload to send
 * @throws Error if delivery fails after all retries
 */
export async function sendWebhook(
  url: string,
  payload: WebhookPayload
): Promise<void> {
  try {
    await webhookClient.post(url, payload, {
      headers: {
        Authorization: `Bearer ${WEBHOOK_BEARER_TOKEN}`,
      },
    });

    console.log(`[Webhook] Successfully delivered to ${url} for job ${payload.jobId}`);
  } catch (error) {
    // All retries exhausted - persist failure for observability
    const failure: WebhookFailure = {
      jobId: payload.jobId,
      url,
      payload,
      error: error instanceof Error ? error.message : String(error),
      attempts: 4, // Initial attempt + 3 retries
      lastAttempt: new Date().toISOString(),
    };

    webhookFailures.push(failure);

    console.error(
      `[Webhook] Failed to deliver to ${url} for job ${payload.jobId} after ${failure.attempts} attempts:`,
      failure.error
    );

    // Re-throw to signal failure to caller
    throw error;
  }
}

/**
 * Get all webhook delivery failures for observability.
 *
 * @returns Array of webhook failures
 */
export function getWebhookFailures(): ReadonlyArray<WebhookFailure> {
  return webhookFailures;
}
