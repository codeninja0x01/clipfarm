# Phase 3: Job Queue & Workers - Research

**Researched:** 2026-01-22
**Domain:** Asynchronous video rendering with BullMQ and Remotion
**Confidence:** HIGH

## Summary

BullMQ 5.66+ with Remotion 4.0.406 forms the standard stack for asynchronous video rendering in Node.js. The system already has queue infrastructure in place (render-queue.ts), with exponential backoff retry (3 attempts: 1s, 2s, 4s) and job cleanup policies configured. This phase focuses on implementing worker processes that execute Remotion renders, handle failures intelligently, and maintain job state through the rendering lifecycle.

The worker architecture must separate from the API server process (BullMQ requirement for stability), reuse browser instances across renders (significant performance gain), and distinguish permanent failures (invalid data) from transient failures (network/resource issues) using UnrecoverableError. Idempotency is achieved through UUID-based jobId enforcement, preventing duplicate job execution.

**Primary recommendation:** Implement workers as separate processes with browser pooling, configure concurrency based on I/O characteristics of Remotion rendering, use UnrecoverableError for validation failures but retry infrastructure issues, and leverage BullMQ's graceful shutdown to prevent job loss during deployments.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| BullMQ | 5.66+ | Job queue and worker management | De facto Node.js queue library, Redis-backed, production-proven with 17k+ GitHub stars |
| IORedis | 5.9+ | Redis connection management | BullMQ's recommended Redis client, handles reconnection and clustering |
| @remotion/renderer | 4.0.406 | Programmatic video rendering | Only way to render Remotion compositions outside CLI/Studio |
| @remotion/bundler | 4.0.406 | Webpack bundling for compositions | Required to prepare compositions for rendering |
| Puppeteer | (via @remotion) | Headless browser control | Remotion's underlying browser engine for frame rendering |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @remotion/zod-types | 4.0.406 | Type-safe composition metadata | Already in use for validation integration |
| uuid | 13.0+ | Job ID generation | Already in use for distributed job submission |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| BullMQ | Bull (predecessor) | Bull is in maintenance mode, lacks modern features (flows, deduplication modes, better TypeScript) |
| BullMQ | Agenda | MongoDB-backed, heavier, lacks BullMQ's rich retry/backoff strategies |
| BullMQ | node-resque | Redis-backed but less active maintenance, smaller ecosystem |

**Installation:**
All packages already installed in package.json. No additional dependencies needed.

## Architecture Patterns

### Recommended Project Structure
```
src/
├── api/
│   ├── queue/
│   │   ├── render-queue.ts       # Queue instance (existing)
│   │   └── types.ts               # Job data types (existing)
│   └── routes/                    # API endpoints
└── workers/
    ├── render-worker.ts           # Worker process entry point
    ├── browser-pool.ts            # Browser instance management
    ├── render-executor.ts         # Remotion rendering logic
    └── error-classifier.ts        # Permanent vs transient error detection
```

### Pattern 1: Separate Worker Process
**What:** Workers run in separate Node.js processes from the API server
**When to use:** Always (BullMQ requirement for production stability)
**Example:**
```typescript
// workers/render-worker.ts
// Source: https://docs.bullmq.io/guide/workers
import { Worker, UnrecoverableError } from 'bullmq';
import type { RenderJobData, RenderJobResult } from '../api/queue/types';

const worker = new Worker<RenderJobData, RenderJobResult>(
  'render',
  async (job) => {
    const { instruction } = job.data;

    // Update progress
    await job.updateProgress(10);

    // Execute render
    const result = await executeRender(instruction, job);

    return result;
  },
  {
    connection: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      maxRetriesPerRequest: null, // Required for workers
    },
    concurrency: 2, // Start conservative, tune based on I/O wait
  }
);

// Graceful shutdown
process.on('SIGTERM', async () => {
  await worker.close();
});
```

### Pattern 2: Browser Instance Pooling
**What:** Reuse Puppeteer browser instances across multiple renders
**When to use:** Always (major performance optimization)
**Example:**
```typescript
// workers/browser-pool.ts
// Source: https://www.remotion.dev/docs/renderer/open-browser
import { openBrowser } from '@remotion/renderer';
import type { Browser } from 'puppeteer';

class BrowserPool {
  private browser: Browser | null = null;

  async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await openBrowser('chrome', {
        chromiumOptions: {
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        },
      });
    }
    return this.browser;
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close({ silent: true });
      this.browser = null;
    }
  }
}

export const browserPool = new BrowserPool();

// Clean up on shutdown
process.on('exit', () => {
  browserPool.close();
});
```

