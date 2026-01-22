# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-21)

**Core value:** Automated video generation must be deterministic, asynchronous, and version-safe — templates evolve without breaking existing workflows, and orchestrators declare intent without touching media binaries.

**Current focus:** Phase 4 - Storage & Webhooks

## Current Position

Phase: 4 of 4 (Storage & Webhooks)
Plan: 3 of 3 in current phase
Status: Phase complete
Last activity: 2026-01-22 — Completed quick task 007: Add Global Caption Support with Styling

Progress: [██████████████] 100% (14 of 14 total plans complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 14
- Average duration: 6.6 min
- Total execution time: 1.5 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-template-system | 4 | 25 min | 6.3 min |
| 02-database-and-api | 3 | 15 min | 5.0 min |
| 03-job-queue-&-workers | 4 | 47 min | 11.8 min |
| 04-storage-and-webhooks | 3 | 8 min | 2.7 min |

**Recent Trend:**
- Last 5 plans: 03-03 (2 min), 03-04 (40 min), 04-01 (2 min), 04-02 (3 min), 04-03 (3 min)
- Trend: Phase 4 completed efficiently; all module integration tasks completed quickly (2-3 min avg)

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Remotion as rendering engine (declarative React composition aligns with editing-as-data philosophy)
- Strict template/runtime separation (prevents breaking changes, enables safe versioning)
- Fully async processing (educational video renders take minutes, avoid long HTTP requests)
- Semantic versioning for templates (allows evolution without breaking workflows)
- All @remotion/* packages locked at exact version 4.0.406 to prevent inter-package communication failures (01-01)
- All schemas use .strict() to enforce EDIT-04 rejection of template-owned properties (01-01)
- Template registry maintains all valid template/version combinations for TEMPLATE-05 enforcement (01-01)
- Components accept style/className props for template positioning but never implement their own layout (01-02)
- All animations use useCurrentFrame() for deterministic rendering, no useState/useEffect timers (01-02)
- Async resources (Lottie, Captions) use delayRender/continueRender for proper loading (01-02)
- Both 16:9 and 9:16 templates use same schema - only layout differs (01-03)
- Composition IDs follow format: {template-name}-v{semver} for explicit version tracking (01-03)
- Layout zones defined as separate components (TitleZone, ContentZone, CaptionZone) for clear separation (01-03)
- Composition IDs must use dashes not periods (v1-0-0 not v1.0.0) to comply with Remotion validation (01-04)
- Programmatic rendering workflow: bundle() → selectComposition() → renderMedia() (01-04)
- Used fastify-type-provider-zod@1.0.0 (not latest) for zod@3.22.3 compatibility with Remotion (02-01)
- BullMQ queue uses connection options directly to avoid IORedis type conflicts (02-01)
- maxRetriesPerRequest: null in Redis connections required for BullMQ workers (02-01)
- Discriminated union for ValidationResult with error codes (SCHEMA_ERROR, TEMPLATE_ERROR, DURATION_ERROR, etc.) enables structured error handling (02-02)
- Duration limits: 10 minutes total (18000 frames at 30fps), 5 minutes per block (9000 frames) configurable via environment variables (02-02)
- UUID v4 for job IDs to support distributed job submission (02-02)
- Extended validation pattern: schema → duration → aspect ratio → contradictions (02-02)
- Retry-After header set to 5 seconds for waiting/active jobs to guide client polling (02-03)
- Job status responses include original request summary (templateId, version) for client context (02-03)
- UUID validation enforced at route level via Zod schema for clear 400 errors (02-03)
- Used HeadlessBrowser type from @remotion/renderer instead of Puppeteer Browser type for type safety (03-01)
- Enabled disableWebSecurity and enableMultiProcessOnLinux chromium options for local file access and performance (03-01)
- Registered process handlers (exit, SIGTERM, SIGINT) to prevent orphaned Chrome processes (03-01)
- Error classification matches Phase 2 validation error codes for consistent retry behavior (03-01)
- Entry point set to './src/index.ts' for Remotion bundler (03-02)
- Template validation uses getCompositionId() from registry, throws on invalid template/version (03-02)
- Render timeout configurable via RENDER_TIMEOUT_MS env var (default 5 minutes) (03-02)
- Progress scaled: 10% bundle start, 20% composition select, 30-90% render, 100% complete (03-02)
- Worker runs as separate process via npm script with tsx executor (03-03)
- Graceful shutdown on SIGTERM/SIGINT closes worker then browser pool (03-03)
- Worker concurrency configurable via WORKER_CONCURRENCY env var (default: 2) (03-03)
- Worker:dev script includes --watch for hot-reload during development (03-03)
- Integration test polls job status every 2 seconds with 5-minute timeout (03-04)
- Test covers three critical scenarios: basic render, idempotency, disabled blocks (03-04)
- Composition IDs use dashes not periods (v1-0-0 format) for Remotion validation (03-04)
- Application Default Credentials (ADC) for GCS authentication works in dev (gcloud CLI) and prod (service account) without code changes (04-01)
- GCS_BUCKET_NAME validated at module load time to fail fast if missing (04-01)
- Video storage path structure: videos/{templateId}/{version}/{jobId}_{template}_{version}.mp4 for template-based organization (04-01)
- Streaming uploads via bucket.upload() to handle large video files efficiently (04-01)
- GCS client retry strategy: autoRetry=true, maxRetries=5, exponential backoff up to 64s (04-01)
- Content-Type set to video/mp4 for proper browser playback behavior (04-01)
- Webhook retry: 3 attempts with exponential backoff via axios-retry (04-02)
- Webhook retries only on recoverable errors: network, timeout, 5xx, 429 (NOT other 4xx) (04-02)
- Bearer token from WEBHOOK_BEARER_TOKEN env var validated at module load (04-02)
- In-memory failure tracking with getWebhookFailures() export for observability (04-02)
- Webhook timeout: 10 seconds per request to balance responsiveness with slow endpoints (04-02)
- Cleanup job runs daily at 3 AM to delete render files older than 48 hours (configurable via CLEANUP_MAX_AGE_HOURS) (04-03)
- Temp files deleted in try-finally block after upload to ensure cleanup even on upload failure (04-03)
- Webhook failures don't block job error classification - job outcome determined by render/upload success (04-03)
- Cleanup job lifecycle managed via startCleanupJob/stopCleanupJob tied to worker startup/shutdown (04-03)
- Template-specific schema registry maps templateId to validation schema for scalable template validation (quick-004)
- Schema registry separation: registry.ts (Remotion routing), schema-registry.ts (API validation) (quick-004)
- Templates register their validation schemas via registerTemplateSchema() for template-specific validation (quick-004)
- Shared schemas contain only reusable content blocks, not template-specific structures (quick-004)
- LessonVideo16x9 template restored with scene-based architecture using discriminated unions (quick-005)
- Scene schemas (intro, teaching, quiz, answer, outro, example, transition) restored to shared/schemas.ts for scene-based templates (quick-005)
- Educational16x9 and Educational9x16 templates removed in favor of LessonVideo16x9 (quick-005)
- Scene duration specified in durationFrames to match template implementation (quick-005)
- Route-level validation is permissive (templateId/version only), full validation delegated to validateRenderRequest() (quick-006)
- Extended validation functions handle both block-based and scene-based templates with optional array checks (quick-006)
- Caption styling controlled via globalCaptionSchema with color, font, background, padding options (quick-007)
- Caption animations use interpolate() for deterministic entrance/exit effects (fadeIn, slideUp, scaleIn, etc.) (quick-007)
- Captions support both inline SRT content and URL fetching for flexibility (quick-007)
- Caption position controlled by top/center/bottom anchor with configurable yOffset and xPadding (quick-007)
- CaptionBlock maintains backward compatibility with old captionBlockSchema via union types (quick-007)

### Pending Todos

None yet.

### Blockers/Concerns

None yet.

## Session Continuity

Last session: 2026-01-22T08:13:56Z
Stopped at: Completed quick task 007 (Add Global Caption Support with Styling)
Resume file: None
Next action: Production deployment or v2 planning

## Quick Tasks

Quick tasks are standalone improvements outside planned phases:

| ID | Name | Status | Completed |
|----|------|--------|-----------|
| 001 | E2E Testing Guide | ✓ DONE | 2026-01-22 |
| 002 | Dynamic Scene-Level Editing | ✓ DONE | 2026-01-22 |
| 003 | API Schema Support for Scene-Based Templates | ✓ DONE | 2026-01-22 |
| 004 | Refactor to Template-Specific Scene Schemas | ✓ DONE | 2026-01-22 |
| 005 | Restore LessonVideo16x9 and Delete Educational Templates | ✓ DONE | 2026-01-22 |
| 006 | Fix API Schema Validation to Accept LessonVideo16x9 | ✓ DONE | 2026-01-22 |
| 007 | Add Global Caption Support with Styling | ✓ DONE | 2026-01-22 |
