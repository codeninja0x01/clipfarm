# Features Research

**Domain:** Automated Video Rendering Platform (Remotion-based)
**Researched:** 2026-01-21
**Confidence:** HIGH

## Table Stakes Features

Features that are non-negotiable for a functional automated video rendering platform.

### Job Management
**Complexity:** Medium
**Dependencies:** Queue system, database

**Features:**
- Accept render requests via HTTP API
- Return job ID immediately (async pattern)
- Track job state (pending, processing, completed, failed)
- Provide job status query endpoint
- Support job cancellation (optional but recommended)

**Why table stakes:** Without job tracking, users have no visibility into render progress. Async pattern is required for video rendering (renders take minutes).

### Async Processing with Webhooks
**Complexity:** Medium
**Dependencies:** Queue system, webhook delivery

**Features:**
- Process renders asynchronously via job queue
- Send webhook callback when render completes
- Include job ID, status, and result URL in callback
- Retry webhooks on failure

**Why table stakes:** Video rendering is slow (minutes). Synchronous APIs timeout and block clients. Webhooks are standard pattern for async operations.

### Template System
**Complexity:** High
**Dependencies:** Remotion, schema definitions

**Features:**
- Define video templates as code (Remotion React components)
- Accept runtime parameters to customize template output
- Support multiple templates
- Template versioning (immutable once published)

**Why table stakes:** Templates define what videos look like. Without templates, every render requires writing code.

### Media Type Support
**Complexity:** Medium
**Dependencies:** Remotion plugins (@remotion/gif, @remotion/lottie, @remotion/captions)

**Features:**
- Images (PNG, JPG, WebP)
- Video clips (MP4, WebM)
- Audio files (MP3, WAV, AAC)
- GIF animations (@remotion/gif)
- Lottie animations (@remotion/lottie)
- Captions/subtitles (SRT, VTT via @remotion/captions)

**Why table stakes:** Educational videos require mixing multiple media types. Supporting only one type (e.g., images) makes platform unusable.

### Multi-Format Output
**Complexity:** Low
**Dependencies:** Remotion composition settings

**Features:**
- Render multiple aspect ratios (16:9, 9:16, 1:1, 4:5)
- Output to different resolutions (1080p, 720p, 4K)
- Different quality presets (low, medium, high)

**Why table stakes:** Modern video platforms require multiple formats (YouTube horizontal, TikTok/Instagram vertical). Re-rendering separately is wasteful.

### Error Handling and Validation
**Complexity:** Medium
**Dependencies:** Schema validation (Zod), database

**Features:**
- Validate request schema before enqueuing
- Reject invalid template versions
- Provide clear error messages
- Track error rates and types
- Retry failed renders automatically

**Why table stakes:** Without validation, bad requests waste compute on failed renders. Without retries, transient failures (network issues) cause permanent job failures.

### Storage and Delivery
**Complexity:** Medium
**Dependencies:** S3-compatible storage

**Features:**
- Upload rendered videos to object storage (S3, MinIO)
- Generate accessible URLs for rendered videos
- Support presigned URLs for secure access
- Clean up temporary files

**Why table stakes:** Videos need permanent storage. Returning videos in HTTP response is impractical (file size). URLs enable streaming and download.

## Differentiators

Features that provide competitive advantage or unique value.

### Declarative Editing Model
**Complexity:** High
**Impact:** High

**Description:**
Orchestrators (n8n) send JSON describing editing intent, not imperative commands. Template interprets intent and applies it.

**Example:**
```json
{
  "templateId": "educational-video",
  "templateVersion": "1.2.3",
  "content": {
    "title": "How to Use ClipFarm",
    "sections": [
      { "type": "intro", "text": "Welcome!", "enabled": true },
      { "type": "demo", "videoUrl": "https://...", "enabled": true },
      { "type": "outro", "text": "Thanks!", "enabled": false }
    ]
  }
}
```

**Why differentiating:** Most video APIs are imperative (add layer, apply filter, export). Declarative model separates concerns: orchestrator provides content, template defines layout. This enables template evolution without breaking workflows.

### Semantic Versioning for Templates
**Complexity:** Medium
**Impact:** High

**Description:**
Templates use semantic versioning (major.minor.patch). Breaking changes increment major version. n8n workflows reference specific version, preventing breakage.

**Why differentiating:** Most platforms have one "current" template version. Old workflows break when templates change. Semantic versioning provides backward compatibility guarantee.

### TypeScript-First Schema Validation
**Complexity:** Low
**Impact:** Medium

**Description:**
Schemas defined with Zod, providing automatic TypeScript types. API, workers, and templates share types. Reduces runtime errors.

**Why differentiating:** Many platforms use JSON Schema (no TypeScript integration) or no validation (runtime errors). TypeScript-first prevents bugs at compile time.

### Infrastructure-Agnostic Architecture
**Complexity:** Medium
**Impact:** Medium

**Description:**
Works on self-hosted or cloud. Uses S3-compatible storage (AWS S3, MinIO, DigitalOcean Spaces), PostgreSQL (RDS, Cloud SQL, self-hosted), Redis (ElastiCache, Memorystore, self-hosted).

**Why differentiating:** Many video platforms lock you into their infrastructure (e.g., Remotion Lambda requires AWS). ClipFarm runs anywhere.

### n8n-Native Integration
**Complexity:** Low
**Impact:** High (for target audience)

**Description:**
Designed specifically for n8n workflows. Webhook payloads match n8n conventions. Clear error messages for n8n debugging.

