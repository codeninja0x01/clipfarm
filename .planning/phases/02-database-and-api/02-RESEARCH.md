# Phase 2: Database & API - Research

**Researched:** 2026-01-21
**Domain:** Async job queue systems, HTTP APIs for long-running operations
**Confidence:** HIGH

## Summary

Phase 2 requires an HTTP API that accepts render requests, validates them, and returns immediately with a job ID while processing happens asynchronously. This is a well-established pattern in system design called **Asynchronous Request-Reply**.

The standard stack for Node.js async job processing in 2026 is **BullMQ + Redis** for job queuing, with **Fastify** for the HTTP layer. BullMQ is the successor to Bull, offering significantly better performance and modern TypeScript support. Redis serves as both the job queue backend and state store.

The architecture follows the Producer-Consumer pattern: the API acts as a producer (enqueuing jobs), while separate worker processes consume jobs from the queue. The API returns HTTP 202 Accepted with a Location header pointing to a status endpoint, which clients poll to check progress.

**Primary recommendation:** Use BullMQ (not Bull or alternatives) with Redis for job queue, Fastify (not Express) for API, and leverage existing Zod schemas from Phase 1 for validation. Workers must run in separate processes from the API server to prevent blocking.

## Standard Stack

The established libraries/tools for async job processing with video rendering:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| BullMQ | Latest (4+) | Job queue system | Fastest Node.js Redis queue, ~3x faster than Bull with TypeScript-first design. Official successor to Bull. |
| Redis | 7.x+ | Job persistence & coordination | Only queue backend BullMQ supports. In-memory speed with AOF persistence for durability. |
| Fastify | 5.x+ | HTTP API framework | 2-3x faster than Express (70k vs 30k req/s), built-in schema validation, TypeScript support. |
| ioredis | Latest | Redis client | Recommended by BullMQ docs for connection management with `maxRetriesPerRequest: null` setting. |
| Zod | 3.x+ | Request validation | Already in use from Phase 1. TypeScript-first with excellent error messages. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| fastify-type-provider-zod | Latest | Zod+Fastify integration | Use for route-level validation with Zod schemas. Cleaner than manual middleware. |
| uuid | Latest | Job ID generation | Use v4 for simple distributed IDs, v7 for time-ordered IDs if chronological sorting matters. |
| Bull Board | Latest | Queue monitoring UI | Optional but highly recommended for production monitoring and debugging. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| BullMQ | pg-boss (PostgreSQL) | Simpler if already using Postgres, but 10x slower and no priority/delay features |
| Fastify | Express 5 | Larger ecosystem and simpler, but 2-3x slower and no built-in validation |
| Redis | PostgreSQL (for queue) | Better transaction guarantees, but inappropriate for high-throughput queues |

**Installation:**
```bash
npm install bullmq ioredis fastify fastify-type-provider-zod uuid
npm install --save-dev @types/uuid bull-board  # optional monitoring
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── api/              # HTTP layer (Fastify)
│   ├── server.ts     # Fastify setup, routes
│   ├── routes/       # Route handlers
│   └── middleware/   # Validation, error handling
├── queue/            # Job queue layer (BullMQ)
│   ├── producer.ts   # Queue setup, job enqueuing
│   ├── worker.ts     # Worker setup (separate process)
│   └── jobs/         # Job processors
├── db/               # Database layer
│   └── redis.ts      # Redis connection config
└── shared/           # From Phase 1
    ├── schemas.ts    # Zod schemas
    └── registry.ts   # Template registry
```

### Pattern 1: Asynchronous Request-Reply
**What:** Client makes request → Server returns 202 Accepted + job ID → Client polls status endpoint
**When to use:** All long-running operations (video rendering takes minutes, not milliseconds)

**Flow:**
1. `POST /api/v1/render` → Validate → Enqueue → Return 202 with `{ jobId: "uuid", statusUrl: "/api/v1/jobs/{id}" }`
2. `GET /api/v1/jobs/{id}` → Query job state from BullMQ → Return status + progress
3. Client polls until `status: "completed"` or `status: "failed"`

