---
phase: 02-database-and-api
plan: 01
subsystem: infra
tags: [redis, bullmq, ioredis, fastify, job-queue, async-processing]

# Dependency graph
requires:
  - phase: 01-template-system
    provides: EditingInstruction type for job data
provides:
  - Redis connection module with BullMQ-compatible settings
  - BullMQ render queue with retry/backoff configuration
  - TypeScript types for render jobs (RenderJobData, RenderJobResult, JobStatus)
  - Queue helper functions (enqueueRenderJob, getRenderJob, getJobStatus)
affects: [02-02-api-endpoints, 02-03-worker-process]

# Tech tracking
tech-stack:
  added: [bullmq@5.66.6, ioredis@5.9.2, fastify@4.29.1, fastify-type-provider-zod@1.0.0, uuid@13.0.0]
  patterns: [async-job-queue, exponential-backoff-retry, connection-options-over-instance]

key-files:
  created:
    - src/api/db/redis.ts
    - src/api/queue/render-queue.ts
    - src/api/queue/types.ts
  modified:
    - package.json
    - package-lock.json

key-decisions:
  - "Used fastify-type-provider-zod@1.0.0 (not latest 6.x) for compatibility with zod@3.22.3 required by Remotion"
  - "BullMQ queue uses connection options directly to avoid IORedis type conflicts"
  - "maxRetriesPerRequest: null in Redis connections (required for BullMQ workers)"

patterns-established:
  - "Job queue configuration: 3 attempts, exponential backoff (1s, 2s, 4s)"
  - "Job retention: 24h for completed, 7 days for failed"
  - "Redis connection with retry strategy capped at 20s"

# Metrics
duration: 6min
completed: 2026-01-22
---

# Phase 2 Plan 01: Queue Infrastructure Summary

**BullMQ render queue with Redis backend, exponential backoff retry (3 attempts), and TypeScript-typed job data flow**

## Performance

- **Duration:** 6 min
- **Started:** 2026-01-22T00:33:15Z
- **Completed:** 2026-01-22T00:39:27Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments
- Redis connection module with BullMQ-compatible settings (maxRetriesPerRequest: null)
- BullMQ queue configured for render jobs with retry/backoff strategy
- Complete TypeScript type definitions for job data, results, and status
- Helper functions for enqueueing jobs and retrieving job status

## Task Commits

Each task was committed atomically:

1. **Task 1: Install API Dependencies** - `7f867f7` (chore)
2. **Task 2: Create Redis Connection Module** - `14ab98c` (feat)
3. **Task 3: Create BullMQ Queue and Types** - `6883e56` (feat)

## Files Created/Modified
- `package.json` - Added bullmq, ioredis, fastify, fastify-type-provider-zod, uuid dependencies
- `src/api/db/redis.ts` - Redis connection with resilience settings and health check function
- `src/api/queue/types.ts` - TypeScript types for RenderJobData, RenderJobResult, JobStatus
- `src/api/queue/render-queue.ts` - BullMQ queue setup with enqueue/retrieve helper functions
- `test/redis-test.ts` - Verification test for Redis connection module
- `test/queue-test.ts` - Verification test for queue module and type exports

## Decisions Made

**1. Used fastify-type-provider-zod@1.0.0 instead of latest 6.x**
- **Rationale:** Latest version requires zod@4.x, but Remotion's @remotion/zod-types@4.0.406 requires exactly zod@3.22.3. Version 1.0.0 supports zod@^3.14.2, maintaining compatibility with Remotion.
- **Impact:** Fastify Zod integration works without breaking Remotion's peer dependencies

**2. Queue uses connection options directly instead of IORedis instance**
- **Rationale:** Passing IORedis instance caused TypeScript type conflicts between bullmq's bundled ioredis and our installed version
- **Impact:** Cleaner types, no type assertion needed, maintains same connection configuration

**3. maxRetriesPerRequest: null for Redis connections**
- **Rationale:** Required by BullMQ workers to prevent request timeout issues (see RESEARCH.md Pitfall 2)
- **Impact:** BullMQ workers can properly process long-running render jobs

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Corrected package name from @fastify/type-provider-zod to fastify-type-provider-zod**
- **Found during:** Task 1 (Install API Dependencies)
- **Issue:** Plan specified @fastify/type-provider-zod but npm returned 404 - package is not scoped
- **Fix:** Searched npm registry and found correct package name is fastify-type-provider-zod (without @ scope)
- **Files modified:** package.json (via npm install)
- **Verification:** npm ls shows fastify-type-provider-zod@1.0.0 installed successfully
- **Committed in:** 7f867f7 (Task 1 commit)

**2. [Rule 3 - Blocking] Downgraded fastify-type-provider-zod from latest to 1.0.0**
- **Found during:** Task 1 (Install API Dependencies)
- **Issue:** Latest version (6.1.0) requires zod@>=4.1.5, conflicts with Remotion's zod@3.22.3 peer dependency
- **Fix:** Checked version history, found v1.0.0 supports zod@^3.14.2 (compatible with 3.22.3)
- **Files modified:** package.json (via npm install with version constraint)
- **Verification:** npm install succeeded, no peer dependency errors
- **Committed in:** 7f867f7 (Task 1 commit)

**3. [Rule 1 - Bug] Fixed BullMQ IORedis type compatibility**
- **Found during:** Task 3 verification (TypeScript compilation)
- **Issue:** Passing IORedis instance to BullMQ caused type errors due to conflicting ioredis versions (bullmq bundles its own)
- **Fix:** Changed from passing redisConnection instance to passing connection options object with same settings
- **Files modified:** src/api/queue/render-queue.ts
- **Verification:** npx tsc --noEmit passes with no errors
- **Committed in:** 6883e56 (Task 3 commit)

---

**Total deviations:** 3 auto-fixed (1 package name correction, 1 version compatibility, 1 type fix)
**Impact on plan:** All auto-fixes necessary for installation and compilation. No scope creep - same functionality as planned.

## Issues Encountered

None - all issues were handled via deviation rules during execution.

## User Setup Required

None - Redis connection uses environment variables with sensible defaults (localhost:6379). Users can override via REDIS_HOST and REDIS_PORT if needed.

## Next Phase Readiness

**Ready for:**
- API endpoint implementation (can enqueue render jobs)
- Worker process implementation (can retrieve jobs from queue)

**Infrastructure complete:**
- Job queue accepts RenderJobData with EditingInstruction
- Queue configured for production retry/backoff behavior
- Job status tracking available via getJobStatus()

**No blockers or concerns.**

---
*Phase: 02-database-and-api*
*Completed: 2026-01-22*