### Pattern 3: Error Classification
**What:** Distinguish permanent failures from transient ones
**When to use:** In worker processor before retry logic
**Example:**
```typescript
// workers/error-classifier.ts
// Source: https://docs.bullmq.io/patterns/stop-retrying-jobs
import { UnrecoverableError } from 'bullmq';

export function classifyAndThrow(error: Error): never {
  // Permanent failures - don't retry
  if (
    error.message.includes('Invalid template') ||
    error.message.includes('Schema validation failed') ||
    error.message.includes('Composition not found') ||
    error.message.includes('DURATION_ERROR')
  ) {
    throw new UnrecoverableError(error.message);
  }

  // Infrastructure failures - retry
  if (
    error.message.includes('ECONNREFUSED') ||
    error.message.includes('timeout') ||
    error.message.includes('network') ||
    error.message.includes('Could not extract frame')
  ) {
    throw error; // Regular error triggers retry
  }

  // Default: retry
  throw error;
}
```

### Pattern 4: Render Execution with Progress
**What:** Execute Remotion render with progress tracking
**When to use:** Core worker logic
**Example:**
```typescript
// workers/render-executor.ts
// Source: https://www.remotion.dev/docs/renderer/render-media
import { bundle } from '@remotion/bundler';
import { selectComposition, renderMedia } from '@remotion/renderer';
import type { Job } from 'bullmq';
import { browserPool } from './browser-pool';

export async function executeRender(
  instruction: EditingInstruction,
  job: Job
): Promise<RenderJobResult> {
  const startTime = Date.now();

  // 1. Bundle (10-20% progress)
  await job.updateProgress(10);
  const bundleLocation = await bundle({
    entryPoint: './src/index.ts',
    webpackOverride: (config) => config,
  });

  // 2. Select composition (20-30% progress)
  await job.updateProgress(20);
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: `${instruction.templateId}-v${instruction.version}`,
    inputProps: instruction,
  });

  // 3. Render (30-90% progress)
  const browser = await browserPool.getBrowser();
  const outputLocation = `/tmp/render-${job.id}.mp4`;

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    outputLocation,
    inputProps: instruction,
    puppeteerInstance: browser,
    onProgress: ({ renderedFrames, encodedFrames }) => {
      const progress = 30 + Math.floor(
        ((renderedFrames + encodedFrames) / (composition.durationInFrames * 2)) * 60
      );
      job.updateProgress(Math.min(progress, 90));
    },
    timeoutInMilliseconds: 5 * 60 * 1000, // 5 min for long videos
  });

  // 4. Upload to storage (90-100% progress) - Phase 4
  await job.updateProgress(90);
  const outputUrl = await uploadToStorage(outputLocation);
  await job.updateProgress(100);

  return {
    outputUrl,
    renderDurationMs: Date.now() - startTime,
    completedAt: new Date().toISOString(),
  };
}
```

### Pattern 5: Idempotency via Job IDs
**What:** Use UUID job IDs to prevent duplicate job execution
**When to use:** Already implemented in render-queue.ts
**Example:**
```typescript
// Source: https://docs.bullmq.io/patterns/idempotent-jobs
// Already in use via enqueueRenderJob(jobId, data)
// BullMQ automatically deduplicates based on jobId

// If job with same ID exists, BullMQ:
// - Ignores the new job
// - Triggers 'duplicated' event
// - Returns existing job
```

### Anti-Patterns to Avoid
- **Don't run workers in API process:** Causes memory issues, instability during restarts
- **Don't open browser per render:** 5-10x slower than browser reuse
- **Don't retry validation errors:** Use UnrecoverableError for schema/template failures
- **Don't block event loop in processor:** Prevents lock renewal, causes stalled jobs
- **Don't skip graceful shutdown:** Causes job loss during deployments
- **Don't use high concurrency for CPU-bound:** Remotion is CPU-heavy, 2-4 concurrent renders optimal

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Retry logic | Custom retry loop with setTimeout | BullMQ backoff strategies | Handles exponential backoff, jitter, max attempts, persistence across restarts |
| Job deduplication | Manual duplicate detection | BullMQ jobId + deduplication modes | Atomic, Redis-backed, supports simple/throttle/debounce modes |
| Graceful shutdown | Process.on('SIGTERM', process.exit) | worker.close() | Waits for active jobs, prevents stalled job creation |
| Lock renewal | Manual heartbeat system | BullMQ stalledInterval | Automatic, handles CPU contention, recovery on failure |
| Browser pooling | Custom browser lifecycle | openBrowser + instance caching | Handles cleanup, error recovery, resource limits |
| Progress tracking | Custom state updates | job.updateProgress() | Atomic updates, queryable, supports events |
| Job state machine | Custom status tracking | BullMQ job.getState() | Handles all transitions, atomic, Redis-backed |
| Error classification | Try/catch with status codes | UnrecoverableError class | Bypasses retries, clear semantic meaning |

