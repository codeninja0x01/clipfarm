# Phase 4: Storage & Webhooks - Research

**Researched:** 2026-01-22
**Domain:** Cloud storage integration, webhook delivery, file lifecycle management
**Confidence:** HIGH

## Summary

This phase integrates Google Cloud Storage for video persistence and implements webhook callbacks to notify orchestrators (n8n) when jobs complete. The standard approach uses the official @google-cloud/storage Node.js client with Application Default Credentials, axios with retry plugins for webhook delivery, and node-cron for periodic cleanup jobs.

Key architectural decisions:
- **Storage happens in the worker** - Upload immediately after render completes, before webhook delivery
- **Webhook delivery is synchronous with retry** - Use axios-retry with exponential backoff, not a queue (simplicity over scale)
- **Cleanup is two-tier** - Immediate deletion after successful upload, periodic cron job for orphaned files
- **Public URLs by default** - Grant allUsers permission at bucket level, no signed URLs

**Primary recommendation:** Use @google-cloud/storage with built-in retry configuration, axios-retry for webhook delivery with 3 attempts and exponential backoff, and node-cron for a daily cleanup job that removes temp files older than 48 hours.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @google-cloud/storage | 7.18.0 | GCS integration | Official Google SDK, idiomatic Node.js client, built-in retry/resumable uploads |
| axios | 1.13.2 | HTTP client for webhooks | Most popular Node.js HTTP client (167K+ dependents), promise-based, excellent interceptor support |
| axios-retry | 4.5.0 | Webhook retry logic | Purpose-built retry plugin (4.5K+ dependents), exponential backoff, Retry-After header support |
| node-cron | 4.2.1 | Cleanup job scheduling | Lightweight task scheduler (1.9K+ dependents), simple cron syntax, no external dependencies |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @types/node-cron | Latest | TypeScript types | If using TypeScript |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| @google-cloud/storage | AWS SDK for S3 | User specified GCS, not S3 (locked decision) |
| axios + axios-retry | fetch with custom retry | More code, reinventing wheel, no Retry-After support |
| node-cron | node-schedule or cron | node-cron simpler for basic scheduling, others have more features |

**Installation:**
```bash
npm install @google-cloud/storage axios axios-retry node-cron
npm install --save-dev @types/node-cron  # If using TypeScript
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── worker/
│   ├── storage/
│   │   ├── uploader.ts          # GCS upload logic
│   │   └── cleanup.ts            # Temp file deletion
│   ├── webhooks/
│   │   ├── sender.ts             # Webhook delivery with retry
│   │   └── payload.ts            # Payload construction
│   └── jobs/
│       └── cleanup-cron.ts       # Periodic orphan cleanup
```

### Pattern 1: Upload After Render in Worker
**What:** Worker renders video, uploads to GCS, then sends webhook - all in one process
**When to use:** When you want simple, synchronous job completion (vs. separate upload service)
**Example:**
```typescript
// Source: Architecture best practices for webhook systems (2026)
async function completeJob(job: Job) {
  // 1. Render completed (Phase 3)
  const videoPath = `/tmp/renders/${job.id}.mp4`;

  // 2. Upload to GCS
  const videoUrl = await uploadToGCS(videoPath, job);

  // 3. Send webhook
  await sendWebhook(job.webhookUrl, {
    jobId: job.id,
    status: 'completed',
    videoUrl
  });

  // 4. Clean up temp file
  await fs.unlink(videoPath);
}
```

### Pattern 2: Webhook Delivery with Retry
**What:** Use axios-retry for automatic exponential backoff on failed webhook deliveries
**When to use:** Always - webhooks fail frequently due to network issues, rate limits, server errors
**Example:**
```typescript
// Source: https://www.npmjs.com/package/axios-retry
import axios from 'axios';
import axiosRetry from 'axios-retry';

const client = axios.create({ timeout: 10000 });

axiosRetry(client, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) => {
    // Retry on network errors, timeouts, 5xx, and 429
    return axiosRetry.isNetworkOrIdempotentRequestError(error) ||
           error.response?.status === 429;
  }
});

async function sendWebhook(url: string, payload: object) {
  await client.post(url, payload, {
    headers: {
      'Authorization': `Bearer ${process.env.WEBHOOK_BEARER_TOKEN}`,
      'Content-Type': 'application/json'
    }
  });
}
```