**Example:**
```typescript
// Source: https://docs.bullmq.io/readme-1 + Fastify docs
import { FastifyInstance } from 'fastify';
import { Queue } from 'bullmq';
import { v4 as uuidv4 } from 'uuid';
import { validateEditingInstruction } from '../shared/schemas';

const renderQueue = new Queue('render', { connection: redisConnection });

app.post('/api/v1/render', async (request, reply) => {
  // Validate request body using Phase 1 schemas
  const validation = validateEditingInstruction(request.body);

  if (!validation.success) {
    return reply.code(400).send({ error: validation.error });
  }

  // Generate job ID and enqueue
  const jobId = uuidv4();
  await renderQueue.add('render-video', validation.data, { jobId });

  return reply.code(202).send({
    jobId,
    statusUrl: `/api/v1/jobs/${jobId}`,
    message: 'Render job enqueued'
  });
});

app.get('/api/v1/jobs/:id', async (request, reply) => {
  const { id } = request.params;
  const job = await renderQueue.getJob(id);

  if (!job) {
    return reply.code(404).send({ error: 'Job not found' });
  }

  const state = await job.getState();

  return reply.send({
    jobId: id,
    status: state,  // 'waiting' | 'active' | 'completed' | 'failed'
    progress: job.progress,
    result: state === 'completed' ? await job.returnvalue : null,
    error: state === 'failed' ? job.failedReason : null
  });
});
```

### Pattern 2: Producer-Consumer with Separate Worker Process
**What:** API server enqueues jobs, separate worker process consumes them
**When to use:** Always for CPU-intensive operations like video rendering

