# Roadmap: ClipFarm

## Overview

ClipFarm delivers automated video rendering through four foundational phases: build a versioned template system that composes multi-format videos from declarative instructions, create a validated HTTP API for job submission, implement asynchronous job processing with Remotion workers, and complete the pipeline with GCS storage and webhook callbacks to n8n. This roadmap builds from template foundation through full async workflow delivery.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3, 4): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Template System** - Versioned templates with multi-format rendering and content block composition
- [x] **Phase 2: Database & API** - HTTP interface with schema validation and job persistence
- [x] **Phase 3: Job Queue & Workers** - Asynchronous rendering with BullMQ and Remotion workers
- [x] **Phase 4: Storage & Webhooks** - GCS upload and callback delivery to orchestrators

## Phase Details

### Phase 1: Template System
**Goal**: Templates accept declarative editing instructions and compose multi-format videos from content blocks

**Depends on**: Nothing (first phase)

**Requirements**: TEMPLATE-01, TEMPLATE-02, TEMPLATE-03, TEMPLATE-04, TEMPLATE-05, CONTENT-01, CONTENT-02, CONTENT-03, CONTENT-04, CONTENT-05, CONTENT-06, CONTENT-07, EDIT-01, EDIT-02, EDIT-03, EDIT-04

**Success Criteria** (what must be TRUE):
  1. Template accepts text, images, video, GIFs, audio, Lottie animations, and captions as content blocks
  2. Template renders videos in both 16:9 and 9:16 aspect ratios from same input
  3. Template enforces template-owned layout/animation/styling (runtime cannot modify)
  4. Template supports conditional content blocks (enable/disable sections)
  5. Template version system with semantic versioning exists and prevents modification of published versions

**Plans**: 4 plans

Plans:
- [x] 01-01-PLAN.md — Project foundation and Zod schemas for all content blocks
- [x] 01-02-PLAN.md — Content block components (Text, Image, Video, Audio, GIF, Lottie, Caption)
- [x] 01-03-PLAN.md — Educational templates (16:9 and 9:16) with version registry
- [x] 01-04-PLAN.md — Render verification and visual testing

### Phase 2: Database & API
**Goal**: External systems can submit render requests via HTTP and query job status

**Depends on**: Phase 1

**Requirements**: API-01, API-02, API-03, API-04, VALID-01, VALID-02, VALID-03, VALID-04, VALID-05

**Success Criteria** (what must be TRUE):
  1. API accepts render requests and returns job ID immediately without blocking
  2. API rejects invalid requests with clear schema validation errors before enqueuing
  3. API resolves template versions and rejects unknown/deprecated versions
  4. Job state persists in database and is queryable by job ID
  5. Database maintains template registry with version information

**Plans**: 3 plans

Plans:
- [x] 02-01-PLAN.md — Infrastructure setup (BullMQ, Redis, dependencies)
- [x] 02-02-PLAN.md — Render API endpoint with extended validation
- [x] 02-03-PLAN.md — Job status query endpoint

### Phase 3: Job Queue & Workers
**Goal**: Render jobs process asynchronously with retry logic and state tracking

**Depends on**: Phase 2

**Requirements**: QUEUE-01, QUEUE-02, QUEUE-03, QUEUE-04, WORKER-01, WORKER-03, WORKER-04, RELIABLE-01, RELIABLE-02, RELIABLE-04

**Success Criteria** (what must be TRUE):
  1. Jobs enqueue to distributed queue without blocking API responses
  2. Workers execute Remotion renders with provided editing instructions
  3. Failed renders retry automatically with configurable policy
  4. Duplicate render requests are handled idempotently (same input produces same job)
  5. Job state updates reflect transitions (pending, processing, completed, failed)

**Plans**: 4 plans

Plans:
- [x] 03-01-PLAN.md — Worker infrastructure (browser pool, error classification)
- [x] 03-02-PLAN.md — Render executor with Remotion integration
- [x] 03-03-PLAN.md — Worker process entry point with graceful shutdown
- [x] 03-04-PLAN.md — Worker integration testing and verification

### Phase 4: Storage & Webhooks
**Goal**: Rendered videos persist in GCS storage and completion callbacks deliver to orchestrators

**Depends on**: Phase 3

**Requirements**: STORAGE-01, STORAGE-02, STORAGE-03, WEBHOOK-01, WEBHOOK-02, WEBHOOK-03, WEBHOOK-04, WORKER-02, RELIABLE-03

**Success Criteria** (what must be TRUE):
  1. Completed videos upload to GCS with accessible public URLs
  2. Temporary render files clean up automatically after successful upload
  3. Webhook callbacks deliver to provided URL with job result (success/failure)
  4. Failed webhook deliveries retry with exponential backoff
  5. Webhook failure state persists for observability

**Plans**: 3 plans

Plans:
- [x] 04-01-PLAN.md — GCS storage module with public URL generation
- [x] 04-02-PLAN.md — Webhook delivery module with retry and failure tracking
- [x] 04-03-PLAN.md — Worker integration, cleanup cron, and end-to-end verification

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Template System | 4/4 | Complete | 2026-01-21 |
| 2. Database & API | 3/3 | Complete | 2026-01-22 |
| 3. Job Queue & Workers | 4/4 | Complete | 2026-01-22 |
| 4. Storage & Webhooks | 3/3 | Complete | 2026-01-22 |

---
*Roadmap created: 2026-01-21*
*Last updated: 2026-01-22 (Phase 4 complete)*
