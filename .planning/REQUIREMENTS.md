# Requirements: ClipFarm

**Defined:** 2026-01-21
**Core Value:** Automated video generation must be deterministic, asynchronous, and version-safe — templates evolve without breaking existing workflows, and orchestrators declare intent without touching media binaries.

## v1 Requirements

### API — HTTP Interface

- [x] **API-01**: System accepts render requests via HTTP POST endpoint
- [x] **API-02**: System provides job status query endpoint (GET by job ID)
- [x] **API-03**: System returns job ID immediately upon successful request enqueue
- [x] **API-04**: System rejects requests with 400 error when schema validation fails

### Queue — Async Processing

- [x] **QUEUE-01**: System enqueues render jobs to distributed job queue
- [x] **QUEUE-02**: System does not block HTTP requests waiting for render completion
- [x] **QUEUE-03**: System assigns queued jobs to available workers
- [x] **QUEUE-04**: System tracks job state (pending, processing, completed, failed)

### Worker — Render Execution

- [x] **WORKER-01**: Worker processes render jobs using Remotion
- [x] **WORKER-02**: Worker uploads completed video to S3-compatible storage
- [x] **WORKER-03**: Worker updates job state with success/failure result
- [x] **WORKER-04**: Worker handles render timeouts and resource limits

### Storage — Media Persistence

- [x] **STORAGE-01**: System stores rendered videos in S3-compatible object storage
- [x] **STORAGE-02**: System generates accessible URLs for rendered videos
- [x] **STORAGE-03**: System cleans up temporary render files after upload

### Webhook — Callback Delivery

- [x] **WEBHOOK-01**: System sends webhook callback to provided URL on job completion
- [x] **WEBHOOK-02**: System includes job ID, status, and video URL in webhook payload
- [x] **WEBHOOK-03**: System retries failed webhook deliveries with exponential backoff
- [x] **WEBHOOK-04**: System persists webhook failure state for observability

### Template — Template System

- [x] **TEMPLATE-01**: System maintains registry of available templates with versions
- [x] **TEMPLATE-02**: Template versions use semantic versioning (major.minor.patch)
- [x] **TEMPLATE-03**: Published template versions are immutable
- [x] **TEMPLATE-04**: Template can output multiple aspect ratios (16:9, 9:16) from same render request
- [x] **TEMPLATE-05**: System rejects requests referencing unknown or deprecated template versions

### Content — Media Block Support

- [x] **CONTENT-01**: Template supports text content blocks (titles, captions, scripts)
- [x] **CONTENT-02**: Template supports image blocks via URL references
- [x] **CONTENT-03**: Template supports video blocks via URL references
- [x] **CONTENT-04**: Template supports GIF blocks via @remotion/gif
- [x] **CONTENT-05**: Template supports audio blocks via URL references (music, voiceovers)
- [x] **CONTENT-06**: Template supports Lottie animation blocks via @remotion/lottie
- [x] **CONTENT-07**: Template supports caption/subtitle blocks via @remotion/captions with SRT/VTT files

### Editing — Declarative Instructions

- [x] **EDIT-01**: System accepts content substitution instructions (text, media URLs)
- [x] **EDIT-02**: System accepts conditional block instructions (enable/disable sections)
- [x] **EDIT-03**: System accepts timing adjustment instructions within template constraints
- [x] **EDIT-04**: System rejects runtime modification of template-owned layout, animation, or styling

### Validation — Input Safety

- [x] **VALID-01**: System validates all render requests against schema before enqueue
- [x] **VALID-02**: System validates template version exists and is not deprecated
- [x] **VALID-03**: System enforces media duration limits to prevent resource exhaustion
- [x] **VALID-04**: System validates aspect ratio compatibility per template
- [x] **VALID-05**: System rejects contradictory editing instructions with clear error messages

### Reliability — Error Handling

- [x] **RELIABLE-01**: System handles duplicate render requests idempotently (same input = same job)
- [x] **RELIABLE-02**: System retries failed renders with configurable retry policy
- [x] **RELIABLE-03**: System retries failed uploads to S3 with exponential backoff
- [x] **RELIABLE-04**: System gracefully handles missing or disabled content blocks without render failure

## v2 Requirements

### Monitoring & Observability

- **MONITOR-01**: System exposes metrics for job queue depth, render duration, failure rates
- **MONITOR-02**: System provides structured logging for debugging render failures
- **MONITOR-03**: System tracks and alerts on webhook delivery failures