**Why differentiating:** Most video APIs are generic. n8n users waste time adapting generic APIs to n8n patterns. Native integration removes friction.

### Conditional Content Blocks
**Complexity:** Medium
**Impact:** Medium

**Description:**
Templates support enabled/disabled sections. Orchestrator controls which blocks render without modifying template.

**Example:**
```json
{
  "sections": [
    { "type": "intro", "enabled": true },
    { "type": "sponsor", "enabled": false },  // Skip sponsor section
    { "type": "outro", "enabled": true }
  ]
}
```

**Why differentiating:** Enables content variation without creating separate templates. Educational videos can have optional sections (quiz, sponsor, call-to-action).

### Variable Timing Within Constraints
**Complexity:** High
**Impact:** Medium

**Description:**
Templates define timing constraints (min/max duration). Orchestrator provides content length, template adjusts timing dynamically.

**Example:**
- Intro section: 5-10 seconds (adjusts based on title length)
- Demo section: 30-120 seconds (adjusts based on video clip duration)

**Why differentiating:** Most templates have fixed timing. Variable timing enables content-adaptive videos without manual timing calculations.

## Anti-Features

Features deliberately excluded to maintain focus and simplicity.

### Synchronous Rendering API
**Why NOT to build:**
- Videos take minutes to render
- Synchronous APIs timeout (30-60s limits)
- Clients must poll or wait, blocking workflows
- Goes against async-first architecture

**Alternative:** Use webhooks or polling job status endpoint.

### Real-Time Preview
**Why NOT to build:**
- High complexity (requires fast render engine)
- Preview logic differs from final render (defeats determinism goal)
- Educational videos are long (not suited for instant preview)
- Adds significant infrastructure cost

**Alternative:** Provide low-quality preview mode (same logic, reduced resolution/framerate).

### Built-in Media Processing
**Why NOT to build:**
- Scope creep (video transcoding, image resizing, audio normalization)
- External tools (FFmpeg, ImageMagick) do this better
- Increases complexity and maintenance burden
- Violates separation of concerns (Remotion composites, doesn't process)

**Alternative:** Expect pre-processed media from orchestrator. Provide documentation on required formats.

### Template Marketplace
**Why NOT to build:**
- ClipFarm targets internal use (not public marketplace)
- Marketplace requires discovery, ratings, payments, moderation
- Templates are code (requires code review, security scanning)
- Out of scope for v1

**Alternative:** Templates developed internally or shared via git repositories.

### Web-Based Template Editor
**Why NOT to build:**
- Remotion Studio already provides visual editing
- Web editor requires replicating Remotion Studio features
- Templates are React code (text editor often better than GUI)
- Adds massive complexity

**Alternative:** Use Remotion Studio locally for template development. Deploy templates as code.

### User Authentication System
**Why NOT to build:**
- ClipFarm targets automation (n8n), not end users
- API key-based access sufficient for machine clients
- User accounts add complexity (passwords, sessions, permissions)
- Out of scope for v1

**Alternative:** Simple API key validation. Consider OAuth later if needed.

### Runtime Template Modification
**Why NOT to build:**
- Violates template/content separation principle
- Enables orchestrators to break templates
- Defeats semantic versioning purpose
- Security risk (arbitrary code execution)

**Alternative:** Orchestrators provide content, templates control layout. To change layout, create new template version.

### In-Platform Analytics
**Why NOT to build:**
- Analytics (views, engagement) belong in video platform (YouTube, Vimeo)
- ClipFarm generates videos, doesn't track consumption
- Adds database complexity and privacy concerns
- Out of scope for v1

**Alternative:** Export job metadata (render count, duration) for external analytics tools.

## Feature Dependencies

```
Foundation Tier:
- Template System
- Database (job state)

Core Tier (depends on Foundation):
- API Service (HTTP endpoints)
- Job Queue (async processing)
- Render Workers (Remotion execution)

Integration Tier (depends on Core):
- Webhook Delivery
- Storage (S3 upload)

Enhancement Tier (depends on Integration):
- Multi-format output
- Conditional blocks
- Variable timing
```

## Complexity Assessment

| Feature | Complexity | Reason |
|---------|------------|--------|
| Job Management | Medium | Requires queue + database integration, state machine |
| Template System | High | React components, schema validation, versioning, bundling |
| Media Support | Medium | Multiple Remotion plugins, each with quirks |
| Webhook Delivery | Medium | Retry logic, failure tracking, idempotency |
| Multi-Format Output | Low | Remotion native feature, just configuration |
| Declarative Editing | High | Schema design, template interpretation, validation |
| Semantic Versioning | Medium | Registry, bundling, loading correct version at runtime |
| Conditional Blocks | Medium | Template logic to handle enabled/disabled sections |
| Variable Timing | High | Dynamic duration calculation, constraint enforcement |

## Recommended Build Order

1. **Template System** (Foundation) - Everything depends on this
2. **Job Management + Database** (Foundation) - State persistence
3. **API Service** (Core) - Entry point for requests
4. **Render Workers** (Core) - Actual video generation
5. **Storage** (Integration) - Video upload and URLs
6. **Webhook Delivery** (Integration) - Completion notifications
7. **Multi-Format Output** (Enhancement) - Multiple aspect ratios
8. **Conditional Blocks** (Enhancement) - Enable/disable sections
9. **Variable Timing** (Enhancement - optional) - Defer to v2 if complex

---
*Features research for: ClipFarm - Remotion-based automated video rendering platform*
*Researched: 2026-01-21*
*Focus: Table stakes vs differentiators, anti-features, complexity assessment for 100s renders/day*
