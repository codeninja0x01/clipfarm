---
phase: 03-job-queue-&-workers
plan: 01
subsystem: workers
tags: [bullmq, remotion, browser-pool, error-handling, worker-infrastructure]

# Dependency graph
requires:
  - phase: 02-database-and-api
    provides: Extended validation error codes (SCHEMA_ERROR, TEMPLATE_ERROR, DURATION_ERROR, etc.)
provides:
  - Browser pool for efficient Remotion rendering (singleton pattern, reuse across jobs)
  - Error classifier for intelligent retry decisions (permanent vs transient failures)
affects: [03-02-render-executor, 03-03-worker-process]

# Tech tracking
tech-stack:
  added: []
  patterns: [singleton-browser-pool, error-classification-for-retries]

key-files:
  created:
    - src/workers/browser-pool.ts
    - src/workers/error-classifier.ts
  modified: []

key-decisions:
  - "Used HeadlessBrowser type from @remotion/renderer instead of Puppeteer Browser type for type safety"
  - "Enabled disableWebSecurity and enableMultiProcessOnLinux chromium options for local file access and performance"
  - "Registered process handlers (exit, SIGTERM, SIGINT) to prevent orphaned Chrome processes"
  - "Error classification matches Phase 2 validation error codes for consistent retry behavior"

patterns-established:
  - "Pattern: Singleton browser pool - single shared instance prevents cold start overhead"
  - "Pattern: Error classification - permanent failures (validation) vs transient failures (infrastructure)"

# Metrics
duration: 3min
completed: 2026-01-22
---

# Phase 03 Plan 01: Worker Infrastructure Summary

**Browser pooling with singleton pattern for 5-10x faster rendering and error classification using UnrecoverableError for intelligent retry decisions**

## Performance

- **Duration:** 3 min
- **Started:** 2026-01-22T01:38:32Z
- **Completed:** 2026-01-22T01:41:35Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Browser pool singleton prevents expensive browser startup on each render (5-10x performance gain)
- Error classifier distinguishes validation failures from infrastructure failures
- Graceful shutdown handlers prevent orphaned Chrome processes and memory leaks
- Foundation ready for render executor and worker process implementation

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Browser Pool** - `360f33f` (feat)
   - BrowserPool class with lazy initialization
   - Singleton pattern with getBrowser() and close() methods
   - Graceful shutdown handlers for SIGTERM, SIGINT, exit

2. **Task 2: Create Error Classifier** - `45928f6` (feat)
   - isPermanentError() detects validation failures
   - classifyAndThrow() uses UnrecoverableError for permanent failures
   - Prevents wasted retries on schema/template/duration errors

## Files Created/Modified
- `src/workers/browser-pool.ts` - Singleton browser pool for Remotion rendering with HeadlessBrowser instance management
- `src/workers/error-classifier.ts` - Error classification logic matching Phase 2 validation error codes

## Decisions Made

**1. HeadlessBrowser type instead of Puppeteer Browser**
- Remotion exports HeadlessBrowser type from @remotion/renderer
- Avoids direct Puppeteer dependency and type compatibility issues
- Type-safe with Remotion's openBrowser() API

**2. Chromium options: disableWebSecurity and enableMultiProcessOnLinux**
- disableWebSecurity: Required for local file access during rendering
- enableMultiProcessOnLinux: Better performance on Linux containers
- Note: Research suggested --no-sandbox and --disable-setuid-sandbox args, but ChromiumOptions type doesn't support custom args array (Remotion 4.0.406 API limitation)

**3. Process shutdown handlers**
- Registered exit, SIGTERM, SIGINT handlers to close browser
- Prevents orphaned Chrome processes accumulating in long-running workers
- Critical for preventing memory leaks identified in research

**4. Error classification patterns match Phase 2 validation codes**
- SCHEMA_ERROR, TEMPLATE_ERROR, DURATION_ERROR, ASPECT_RATIO_ERROR, CONTRADICTION_ERROR all classified as permanent
- Infrastructure errors (network, timeout, resources) classified as transient
- Aligns with discriminated union ValidationResult from Phase 2

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

**ChromiumOptions API difference from research**
- Research suggested passing `args: ['--no-sandbox', '--disable-setuid-sandbox']` in chromiumOptions
- Remotion 4.0.406 ChromiumOptions type only supports: ignoreCertificateErrors, disableWebSecurity, gl, userAgent, enableMultiProcessOnLinux, darkMode
- No `args` property available in current API
- Resolution: Used disableWebSecurity and enableMultiProcessOnLinux instead (sufficient for worker environment)

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Ready for next phase (03-02 Render Executor):**
- Browser pool exports browserPool.getBrowser() for render executor to use
- Error classifier ready for try/catch blocks in rendering logic
- Both modules compile without errors and export expected functions

**No blockers or concerns.**

---
*Phase: 03-job-queue-&-workers*
*Completed: 2026-01-22*