**Key insight:** BullMQ's state machine, retry logic, and event system handle edge cases that custom solutions miss (power loss, network splits, partial failures, race conditions). Remotion's browser management handles memory leaks, zombie processes, and cleanup that manual Puppeteer usage often gets wrong.

## Common Pitfalls

### Pitfall 1: Missing maxRetriesPerRequest: null in Worker Connections
**What goes wrong:** Workers throw "MaxRetriesPerRequestError" and jobs stall
**Why it happens:** IORedis default behavior conflicts with BullMQ's long-running operations
**How to avoid:** Set `maxRetriesPerRequest: null` in worker connection options (not queue options)
**Warning signs:** Workers disconnect frequently, "connection closed" errors
**Source:** https://docs.bullmq.io/guide/going-to-production

### Pitfall 2: Not Closing Browser Instances on Shutdown
**What goes wrong:** Orphaned Chrome processes accumulate, memory leaks, eventual OOM
**Why it happens:** Puppeteer attaches process handlers that require explicit close()
**How to avoid:** Call `browser.close({ silent: true })` in process.on('exit') handler
**Warning signs:** Multiple Chrome processes per worker, memory usage growing over time
**Source:** https://medium.com/@matveev.dina/the-hidden-cost-of-headless-browsers-a-puppeteer-memory-leak-journey-027e41291367

### Pitfall 3: High Concurrency on CPU-Intensive Renders
**What goes wrong:** Renders slow down instead of speeding up, workers become unresponsive
**Why it happens:** Remotion rendering is CPU-bound, too many concurrent renders saturate CPU
**How to avoid:** Start with concurrency: 2, monitor CPU usage, only increase if CPU has headroom
**Warning signs:** CPU at 100%, slower render times with higher concurrency
**Source:** https://docs.bullmq.io/guide/workers/concurrency

### Pitfall 4: Blocking Event Loop in Processor
**What goes wrong:** Jobs marked as stalled even though worker is processing
**Why it happens:** Worker can't renew job locks if event loop is blocked (default 30s timeout)
**How to avoid:** Keep processor async, use await for long operations, don't use long-running sync code
**Warning signs:** "Missing lock for job" errors, stalledInterval timeouts
**Source:** https://docs.bullmq.io/guide/workers/stalled-jobs

### Pitfall 5: Not Configuring Job Cleanup
**What goes wrong:** Redis memory grows unbounded, eventually hits maxmemory, queue stops
**Why it happens:** BullMQ keeps all jobs forever by default
**How to avoid:** Set `removeOnComplete` and `removeOnFail` in defaultJobOptions (already configured in render-queue.ts)
**Warning signs:** Redis memory usage growing continuously, job count increasing
**Source:** https://docs.bullmq.io/guide/going-to-production

### Pitfall 6: Retrying Validation Errors
**What goes wrong:** Invalid jobs retry 3 times, waste resources, delay detection
**Why it happens:** Not distinguishing permanent failures from transient ones
**How to avoid:** Throw UnrecoverableError for schema/validation/template failures
**Warning signs:** Same validation error appearing in retry attempts
**Source:** https://docs.bullmq.io/patterns/stop-retrying-jobs

### Pitfall 7: Wrong Redis maxmemory Policy
**What goes wrong:** Queue breaks silently, jobs disappear, Lua script errors
**Why it happens:** Redis evicts queue metadata keys when memory is full
**How to avoid:** Set `maxmemory-policy noeviction` in redis.conf
**Warning signs:** "ERR Error running script" errors, jobs vanishing
**Source:** https://docs.bullmq.io/guide/going-to-production

### Pitfall 8: Remotion Timeout Misconfiguration
**What goes wrong:** Long videos fail with "delayRender timeout" errors
**Why it happens:** Default 30s timeout too short for multi-minute renders
**How to avoid:** Set `timeoutInMilliseconds` based on video duration (suggest 5min for 10min max videos)
**Warning signs:** Timeout errors on longer compositions, works for short videos
**Source:** https://www.remotion.dev/docs/timeout