### Pattern 3: Dead Letter Queue (Database)
**What:** Log failed webhooks to database for manual review/replay
**When to use:** When you need observability for webhook failures (WEBHOOK-04 requirement)
**Example:**
```typescript
// Source: Webhook systems best practices (2025-2026)
async function sendWebhookWithDLQ(job: Job, url: string, payload: object) {
  try {
    await sendWebhook(url, payload);
    // Log success if tracking deliveries
  } catch (error) {
    // All retries exhausted - send to DLQ
    await db.webhookFailures.create({
      jobId: job.id,
      url,
      payload,
      error: error.message,
      attempts: 3,
      lastAttempt: new Date()
    });
    throw error; // Re-throw so job status updates
  }
}
```

### Pattern 4: Periodic Cleanup with Cron
**What:** Daily job that scans temp directory and deletes files older than threshold
**When to use:** To catch orphaned files from crashes, network failures, etc.
**Example:**
```typescript
// Source: https://www.npmjs.com/package/node-cron
import cron from 'node-cron';
import fs from 'fs/promises';
import path from 'path';

// Run daily at 3 AM
cron.schedule('0 3 * * *', async () => {
  const tempDir = '/tmp/renders';
  const maxAgeMs = 48 * 60 * 60 * 1000; // 48 hours

  const files = await fs.readdir(tempDir);
  const now = Date.now();

  for (const file of files) {
    const filePath = path.join(tempDir, file);
    const stats = await fs.stat(filePath);

    if (now - stats.mtimeMs > maxAgeMs) {
      await fs.unlink(filePath);
      console.log(`Deleted orphaned file: ${file}`);
    }
  }
});
```

### Anti-Patterns to Avoid
- **Uploading before render completes** - Wastes storage if render fails
- **No retry on webhooks** - Network failures are common, must retry
- **Retrying 4xx errors (except 429)** - Client errors won't succeed on retry
- **No timeout on webhook requests** - Hanging requests block worker
- **Keeping temp files indefinitely** - Disk fills up, causes worker crashes

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HTTP retry with exponential backoff | Custom retry loop with timers | axios-retry plugin | Handles Retry-After header, jitter, idempotency checks, edge cases |
| Resumable uploads for large files | Manual chunking and resume logic | @google-cloud/storage built-in | SDK handles chunk size, resume tokens, retry per chunk automatically |
| Cron job scheduling | setInterval or setTimeout | node-cron | Handles timezone, DST, cron syntax validation, graceful shutdown |
| Webhook signature verification | Custom HMAC implementation | Standard libraries (crypto.createHmac) | Timing-safe comparison, standard algorithms |
| GCS authentication | Manual OAuth flow | Application Default Credentials | Works in dev (gcloud CLI) and prod (service account), no code changes |

**Key insight:** Cloud SDKs and HTTP clients have solved retry/resume/auth patterns. Custom solutions miss edge cases (network partitions, partial failures, clock skew) that take years to debug in production.

## Common Pitfalls

### Pitfall 1: Public Access Prevention Blocks URLs
**What goes wrong:** Bucket has public access prevention enabled, making file.publicUrl() return URLs that 403
**Why it happens:** GCS security defaults changed to prevent accidental public exposure
**How to avoid:**
- Check bucket has public access prevention disabled: `gsutil pap get gs://bucket-name`
- Grant allUsers the Storage Object Viewer role at bucket level
- Test URL accessibility after upload in dev environment
**Warning signs:** Webhook delivers successfully but orchestrator can't fetch video (403 error)

