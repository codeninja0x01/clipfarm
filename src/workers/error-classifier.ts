// src/workers/error-classifier.ts
import { UnrecoverableError } from 'bullmq';

/**
 * Determine if an error represents a permanent failure (should not retry).
 *
 * Permanent failures include:
 * - Invalid template or version (TEMPLATE_ERROR)
 * - Schema validation failures (SCHEMA_ERROR)
 * - Composition not found (selectComposition errors)
 * - Duration constraint violations (DURATION_ERROR)
 * - Aspect ratio mismatches (ASPECT_RATIO_ERROR)
 * - Template contradictions (CONTRADICTION_ERROR)
 *
 * Transient failures (should retry):
 * - Network errors (ECONNREFUSED, timeout)
 * - Resource issues (memory, disk space)
 * - Frame extraction failures (temporary render issues)
 *
 * @param error - The error to classify
 * @returns true if error is permanent (no retry), false if transient (retry)
 */
export function isPermanentError(error: Error): boolean {
  const message = error.message;

  // Template validation errors - permanent
  if (message.includes('Invalid template') || message.includes('TEMPLATE_ERROR')) {
    return true;
  }

  // Schema validation errors - permanent
  if (message.includes('Schema validation failed') || message.includes('SCHEMA_ERROR')) {
    return true;
  }

  // Composition errors - permanent (template doesn't exist or wrong version)
  if (message.includes('Composition not found') || message.includes('selectComposition')) {
    return true;
  }

  // Duration constraint violations - permanent
  if (message.includes('DURATION_ERROR')) {
    return true;
  }

  // Aspect ratio mismatches - permanent
  if (message.includes('ASPECT_RATIO_ERROR')) {
    return true;
  }

  // Template contradictions - permanent
  if (message.includes('CONTRADICTION_ERROR')) {
    return true;
  }

  // All other errors are transient (network, resources, temporary failures)
  return false;
}

/**
 * Classify an error and throw the appropriate error type for BullMQ retry logic.
 *
 * - Permanent errors: throw UnrecoverableError (stops retries immediately)
 * - Transient errors: re-throw original error (triggers retry with exponential backoff)
 *
 * This function always throws and never returns normally.
 *
 * @param error - The error to classify and re-throw
 * @throws UnrecoverableError for permanent failures
 * @throws Error (original) for transient failures
 */
export function classifyAndThrow(error: Error): never {
  if (isPermanentError(error)) {
    // Permanent failure - don't retry
    throw new UnrecoverableError(error.message);
  }

  // Transient failure - retry with backoff
  throw error;
}
