# Architecture Research

**Domain:** Automated Video Rendering Platform (Remotion-based)
**Researched:** 2026-01-21
**Confidence:** HIGH

## System Architecture

### Component Overview

```
┌─────────────┐
│   n8n       │ (External orchestrator)
└──────┬──────┘
       │ HTTP POST /renders
       ↓
┌─────────────────────────────────────────────────────┐
│  API Service (Fastify)                              │
│  - Schema validation (Zod)                          │
│  - Template version resolution                      │
│  - Job enqueue                                      │
└──────┬──────────────────────────────────────────────┘
       │ BullMQ.add()
       ↓
┌─────────────────────────────────────────────────────┐
│  Job Queue (BullMQ + Redis)                         │
│  - Job persistence                                  │
│  - Priority handling                                │
│  - Retry logic                                      │
└──────┬──────────────────────────────────────────────┘
       │ Worker.process()
       ↓
┌─────────────────────────────────────────────────────┐
│  Render Workers (Docker containers)                 │
│  - @remotion/renderer                               │
│  - Template execution (Remotion React components)   │
│  - Media composition                                │
└──────┬──────────────────────────────────────────────┘
       │ S3.putObject()
       ↓
┌─────────────────────────────────────────────────────┐
│  Object Storage (S3 / MinIO)                        │
│  - Rendered video files                             │
│  - Presigned URLs                                   │
└──────┬──────────────────────────────────────────────┘
       │ Webhook POST
       ↓
┌─────────────┐
│   n8n       │ (Receives completion callback)
└─────────────┘

         [Database (PostgreSQL) - stores job state throughout]
```

## Component Boundaries

### API Service
**Responsibilities:**
- Accept render requests via HTTP
- Validate request schema against Zod schemas
- Resolve template version from registry
- Enqueue job to BullMQ
- Provide job status query endpoint
- Return job ID immediately (non-blocking)

**Does NOT:**
- Execute renders
- Store videos
- Send webhooks
- Process media files

**Interfaces:**
- IN: HTTP POST /api/renders (JSON body)
- IN: HTTP GET /api/renders/:jobId
- OUT: BullMQ queue.add()
- OUT: PostgreSQL (job record creation)

### Job Queue (BullMQ + Redis)
**Responsibilities:**
- Persist job data
- Distribute jobs to available workers
- Handle job retries with exponential backoff
- Track job state transitions
- Provide job progress updates

**Does NOT:**
- Execute business logic
- Store rendered videos
- Validate schemas

**Interfaces:**
- IN: queue.add() from API
- OUT: Worker.process() callback
- Storage: Redis (job data, state)

### Render Workers
**Responsibilities:**
- Pull jobs from BullMQ
- Load template by version
- Execute Remotion render with declarative editing instructions
- Upload rendered video to S3
- Update job state in database
- Trigger webhook delivery

**Does NOT:**
- Accept HTTP requests
- Validate input schemas (already validated by API)
- Manage job queue

**Interfaces:**
- IN: BullMQ worker.process()
- OUT: S3.putObject() (upload video)
- OUT: PostgreSQL (update job state)
- OUT: HTTP POST (webhook callback)

### Storage (S3-Compatible)
**Responsibilities:**
- Store rendered video files
- Generate presigned URLs for access
- Lifecycle policies for cleanup

**Does NOT:**
- Process or transcode media
- Track job state
- Send notifications

**Interfaces:**
- IN: S3.putObject() from workers
- OUT: Presigned URL for video access

### Database (PostgreSQL)
**Responsibilities:**
- Job state persistence (pending, processing, completed, failed)
- Job metadata (template version, created_at, duration)
- Template registry (versions, schemas)
- Webhook failure tracking