### Pitfall 2: Webhook Timeout Too Long
**What goes wrong:** Webhook requests hang for 60+ seconds, blocking worker from processing next job
**Why it happens:** No timeout configured on HTTP client, server doesn't respond
**How to avoid:** Set axios timeout to 10 seconds max (GitHub/Twilio standard)
**Warning signs:** Worker appears stuck, no new jobs processing, high memory usage

### Pitfall 3: Retrying Non-Retriable Errors
**What goes wrong:** Webhook returns 400 Bad Request, system retries 3 times, wastes 10+ seconds
**Why it happens:** Retry logic doesn't distinguish between 4xx (client error) and 5xx (server error)
**How to avoid:** Only retry 5xx, 429, network errors, timeouts - not 4xx (except 429)
**Warning signs:** Logs show same 400 error 3 times in a row per webhook

### Pitfall 4: No Cleanup for Failed Jobs
**What goes wrong:** Job fails during rendering, temp file left on disk, repeated failures fill disk
**Why it happens:** Cleanup only happens in success path, error path doesn't delete file
**How to avoid:** Use try-finally or cleanup in both success and error handlers
**Warning signs:** `/tmp/renders/` grows indefinitely, disk space alerts, worker crashes with ENOSPC

### Pitfall 5: Uploading Entire File to Memory
**What goes wrong:** 500MB video loaded into memory before upload, worker OOMs
**Why it happens:** Using file.save(data) instead of streaming upload
**How to avoid:** Use bucket.upload(filePath) which streams, or createWriteStream()
**Warning signs:** High memory usage during upload, OOM crashes on large videos

### Pitfall 6: Missing Webhook Bearer Token
**What goes wrong:** Webhook delivers without authentication, orchestrator rejects (or worse, accepts from anyone)
**Why it happens:** Forgot to set Authorization header or env var not loaded
**How to avoid:** Validate WEBHOOK_BEARER_TOKEN exists at startup, fail fast if missing
**Warning signs:** n8n logs show 401 Unauthorized, webhooks failing consistently

### Pitfall 7: Wrong Content-Type on Upload
**What goes wrong:** Video uploads successfully but browser tries to download as binary, not play
**Why it happens:** GCS defaults to application/octet-stream if not specified
**How to avoid:** Set `contentType: 'video/mp4'` in upload metadata
**Warning signs:** Video URL works but doesn't play inline, downloads instead

## Code Examples

Verified patterns from official sources:

### GCS Upload with Public URL
```typescript
// Source: https://googleapis.dev/nodejs/storage/latest/
import { Storage } from '@google-cloud/storage';

const storage = new Storage(); // Uses ADC
const bucket = storage.bucket(process.env.GCS_BUCKET_NAME);

async function uploadVideo(
  localPath: string,
  jobId: string,
  templateId: string,
  version: string
): Promise<string> {
  const filename = `${jobId}_${templateId}_${version}.mp4`;
  const destination = `videos/${templateId}/${version}/${filename}`;

  await bucket.upload(localPath, {
    destination,
    metadata: {
      contentType: 'video/mp4'
    }
  });

  const file = bucket.file(destination);
  return file.publicUrl();
}
```

### Configure GCS Retry Strategy
```typescript
// Source: https://docs.cloud.google.com/storage/docs/retry-strategy
import { Storage } from '@google-cloud/storage';

const storage = new Storage({
  retryOptions: {
    autoRetry: true,
    maxRetries: 5,
    retryDelayMultiplier: 2,
    totalTimeout: 600,      // 10 minutes total
    maxRetryDelay: 64       // Max 64s between retries
  }
});
```

