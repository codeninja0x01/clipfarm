# Phase 2: Database & API - Context

**Gathered:** 2026-01-22
**Status:** Ready for planning

<domain>
## Phase Boundary

External systems (like n8n) can submit render requests via HTTP and query job status. The API accepts render requests, validates them, returns job IDs immediately without blocking, and provides status queries. Job state persists in database.

This phase creates the HTTP interface. Job processing (workers) and storage (S3) are separate phases.

</domain>

<decisions>
## Implementation Decisions

### API Interface Design
- REST with standard routes: POST /jobs, GET /jobs/:id
- URL-based API versioning: /v1/jobs, /v2/jobs (can evolve API contract)
- Authentication: API keys in headers (Bearer token or X-API-Key)
- Rate limiting per API key (prevent abuse, return 429 when exceeded)

### Request/Response Format
- Flat request structure: {template, version, data, webhook}
- Job IDs: UUID v4 format
- Immediate response: {jobId, statusUrl} - caller gets everything to track job
- Minimal status response: just status and output URL (keep lightweight)

### Validation & Errors
- Comprehensive validation before enqueue:
  - Schema validation (request body structure and types)
  - Template version exists (reject unknown combinations)
  - Quota/API key checks (verify valid and within limits)
  - Data completeness (all required content blocks provided)
- 404 Not Found for non-existent job queries

### Claude's Discretion
- Error response structure (structured array vs simple message)
- HTTP status code differentiation for validation failures
- Enqueue failure handling (503 vs 500)
- Batch query support (single job only vs multiple jobs)
- Job retention policy (permanent vs time-based cleanup)
- Polling guidance for clients (Retry-After header vs no guidance)

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches within the decisions above.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-database-and-api*
*Context gathered: 2026-01-22*