### Authentication & Authorization

- **AUTH-01**: System validates API keys for all incoming requests
- **AUTH-02**: System rate-limits requests per API key
- **AUTH-03**: System provides admin API for API key management

### Advanced Template Features

- **TEMPLATE-06**: System supports template inheritance and composition
- **TEMPLATE-07**: System provides template preview generation endpoint
- **TEMPLATE-08**: System supports A/B testing of template versions

### Media Processing

- **MEDIA-01**: System transcodes uploaded media to optimize for Remotion rendering
- **MEDIA-02**: System generates thumbnails for rendered videos
- **MEDIA-03**: System supports direct media upload (not just URL references)

## Out of Scope

| Feature | Reason |
|---------|--------|
| Template marketplace | Templates are developed internally, not shared publicly |
| Real-time preview | Adds significant complexity; renders are async by design |
| User authentication/accounts | API key-based access sufficient for n8n integration |
| Web-based content editing UI | n8n provides declarative instructions; no GUI needed in v1 |
| Synchronous render endpoints | Violates async-first architecture; renders can take minutes |
| Runtime template modification | Breaks template/content separation; defeats versioning purpose |
| Built-in media processing | Remotion handles composition; external tools handle transcoding |
| Direct video editing by orchestrators | Orchestrators send URLs, not binaries; maintains clean boundaries |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| API-01 | Phase 2 | Complete |
| API-02 | Phase 2 | Complete |
| API-03 | Phase 2 | Complete |
| API-04 | Phase 2 | Complete |
| QUEUE-01 | Phase 3 | Complete |
| QUEUE-02 | Phase 3 | Complete |
| QUEUE-03 | Phase 3 | Complete |
| QUEUE-04 | Phase 3 | Complete |
| WORKER-01 | Phase 3 | Complete |
| WORKER-02 | Phase 4 | Complete |
| WORKER-03 | Phase 3 | Complete |
| WORKER-04 | Phase 3 | Complete |
| STORAGE-01 | Phase 4 | Complete |
| STORAGE-02 | Phase 4 | Complete |
| STORAGE-03 | Phase 4 | Complete |
| WEBHOOK-01 | Phase 4 | Complete |
| WEBHOOK-02 | Phase 4 | Complete |
| WEBHOOK-03 | Phase 4 | Complete |
| WEBHOOK-04 | Phase 4 | Complete |
| TEMPLATE-01 | Phase 1 | Complete |
| TEMPLATE-02 | Phase 1 | Complete |
| TEMPLATE-03 | Phase 1 | Complete |
| TEMPLATE-04 | Phase 1 | Complete |
| TEMPLATE-05 | Phase 1 | Complete |
| CONTENT-01 | Phase 1 | Complete |
| CONTENT-02 | Phase 1 | Complete |
| CONTENT-03 | Phase 1 | Complete |
| CONTENT-04 | Phase 1 | Complete |
| CONTENT-05 | Phase 1 | Complete |
| CONTENT-06 | Phase 1 | Complete |
| CONTENT-07 | Phase 1 | Complete |
| EDIT-01 | Phase 1 | Complete |
| EDIT-02 | Phase 1 | Complete |
| EDIT-03 | Phase 1 | Complete |
| EDIT-04 | Phase 1 | Complete |
| VALID-01 | Phase 2 | Complete |
| VALID-02 | Phase 2 | Complete |
| VALID-03 | Phase 2 | Complete |
| VALID-04 | Phase 2 | Complete |
| VALID-05 | Phase 2 | Complete |
| RELIABLE-01 | Phase 3 | Complete |
| RELIABLE-02 | Phase 3 | Complete |
| RELIABLE-03 | Phase 4 | Complete |
| RELIABLE-04 | Phase 3 | Complete |

**Coverage:**
- v1 requirements: 44 total
- Mapped to phases: 44/44 (100%)
- Unmapped: 0
- Complete: 44/44 (100%)

**By Phase:**
- Phase 1 (Template System): 16 requirements ✓
- Phase 2 (Database & API): 9 requirements ✓
- Phase 3 (Job Queue & Workers): 10 requirements ✓
- Phase 4 (Storage & Webhooks): 9 requirements ✓

---
*Requirements defined: 2026-01-21*
*Last updated: 2026-01-22 (All v1 requirements complete)*