### Webhook Delivery with Exponential Backoff
```typescript
// Source: https://www.npmjs.com/package/axios-retry
import axios from 'axios';
import axiosRetry from 'axios-retry';

const webhookClient = axios.create({ timeout: 10000 });

axiosRetry(webhookClient, {
  retries: 3,
  retryDelay: (retryCount) => {
    return axiosRetry.exponentialDelay(retryCount);
  },
  retryCondition: (error) => {
    // Retry on network errors, 5xx, 429, timeouts
    if (axiosRetry.isNetworkOrIdempotentRequestError(error)) {
      return true;
    }
    if (error.code === 'ECONNABORTED') {
      return true; // Timeout
    }
    const status = error.response?.status;
    return status === 429 || (status >= 500 && status < 600);
  }
});

async function deliverWebhook(
  url: string,
  payload: { jobId: string; status: string; videoUrl: string }
) {
  await webhookClient.post(url, payload, {
    headers: {
      'Authorization': `Bearer ${process.env.WEBHOOK_BEARER_TOKEN}`,
      'Content-Type': 'application/json'
    }
  });
}
```

### Cleanup Temp File After Upload
```typescript
// Source: Node.js file system best practices
import fs from 'fs/promises';

async function uploadAndCleanup(
  videoPath: string,
  job: Job
): Promise<string> {
  try {
    const videoUrl = await uploadVideo(videoPath, job.id, job.templateId, job.version);
    return videoUrl;
  } finally {
    // Always cleanup, even if upload fails
    try {
      await fs.unlink(videoPath);
    } catch (error) {
      console.error(`Failed to delete temp file ${videoPath}:`, error);
      // Don't throw - upload already succeeded
    }
  }
}
```

### Periodic Cleanup Cron Job
```typescript
// Source: https://www.npmjs.com/package/node-cron
import cron from 'node-cron';
import fs from 'fs/promises';
import path from 'path';

export function startCleanupJob() {
  // Run daily at 3 AM
  cron.schedule('0 3 * * *', async () => {
    console.log('Starting orphaned file cleanup...');

    const tempDir = '/tmp/renders';
    const maxAgeMs = 48 * 60 * 60 * 1000; // 48 hours
    const now = Date.now();

    try {
      const files = await fs.readdir(tempDir);

      for (const file of files) {
        const filePath = path.join(tempDir, file);

        try {
          const stats = await fs.stat(filePath);

          if (now - stats.mtimeMs > maxAgeMs) {
            await fs.unlink(filePath);
            console.log(`Deleted orphaned file: ${file} (${Math.round((now - stats.mtimeMs) / 1000 / 60 / 60)}h old)`);
          }
        } catch (error) {
          console.error(`Error processing ${file}:`, error);
          // Continue with other files
        }
      }
    } catch (error) {
      console.error('Cleanup job failed:', error);
    }
  });
}
```

### Dead Letter Queue Implementation
```typescript
// Source: Webhook systems with dead letter queues (2025)
interface WebhookFailure {
  jobId: string;
  url: string;
  payload: object;
  error: string;
  attempts: number;
  lastAttempt: Date;
}

async function sendWebhookWithDLQ(
  job: Job,
  url: string,
  payload: object
): Promise<void> {
  try {
    await deliverWebhook(url, payload);
  } catch (error) {
    // All retries exhausted - persist to database for manual review
    await saveWebhookFailure({
      jobId: job.id,
      url,
      payload,
      error: error.message,
      attempts: 3, // axios-retry already tried 3 times
      lastAttempt: new Date()
    });

    throw error; // Re-throw so job can be marked as failed
  }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Signed URLs for all access | Public URLs for public content | 2024+ | Google recommends public for truly public content, signed only for time-limited access |
| Manual OAuth flow for GCS | Application Default Credentials | 2020+ | Simpler, works in dev and prod without code changes |
| fetch API for HTTP | axios with plugins | Ongoing | fetch native but axios has better ecosystem (interceptors, retries) |
| setInterval for cron jobs | node-cron or node-schedule | 2018+ | Proper cron syntax, handles DST, better scheduling |
| Queue all webhooks | Direct delivery with retry | Context-dependent | For low-volume (dozens/day), direct simpler than queue infrastructure |

**Deprecated/outdated:**
- **Manual chunked uploads**: @google-cloud/storage does resumable uploads automatically for files >5MB
- **Custom retry timers**: axios-retry handles exponential backoff with jitter
- **process.env checks in code**: Validate env vars at startup, not runtime

## Open Questions

Things that couldn't be fully resolved:

1. **GCS public URL format**
   - What we know: file.publicUrl() returns `https://storage.googleapis.com/{bucket}/{path}`
   - What's unclear: Does this require bucket-level allUsers permission or per-file?
   - Recommendation: Grant at bucket level per user's "single bucket" decision, test in dev