**Does NOT:**
- Store rendered videos (only URLs)
- Queue jobs (that's BullMQ/Redis)

**Schema:**
- jobs table (id, template_version, status, created_at, completed_at, video_url)
- templates table (id, name, version, schema_definition)
- webhook_failures table (job_id, url, attempts, last_error)

## Data Flow

### Successful Render Flow
1. n8n → API: POST /renders with editing instructions
2. API: Validate schema with Zod
3. API: Resolve template version from database
4. API → Database: INSERT job record (status: pending)
5. API → BullMQ: Enqueue job with validated payload
6. API → n8n: Return { jobId: "..." } immediately
7. BullMQ → Worker: Assign job to available worker
8. Worker: Load template version
9. Worker: Execute @remotion/renderer with editing instructions
10. Worker → S3: Upload rendered video
11. Worker → Database: UPDATE job (status: completed, video_url)
12. Worker → n8n: POST webhook with { jobId, status: "completed", videoUrl }

### Failed Render Flow
1. (Steps 1-7 same as success)
8. Worker: Render fails (e.g., invalid media URL)
9. Worker → Database: UPDATE job (status: failed, error)
10. BullMQ: Retry job (exponential backoff, max 3 attempts)
11. If all retries fail: Worker → n8n: POST webhook with { jobId, status: "failed", error }
12. Worker → Database: INSERT webhook_failure if webhook POST fails

## Build Order

### Phase 1: Template System Foundation
- Template structure (Remotion components)
- Schema definitions (Zod)
- Template versioning strategy
- Single example template (educational video)

**Why first:** Everything depends on knowing what a template looks like

### Phase 2: Database & Models
- PostgreSQL setup
- Drizzle ORM schemas
- Job, Template, WebhookFailure models
- Migrations

**Why second:** API and workers both need to persist state

### Phase 3: API Service
- Fastify server
- POST /renders endpoint with Zod validation
- GET /renders/:id status endpoint
- Template version resolution
- BullMQ integration (enqueue jobs)

**Why third:** Entry point for system, needs database + queue

### Phase 4: Render Workers
- BullMQ worker setup
- @remotion/renderer integration
- S3 upload logic
- Job state updates
- Error handling and retries

**Why fourth:** Core rendering logic, depends on queue + storage

### Phase 5: Webhook Delivery
- Webhook POST logic
- Retry with exponential backoff
- Failure tracking in database
- Idempotency handling

**Why fifth:** Final step in render pipeline

## Architecture Decisions

### Monorepo vs Separate Services
**Recommendation:** Monorepo with TypeScript project references

**Rationale:**
- Shared types between API, workers, templates
- Single build/deploy pipeline
- Easier local development
- Code reuse (schemas, utilities)

**Structure:**
```
packages/
  templates/        # Remotion templates
  api/             # Fastify API service
  worker/          # BullMQ worker process
  shared/          # Common types, schemas, utilities
```

### Worker Isolation
**Recommendation:** Sandboxed BullMQ processors in separate processes

**Rationale:**
- Memory leaks in Remotion/Chrome don't crash other jobs
- BullMQ supports sandboxed processors out of the box
- Process crashes are recoverable (job re-queued)

**Implementation:**
- Each job spawns separate Node.js process
- Process exits after render completes
- Prevents memory accumulation

### Template Packaging
**Recommendation:** Bundle templates with Webpack, version in database

**Rationale:**
- Templates are code (Remotion React components)
- Versioning allows parallel execution of different template versions
- Workers load template version dynamically

**Implementation:**
- Build: Webpack bundles each template version
- Storage: Template bundles in S3 or filesystem
- Registry: Database tracks available versions
- Runtime: Worker downloads/loads specific version bundle

### Schema Validation Placement
**Recommendation:** Validate at API boundary only

**Rationale:**
- Fail fast before enqueuing expensive render jobs
- Workers trust validated payloads (no re-validation overhead)
- Single source of truth (Zod schemas in shared package)

### State Management
**Recommendation:** PostgreSQL for job state, Redis for queue only

**Rationale:**
- PostgreSQL provides ACID guarantees for job records
- Redis is ephemeral (queue state is transient)
- Don't store critical data in Redis (job details in PostgreSQL)

## Scale Considerations

### 100s renders/day (ClipFarm target)
- 2-4 worker containers
- Single PostgreSQL instance
- Single Redis instance
- Standard S3 bucket

### 1000s renders/day
- 10-20 worker containers
- PostgreSQL read replicas for analytics
- Redis Cluster for queue throughput
- CDN for video delivery

### Worker Scaling Strategy
- Horizontal: Add more worker containers
- BullMQ distributes jobs automatically
- Workers are stateless (scale freely)
- Monitor queue depth, scale up when queue > 10 jobs

## Infrastructure Patterns

### Self-Hosted (Recommended for ClipFarm)
```
Docker Compose:
  - api (Fastify)
  - worker (x2-4 replicas)
  - postgres
  - redis
  - minio (S3-compatible)
```

### Cloud-Hosted
```
AWS:
  - ECS/Fargate for API + workers
  - RDS PostgreSQL
  - ElastiCache Redis
  - S3 for storage

GCP:
  - Cloud Run for API
  - Cloud Run Jobs for workers
  - Cloud SQL PostgreSQL
  - Memorystore Redis
  - Cloud Storage
```

---
*Architecture research for: ClipFarm - Remotion-based automated video rendering platform*
*Researched: 2026-01-21*
*Focus: Component boundaries, data flow, build order for 100s renders/day*