### Pitfall 9: Not Implementing Graceful Shutdown
**What goes wrong:** Jobs marked as failed during deployments, duplicate work on restart
**Why it happens:** SIGTERM kills worker mid-render without cleanup
**How to avoid:** Listen for SIGTERM/SIGINT, call worker.close(), wait for completion
**Warning signs:** Jobs fail during deployments, increasing stalled job count
**Source:** https://docs.bullmq.io/guide/workers/graceful-shutdown

## Code Examples

Verified patterns from official sources:

### Worker with Error Classification and Progress
```typescript
// Source: BullMQ official docs + Remotion docs
import { Worker, UnrecoverableError } from 'bullmq';
import { executeRender } from './render-executor';
import { classifyAndThrow } from './error-classifier';

const worker = new Worker(
  'render',
  async (job) => {
    try {
      const result = await executeRender(job.data.instruction, job);
      return result;
    } catch (error) {
      // Classify error as permanent or transient
      classifyAndThrow(error as Error);
    }
  },
  {
    connection: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      maxRetriesPerRequest: null,
    },
    concurrency: 2,
  }
);

// Error listener (required)
worker.on('error', (err) => {
  console.error('Worker error:', err);
});

// Graceful shutdown
const shutdown = async () => {
  console.log('Shutting down worker...');
  await worker.close();
  await browserPool.close();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
```

### Remotion Render with Browser Reuse
```typescript
// Source: https://www.remotion.dev/docs/renderer/render-media
import { bundle } from '@remotion/bundler';
import { selectComposition, renderMedia } from '@remotion/renderer';
import { browserPool } from './browser-pool';

const bundleLocation = await bundle({
  entryPoint: './src/index.ts',
  webpackOverride: (config) => config,
});

const composition = await selectComposition({
  serveUrl: bundleLocation,
  id: `educational-v1-0-0`,
  inputProps: instruction,
});

const browser = await browserPool.getBrowser();

await renderMedia({
  composition,
  serveUrl: bundleLocation,
  codec: 'h264',
  outputLocation: '/tmp/output.mp4',
  inputProps: instruction,
  puppeteerInstance: browser, // Reuse browser instance
  concurrency: '50%', // Remotion internal concurrency (parallel browser tabs)
  timeoutInMilliseconds: 5 * 60 * 1000,
  onProgress: ({ renderedFrames, encodedFrames, encodedDoneIn }) => {
    console.log(`Rendered: ${renderedFrames}, Encoded: ${encodedFrames}`);
  },
});
```

