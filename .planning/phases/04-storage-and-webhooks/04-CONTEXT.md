# Phase 4: Storage & Webhooks - Context

**Gathered:** 2026-01-22
**Status:** Ready for planning

<domain>
## Phase Boundary

Rendered videos persist in Google Cloud Storage and completion callbacks deliver to orchestrators (n8n). This phase completes the async pipeline — video rendering itself is Phase 3.

</domain>

<decisions>
## Implementation Decisions

### Storage URL Structure
- **Public URLs** — Anyone with URL can access (no signed URLs)
- **Google Cloud Storage** — Not S3, using GCS
- **Single bucket via env var** — GCS_BUCKET_NAME for all renders
- **Template-based folder structure** — videos/{templateId}/{version}/...
- **Self-describing filenames** — {jobId}_{template}_{version}.mp4
- **Minimal metadata** — Just content-type (video/mp4), no custom GCS metadata
- **No cache headers** — Let GCS decide caching defaults

### Webhook Payload Design
- **Minimal payload** — Include only: jobId, status, videoUrl
- **Bearer token authentication** — Authorization header with token
- **Global token from env var** — WEBHOOK_BEARER_TOKEN for all webhooks
- **JSON format** — application/json content-type

### Failure Handling Strategy
- **Storage retry** — Claude's discretion on GCS upload retry strategy
- **Webhook retry** — Claude's discretion on delivery retry policy
- **Success codes** — Claude's discretion on what HTTP codes mean success
- **Timeout** — Claude's discretion on webhook request timeout

### Cleanup Timing and Safety
- **Temp file deletion** — Claude's discretion on when to delete after upload
- **Failed job cleanup** — Delete temp files immediately for failed renders
- **Orphaned file handling** — Yes, implement periodic cleanup job
- **Cleanup schedule** — Claude's discretion on frequency and age threshold

### Claude's Discretion
- GCS authentication method (service account key, ADC, or env var key)
- Storage upload retry strategy and failure handling
- Webhook retry policy (exponential backoff, fixed interval, attempts)
- Webhook success criteria (which HTTP status codes)
- Webhook timeout duration
- Temp file deletion timing after successful upload
- Periodic cleanup job schedule and age threshold

</decisions>

<specifics>
## Specific Ideas

- Using Google Cloud Storage, not AWS S3
- Orchestrator is n8n (webhook target)
- Path structure groups by template/version for organization
- Self-describing filenames help with debugging and manual inspection

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 04-storage-and-webhooks*
*Context gathered: 2026-01-22*
