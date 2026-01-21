# ClipFarm

## What This Is

ClipFarm is an automated video rendering platform that processes declarative editing instructions from n8n workflows to generate educational and tutorial videos at scale (100s per day). The system uses Remotion as its rendering engine and enforces strict separation between template-owned aspects (layout, animation, styling) and runtime-provided content (text, media, captions), enabling safe template evolution through semantic versioning.

## Core Value

Automated video generation must be deterministic, asynchronous, and version-safe — templates evolve without breaking existing workflows, and orchestrators declare intent without touching media binaries.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Accept declarative render requests via HTTP API with structured editing instructions
- [ ] Process all renders asynchronously through distributed job queue (no long-running HTTP requests)
- [ ] Support multiple video templates with semantic versioning and backward compatibility
- [ ] Enforce template-owned layout, animation, typography, and timing (runtime cannot modify)
- [ ] Support runtime-provided content: text, images, video, GIFs, audio, Lottie animations, captions
- [ ] Render videos in both 16:9 (horizontal) and 9:16 (vertical) aspect ratios
- [ ] Validate all editing instructions against predefined schemas before enqueuing
- [ ] Store rendered media in S3-compatible object storage
- [ ] Persist render job state and metadata in relational database
- [ ] Send webhook callbacks to n8n with render results (success/failure)
- [ ] Support @remotion/gif for GIF media blocks
- [ ] Support @remotion/captions with pre-generated SRT/VTT subtitle files
- [ ] Support @remotion/lottie for vector animations
- [ ] Support conditional content blocks (enable/disable sections per render)
- [ ] Support variable timing based on content length (within template-defined constraints)
- [ ] Handle audio files (background music, voiceovers, sound effects)
- [ ] Reject invalid or contradictory editing instructions with clear errors
- [ ] Reject requests for unknown or deprecated template versions
- [ ] Enforce limits on source media duration and segment length
- [ ] Implement retry and failure-handling for render and upload operations
- [ ] Ensure idempotent handling of duplicate render requests
- [ ] Retry webhook callbacks and persist callback failure states
- [ ] Validate aspect ratio compatibility per template
- [ ] Preview renders use identical logic to final renders (differ only in quality parameters)

### Out of Scope

- Template marketplace or discovery — templates are developed and maintained internally, not shared publicly
- Real-time preview before render — renders are queued asynchronously, no live preview in v1
- User authentication or account management — API key-based access only, no user accounts or permissions system
- Web-based content editing UI — n8n provides editing instructions declaratively, no GUI for content editing in v1
- Runtime modification of template styling — layout, fonts, colors, animation timing are locked to template version
- Direct media manipulation by orchestrators — n8n sends URLs/references, not processed binaries
- Synchronous render requests — all renders must be async via job queue

## Context

**Use Case:**
Educational and tutorial video production for YouTube. Videos combine scripts/text, media assets (images, video clips, screen recordings), AI-generated voiceovers, and subtitles. Content creators use n8n workflows to orchestrate video generation from structured data sources.

**Scale:**
System targets 100s of renders per day with burst capacity. Workload is developer-driven automation, not end-user interactive requests.

**Source Content Types:**
- Text scripts (narration, on-screen text, titles, labels)
- Media assets (images, video clips, GIFs, audio files)
- Screen recordings for tutorials
- Generated content (AI voiceovers, Lottie animations)
- Pre-generated subtitle files (SRT/VTT)

**Template Strategy:**
Starting with one core template for educational content but designed to support evolving template library over time. Templates are created by developers in Remotion Studio. Each template version is immutable once published.

**Integration:**
Primary orchestrator is n8n, sending JSON payloads describing editing intent and receiving webhook callbacks with render results. System provides HTTP API for enqueueing renders and querying job status.

**Future Direction:**
System is architected to support future template designer UI (web-based Remotion Studio alternative) without requiring changes to existing templates. Current v1 scope uses local Remotion Studio for template development.

## Constraints

- **Rendering Engine**: Remotion only — all video generation, compositing, and export through Remotion
- **Template Design Tool**: Remotion Studio exclusively for design-time template authoring
- **Language**: TypeScript across all components (templates, API servers, workers, schemas)
- **Separation of Concerns**: Strict boundary between template-owned (layout/animation/styling) and runtime-provided (content/editing intent) — this is non-negotiable
- **Job Processing**: Fully asynchronous — no synchronous render endpoints, all work via distributed queue
- **Infrastructure Flexibility**: Must work on cloud or self-hosted environments (no vendor lock-in)
- **Schema Validation**: All inputs validated at runtime against typed schemas before job creation
- **Media Storage**: S3-compatible object storage (AWS S3, MinIO, DigitalOcean Spaces, etc.)
- **Database**: Relational database for job state and metadata persistence
- **Scale Target**: Handle 100s of renders per day without blocking or degradation

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Remotion as rendering engine | Declarative React-based composition model aligns with "editing as data" philosophy, strong TypeScript support, production-ready | — Pending |
| Strict template/runtime separation | Prevents orchestrators from breaking templates, enables safe template versioning, keeps layout concerns out of n8n workflows | — Pending |
| Fully async processing | Educational video renders can take minutes; long-running HTTP requests fail unpredictably at scale | — Pending |
| Semantic versioning for templates | Allows template evolution without breaking existing n8n workflows that reference specific versions | — Pending |
| Template-owned caption styling | Consistent with separation of concerns; runtime provides caption file, template controls how it renders | — Pending |
| Schema validation at API boundary | Fail fast on invalid requests before queuing expensive render jobs | — Pending |
| Infrastructure-agnostic design | User wants flexibility to run on cloud or self-hosted without redesign | — Pending |

---
*Last updated: 2026-01-21 after initialization*