### Deduplication Event Handling
```typescript
// Source: https://docs.bullmq.io/guide/jobs/deduplication
import { Queue } from 'bullmq';

const queue = new Queue('render', { connection });

// Listen for duplicate job attempts
queue.on('duplicated', ({ jobId, deduplicationId }) => {
  console.log(`Duplicate job detected: ${jobId} (dedup: ${deduplicationId})`);
  // Optional: notify caller that job already exists
});

// Add job with deduplication ID (alternative to jobId for deduplication)
await queue.add('render-video', data, {
  jobId: 'unique-job-id', // Primary deduplication mechanism
  deduplication: {
    id: 'content-hash-abc123', // Alternative: content-based deduplication
  },
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Bull library | BullMQ | 2020 | Better TypeScript support, flows, deduplication modes, active maintenance |
| renderFrames() + stitchFramesToVideo() | renderMedia() | Remotion 3.0 (2022) | Single API call, faster, simpler code |
| Manual browser lifecycle | openBrowser() + reuse | Remotion 2.0+ | 5-10x faster batch rendering, easier memory management |
| Global job IDs | Queue-scoped job IDs | BullMQ 2.0+ | Multiple queues can use same ID, less collision risk |
| QueueScheduler (separate class) | Built-in stall detection | BullMQ 2.0+ | One less dependency, simpler setup |
| Fixed retry delays | Exponential backoff with jitter | BullMQ 3.0+ | Better handling of thundering herd, rate limits |

**Deprecated/outdated:**
- **Bull library:** Maintenance mode, use BullMQ instead
- **renderFrames() + stitchFramesToVideo():** Use renderMedia() for simpler code and better performance
- **QueueScheduler class:** No longer needed in BullMQ 2.0+, functionality built into Worker
- **Default maxRetriesPerRequest:** Breaks workers, must set to null

## Open Questions

Things that couldn't be fully resolved:

1. **Optimal Remotion concurrency for video rendering**
   - What we know: BullMQ docs suggest 100-300 for I/O-bound, but Remotion is CPU/memory-bound
   - What's unclear: Best starting concurrency for typical cloud instances (2-4 CPUs)
   - Recommendation: Start with concurrency: 2, monitor CPU/memory, tune up if resources available

2. **Browser pool size (single vs multiple browsers)**
   - What we know: Reusing browser is faster than creating new ones
   - What's unclear: Whether multiple browser instances (pool) is better than single reused instance
   - Recommendation: Start with single browser instance, add pooling if concurrency > 1 and renders queue up

3. **Content-based deduplication vs UUID-only**
   - What we know: BullMQ supports deduplication by jobId (already using UUID) or deduplication.id
   - What's unclear: Whether to hash instruction content for deduplication or rely on client-provided UUID
   - Recommendation: Trust client UUID for now (simpler), add content hashing if duplicate requests become issue

4. **Job retention windows**
   - What we know: render-queue.ts keeps completed jobs 24h, failed 7 days
   - What's unclear: Optimal windows for this workload (video renders are expensive, may want longer retention)
   - Recommendation: Current settings reasonable, monitor whether users query old job status

## Sources

### Primary (HIGH confidence)
- [BullMQ Workers Guide](https://docs.bullmq.io/guide/workers) - Worker patterns, concurrency
- [BullMQ Retrying Failing Jobs](https://docs.bullmq.io/guide/retrying-failing-jobs) - Backoff strategies, UnrecoverableError
- [BullMQ Deduplication](https://docs.bullmq.io/guide/jobs/deduplication) - Simple/throttle/debounce modes
- [BullMQ Going to Production](https://docs.bullmq.io/guide/going-to-production) - Redis config, graceful shutdown
- [BullMQ Graceful Shutdown](https://docs.bullmq.io/guide/workers/graceful-shutdown) - worker.close() patterns
- [BullMQ Stalled Jobs](https://docs.bullmq.io/guide/workers/stalled-jobs) - Lock renewal, event loop
- [BullMQ Stop Retrying Jobs](https://docs.bullmq.io/patterns/stop-retrying-jobs) - UnrecoverableError usage
- [BullMQ Job IDs](https://docs.bullmq.io/guide/jobs/job-ids) - Custom IDs, duplicate prevention
- [BullMQ Troubleshooting](https://docs.bullmq.io/guide/troubleshooting) - Common issues, fixes
- [Remotion renderMedia()](https://www.remotion.dev/docs/renderer/render-media) - API, options, browser reuse
- [Remotion openBrowser()](https://www.remotion.dev/docs/renderer/open-browser) - Browser lifecycle management
- [Remotion Timeout Configuration](https://www.remotion.dev/docs/timeout) - delayRender/continueRender, timeout values
- [Remotion Debug Failed Render](https://www.remotion.dev/docs/troubleshooting/debug-failed-render) - Debugging techniques

### Secondary (MEDIUM confidence)
- [BullMQ Concurrency Guide](https://docs.bullmq.io/guide/workers/concurrency) - 100-300 for I/O-bound (verified with official docs)
- [How to effectively use retry policies with BullMQ](https://dev.to/woovi/how-to-effectively-use-retry-policies-with-bulljsbullmq-45h9) - Community patterns
- [The Hidden Cost of Headless Browsers](https://medium.com/@matveev.dina/the-hidden-cost-of-headless-browsers-a-puppeteer-memory-leak-journey-027e41291367) - Memory leak prevention
- [Designing a Retry Strategy for Transient Errors](https://medium.com/@bogomolalexander/designing-a-retry-strategy-for-transient-errors-a5cd8b4d0602) - Error classification patterns
- [Best practices for retry pattern](https://harish-bhattbhatt.medium.com/best-practices-for-retry-pattern-f29d47cd5117) - Exponential backoff, idempotency

### Tertiary (LOW confidence)
- [BullMQ at Scale](https://medium.com/@kaushalsinh73/bullmq-at-scale-queueing-millions-of-jobs-without-breaking-ba4c24ddf104) - Scaling patterns (not verified with production data)
- WebSearch results on video rendering memory management - General guidance, not Remotion-specific

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - BullMQ and Remotion official documentation, current versions verified
- Architecture patterns: HIGH - All patterns sourced from official docs with code examples
- Don't hand-roll: HIGH - Based on official feature documentation and production guides
- Common pitfalls: HIGH - Verified with official troubleshooting docs and production guides
- Error classification: MEDIUM - General distributed systems patterns applied to video rendering
- Concurrency tuning: MEDIUM - BullMQ guidance for I/O-bound may not fully apply to CPU-bound rendering

**Research date:** 2026-01-22
**Valid until:** 2026-02-22 (30 days - stable domain, infrequent breaking changes)