**Why separate processes:**
- Rendering blocks the event loop for minutes
- API must remain responsive
- Workers can scale independently
- Crash isolation (worker crash doesn't kill API)

**Example:**
```typescript
// worker.ts - Run in separate process: `node dist/worker.js`
// Source: https://docs.bullmq.io/readme-1
import { Worker } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis({ maxRetriesPerRequest: null });

const worker = new Worker(
  'render',
  async (job) => {
    console.log(`Processing job ${job.id}`, job.data);

    // Call Remotion rendering from Phase 1
    // const result = await renderVideo(job.data);

    // Update progress
    await job.updateProgress(50);

    return { outputUrl: 'https://...' };
  },
  { connection, concurrency: 2 }  // Process 2 jobs at once
);

worker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  console.log(`Job ${job.id} failed: ${err.message}`);
});
```

### Pattern 3: Graceful Shutdown
**What:** Handle SIGTERM/SIGINT to complete in-flight jobs before shutdown
**When to use:** Production deployments (k8s, Docker, systemd)

**Example:**
```typescript
// Source: https://docs.bullmq.io/guide/going-to-production
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing worker...');
  await worker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, closing worker...');
  await worker.close();
  process.exit(0);
});
```

### Anti-Patterns to Avoid
- **Running workers in API process:** Blocks event loop, kills responsiveness
- **Synchronous wait for job completion:** Defeats purpose of async processing, causes timeouts
- **Not handling worker crashes:** Jobs will be marked stalled after 30s, but monitoring is critical
- **Storing sensitive data in jobs:** Redis is not encrypted at rest, jobs are plaintext

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Job retry logic | Custom retry counter + delay | BullMQ `attempts` + `backoff` | Exponential backoff with jitter, handles stalled jobs, configurable per-job |
| Connection resilience | Manual Redis reconnect | ioredis with `maxRetriesPerRequest: null` | Automatic exponential backoff, handles network partitions, required for BullMQ |
| Job deduplication | Check if job exists before add | BullMQ `jobId` option | Atomic check-and-add, prevents race conditions |
| Request validation | Manual if/else checks | Zod + fastify-type-provider-zod | Type-safe, clear errors, already integrated from Phase 1 |
| Job state tracking | Custom status table | BullMQ job states | 7 built-in states (wait, active, completed, failed, delayed, prioritized, waiting-children) |
| Progress updates | Custom progress field | BullMQ `job.updateProgress()` | Atomic updates, queryable, emits events |
| Worker concurrency | Manual worker pool | BullMQ `concurrency` option | Automatic job distribution, handles worker crashes |
| Queue monitoring | Custom admin UI | Bull Board | Pre-built UI for all BullMQ features, production-ready |

**Key insight:** Job queue systems are deceptively complex - race conditions, network failures, process crashes, and stalled jobs require sophisticated handling. BullMQ has solved these problems with 7+ years of production use. Don't rebuild it.

## Common Pitfalls

### Pitfall 1: Redis eviction destroys queue state
**What goes wrong:** Redis evicts keys when memory is full, deleting active jobs
**Why it happens:** Default Redis `maxmemory-policy` is often `allkeys-lru` (cache mode)
**How to avoid:** Set `maxmemory-policy noeviction` in redis.conf
**Warning signs:** Jobs mysteriously disappear, "job not found" errors
**Source:** https://docs.bullmq.io/guide/going-to-production

### Pitfall 2: Worker doesn't set maxRetriesPerRequest to null
**What goes wrong:** Worker crashes with "ReplyError: Maximum number of retries exceeded"
**Why it happens:** Default ioredis retries fail for long-running commands
**How to avoid:**
```typescript
const connection = new IORedis({ maxRetriesPerRequest: null });
const worker = new Worker('queue', processor, { connection });
```
**Warning signs:** Workers crash during job processing, connection errors
**Source:** https://docs.bullmq.io/guide/connections

### Pitfall 3: Not handling graceful shutdown
**What goes wrong:** Process killed mid-render, job marked stalled, re-processed from start
**Why it happens:** No SIGTERM handler, immediate process.exit()
**How to avoid:** Listen for signals, call `worker.close()`, wait for promise
**Warning signs:** Duplicate renders, wasted compute, jobs restarting unexpectedly
**Source:** https://docs.bullmq.io/guide/going-to-production

### Pitfall 4: Using parse() instead of safeParse() for API validation
**What goes wrong:** Uncaught exceptions crash the server on invalid input
**Why it happens:** Zod `.parse()` throws, not all exceptions are caught by Fastify
**How to avoid:** Use `.safeParse()` or Phase 1's `validateEditingInstruction()` wrapper
**Warning signs:** 500 errors on malformed requests, server crashes
**Source:** https://betterstack.com/community/guides/scaling-nodejs/zod-explained/

### Pitfall 5: Infinite polling without backoff
**What goes wrong:** Client hammers status endpoint 10x/sec, Redis overload
**Why it happens:** No polling delay or exponential backoff
**How to avoid:** Return `Retry-After: 5` header, document recommended polling (3-5 seconds)
**Warning signs:** High Redis CPU, rate limiting triggered, degraded performance
**Source:** https://learn.microsoft.com/en-us/azure/architecture/patterns/async-request-reply

### Pitfall 6: Not enabling Redis persistence
**What goes wrong:** Redis restart loses all jobs
**Why it happens:** Redis defaults to no persistence in some configs
**How to avoid:** Enable AOF (Append-Only File) with `appendonly yes`
**Warning signs:** Jobs disappear on restart, "data loss" reports
**Source:** https://docs.bullmq.io/guide/going-to-production

### Pitfall 7: Storing job data in external database instead of Redis
**What goes wrong:** Race conditions between DB and queue state, consistency issues
**Why it happens:** Assumption that "real database" is more reliable
**How to avoid:** Let BullMQ own job data, use Redis as single source of truth
**Warning signs:** Status mismatches, "job completed but DB says pending"
**Source:** BullMQ architecture documentation

## Code Examples

Verified patterns from official sources:

### Retry Configuration with Exponential Backoff
```typescript
// Source: https://docs.bullmq.io/guide/retrying-failing-jobs
await queue.add(
  'render-video',
  editingInstruction,
  {
    jobId: uuidv4(),
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,  // 1s, 2s, 4s
      jitter: 0.5   // Randomize ±50% to prevent thundering herd
    }
  }
);
```

### Complete Validation Middleware for Fastify
```typescript
// Source: https://github.com/turkerdev/fastify-type-provider-zod
import { FastifyPluginAsync } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { editingInstructionSchema } from '../shared/schemas';

const routes: FastifyPluginAsync = async (app) => {
  app.withTypeProvider<ZodTypeProvider>().post(
    '/api/v1/render',
    {
      schema: {
        body: editingInstructionSchema,
        response: {
          202: z.object({
            jobId: z.string().uuid(),
            statusUrl: z.string(),
            message: z.string()
          }),
          400: z.object({ error: z.string() })
        }
      }
    },
    async (request, reply) => {
      // request.body is typed and validated
      const jobId = uuidv4();
      await renderQueue.add('render-video', request.body, { jobId });

      return reply.code(202).send({
        jobId,
        statusUrl: `/api/v1/jobs/${jobId}`,
        message: 'Render job enqueued'
      });
    }
  );
};
```

### Redis Connection with Resilience
```typescript
// Source: https://docs.bullmq.io/guide/connections
import IORedis from 'ioredis';

export const redisConnection = new IORedis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  maxRetriesPerRequest: null,  // REQUIRED for workers
  enableReadyCheck: false,      // Don't block on ready
  retryStrategy: (times) => {
    const delay = Math.min(times * 1000, 20000);  // Max 20s
    return delay;
  }
});

redisConnection.on('error', (err) => {
  console.error('Redis connection error:', err);
});
```

### Job Status Query with Full State
```typescript
// Source: https://docs.bullmq.io/guide/jobs/getters
app.get('/api/v1/jobs/:id', async (request, reply) => {
  const job = await renderQueue.getJob(request.params.id);

  if (!job) {
    return reply.code(404).send({ error: 'Job not found' });
  }

  const state = await job.getState();
  const isCompleted = await job.isCompleted();
  const isFailed = await job.isFailed();

  return reply.send({
    jobId: job.id,
    status: state,  // 'waiting' | 'active' | 'completed' | 'failed' | 'delayed'
    progress: job.progress || 0,
    createdAt: job.timestamp,
    processedAt: job.processedOn,
    finishedAt: job.finishedOn,
    data: job.data,  // Original editing instruction
    result: isCompleted ? job.returnvalue : null,
    error: isFailed ? job.failedReason : null,
    attemptsMade: job.attemptsMade,
    attemptsLeft: job.opts.attempts - job.attemptsMade
  });
});
```

### Worker with Progress Updates
```typescript
// Source: https://docs.bullmq.io/guide/workers
const worker = new Worker(
  'render',
  async (job) => {
    // Phase 1: Bundle
    await job.updateProgress(10);
    const bundled = await bundle(/* ... */);

    // Phase 2: Select composition
    await job.updateProgress(30);
    const composition = await selectComposition(/* ... */);

    // Phase 3: Render (this takes minutes)
    await job.updateProgress(50);
    const outputPath = await renderMedia({
      composition,
      onProgress: ({ progress }) => {
        // progress is 0-1, map to 50-100
        job.updateProgress(50 + progress * 50);
      }
    });

    await job.updateProgress(100);
    return { outputUrl: uploadToS3(outputPath) };
  },
  { connection, concurrency: 2 }
);
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Bull | BullMQ | 2020 | 3x performance, TypeScript-first, better error handling |
| Express | Fastify | Ongoing shift | 2-3x throughput, built-in validation, async-first |
| Manual job IDs (counter) | UUID v4/v7 | 2023+ | Distributed safety, no coordination needed |
| Polling only | Polling + webhooks | 2024+ | Lower latency option for service-to-service |
| JSON.stringify for responses | Fastify schema serialization | Fastify default | 2-3x faster serialization |
| Redis as cache | Redis as queue backend | Established | Must use `noeviction` policy, not LRU |

**Deprecated/outdated:**
- **Bull (original library):** Still maintained but BullMQ is official successor. Migration guide exists.
- **Kue:** Abandoned, security vulnerabilities. Do not use.
- **Agenda (MongoDB):** Not designed for high-throughput queues, 10x slower than Redis solutions.
- **express-validator:** Redundant with Zod + fastify-type-provider-zod integration.

## Open Questions

Things that couldn't be fully resolved:

1. **Job retention policy**
   - What we know: BullMQ supports auto-removal of completed/failed jobs
   - What's unclear: How long to retain for debugging vs storage cost
   - Recommendation: Start with 24hr retention, make configurable, monitor Redis memory

2. **PostgreSQL for job metadata vs Redis-only**
   - What we know: BullMQ stores everything in Redis, some systems use Postgres for audit log
   - What's unclear: Whether redundant persistence adds value or just complexity
   - Recommendation: Start Redis-only (KISS), add Postgres audit log if compliance requires

3. **Webhook vs polling for status updates**
   - What we know: Webhooks reduce latency, polling is simpler for clients
   - What's unclear: User preference, whether clients can receive webhooks
   - Recommendation: Start with polling (simpler), add webhook option in Phase 3 if requested

4. **Rate limiting strategy**
   - What we know: Unlimited enqueue can overwhelm workers
   - What's unclear: Appropriate limits per user/global
   - Recommendation: Start without limits, add fastify-rate-limit if abuse occurs

## Sources

### Primary (HIGH confidence)
- **BullMQ official docs** (https://docs.bullmq.io) - Quick Start, Going to Production, Architecture, Retry Logic, Connections, Job IDs, Workers, Events
- **Fastify official docs** (https://fastify.dev) - Core features, performance, setup
- **Zod official docs** (https://zod.dev) - Basic usage, parse vs safeParse
- **Microsoft Azure Architecture Center** (https://learn.microsoft.com/en-us/azure/architecture/patterns/async-request-reply) - Asynchronous Request-Reply pattern

### Secondary (MEDIUM confidence)
- [BullMQ - Background Jobs processing](https://bullmq.io/)
- [How to Build a Job Queue in Node.js with BullMQ and Redis (January 2026)](https://oneuptime.com/blog/post/2026-01-06-nodejs-job-queue-bullmq-redis/view)
- [Job Scheduling in Node.js with BullMQ | Better Stack Community](https://betterstack.com/community/guides/scaling-nodejs/bullmq-scheduled-tasks/)
- [Express.js vs Fastify: An In-Depth Framework Comparison | Better Stack](https://betterstack.com/community/guides/scaling-nodejs/fastify-express/)
- [Express or Fastify in 2025: What's the Right Node.js Framework for You? | Medium](https://medium.com/codetodeploy/express-or-fastify-in-2025-whats-the-right-node-js-framework-for-you-6ea247141a86)
- [Validating Request Data in Express.js using Zod and TypeScript | DEV Community](https://dev.to/osalumense/validating-request-data-in-expressjs-using-zod-a-comprehensive-guide-3a0j)
- [Zod + Express.js: Better API Validation](https://tillitsdone.com/blogs/zod---express-js-integration-guide/)
- [A Complete Guide to Zod | Better Stack Community](https://betterstack.com/community/guides/scaling-nodejs/zod-explained/)
- [fastify-type-provider-zod on GitHub](https://github.com/turkerdev/fastify-type-provider-zod)
- [fastify-zod on GitHub](https://github.com/elierotenberg/fastify-zod)

### Tertiary (LOW confidence - marked for validation)
- [Task Queue Design with Postgres | Medium](https://medium.com/@huimin.hacker/task-queue-design-with-postgres-b57146d741dc) - Alternative approach, not verified against requirements
- [I Replaced Redis with PostgreSQL (And It's Faster) | DEV Community](https://dev.to/polliog/i-replaced-redis-with-postgresql-and-its-faster-4942) - Interesting but niche use case

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** - BullMQ, Fastify, Redis are industry standard with official documentation and recent (2026) benchmarks
- Architecture: **HIGH** - Async Request-Reply is well-documented pattern, BullMQ architecture is battle-tested
- Pitfalls: **HIGH** - All from official BullMQ production guide and verified issue reports

**Research date:** 2026-01-21
**Valid until:** 2026-03-21 (60 days - stack is stable, but monitor for Fastify 6.x and BullMQ updates)