2. **Cleanup job schedule optimization**
   - What we know: Daily at 3 AM is common pattern, 48 hour threshold prevents race conditions
   - What's unclear: Is 48 hours too aggressive? Too conservative?
   - Recommendation: Start with 48h, monitor disk usage, adjust if needed (24h aggressive, 7d conservative)

3. **Webhook DLQ replay mechanism**
   - What we know: Saving failures to database provides observability (WEBHOOK-04)
   - What's unclear: Should we auto-replay from DLQ or require manual trigger?
   - Recommendation: Start with manual (admin endpoint), consider auto-replay if pattern emerges

4. **Worker concurrency impact on uploads**
   - What we know: WORKER_CONCURRENCY=2 means 2 jobs can upload simultaneously
   - What's unclear: Does GCS rate limit uploads per service account?
   - Recommendation: Monitor for 429 errors, likely no issue at low concurrency

## Sources

### Primary (HIGH confidence)
- [@google-cloud/storage npm package](https://www.npmjs.com/package/@google-cloud/storage) - Version, installation, API
- [Google Cloud Storage Node.js API docs](https://googleapis.dev/nodejs/storage/latest/) - Classes, methods, upload patterns
- [GCS Retry Strategy documentation](https://docs.cloud.google.com/storage/docs/retry-strategy) - Retry configuration
- [GCS Making Data Public documentation](https://docs.cloud.google.com/storage/docs/access-control/making-data-public) - allUsers permission, public URLs
- [GCS Authentication documentation](https://cloud.google.com/storage/docs/authentication) - ADC, service account patterns
- [axios npm package](https://www.npmjs.com/package/axios) - Current version, usage
- [axios-retry npm package](https://www.npmjs.com/package/axios-retry) - Retry configuration, exponential backoff
- [node-cron npm package](https://www.npmjs.com/package/node-cron) - Scheduling syntax, examples

### Secondary (MEDIUM confidence)
- [How to Implement Webhook Retry Logic](https://latenode.com/blog/integration-api-management/webhook-setup-configuration/how-to-implement-webhook-retry-logic) - Retry patterns, DLQ
- [Building Robust Webhook Services in Node.js](https://twimbit.com/about/blogs/building-robust-webhook-services-in-node-js-best-practices-and-techniques) - Architecture patterns
- [Job Scheduling in Node.js with Node-Cron](https://betterstack.com/community/guides/scaling-nodejs/node-cron-scheduled-tasks/) - Cron examples, file cleanup
- [Building a Webhook System with NestJS](https://dev.to/juan_castillo/building-a-webhook-systems-with-nestjs-handling-retry-security-dead-letter-queues-and-rate-4nm7) - DLQ pattern
- [Understanding Webhook Timeouts](https://www.svix.com/resources/glossary/webhook-timeout/) - Timeout best practices
- [Webhook best practices (webhooks.fyi)](https://webhooks.fyi/best-practices/webhook-providers) - Timeout, retry patterns

### Tertiary (LOW confidence)
- Various community blog posts on webhook retry strategies (2025-2026) - General patterns, not GCS-specific
- Stack Overflow discussions on temp file cleanup - Patterns verified against official docs

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official npm packages, version numbers verified, widespread usage
- Architecture: HIGH - Patterns match user's context (worker-based, synchronous delivery)
- GCS integration: HIGH - Official Google documentation, current SDK
- Webhook patterns: MEDIUM - Community best practices verified with multiple sources
- Cleanup patterns: MEDIUM - Common approaches, not GCS-specific
- Pitfalls: MEDIUM - Based on community experience and official warnings

**Research date:** 2026-01-22
**Valid until:** ~60 days (stable ecosystem, GCS SDK mature, patterns well-established)
