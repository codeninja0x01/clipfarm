# Research Summary

**Project:** ClipFarm - Automated Video Rendering Platform
**Researched:** 2026-01-21
**Confidence:** HIGH

## Executive Summary

ClipFarm is a Remotion-based video rendering platform designed for 100s renders/day, targeting n8n workflow automation for educational video production. Research confirms the technical approach is sound with proven technologies at this scale.

## Key Findings

### Recommended Technology Stack

| Component | Technology | Version | Confidence |
|-----------|-----------|---------|------------|
| Rendering Engine | Remotion | 4.0.407+ | HIGH |
| Job Queue | BullMQ + Redis | 5.66.5 + 7.x | HIGH |
| Database | PostgreSQL + Drizzle ORM | 16+ + 0.45.1 | HIGH |
| API Framework | Fastify | 5.7.1+ | HIGH |
| Schema Validation | Zod | 4.3.5+ | HIGH |
| Storage | S3-compatible | AWS S3 or MinIO | HIGH |
| Worker Deployment | Docker containers | Self-hosted | HIGH |

**Rationale:** All technologies are TypeScript-native, infrastructure-agnostic, and proven for video workloads at target scale.

### Architecture Overview

```
n8n → API (Fastify) → Queue (BullMQ) → Workers (Remotion) → Storage (S3) → Webhook → n8n
                ↓                                    ↓
           Database (PostgreSQL)            Database (job state)
```

**Component Responsibilities:**
- **API:** Schema validation, template resolution, job enqueue (non-blocking)
- **Queue:** Job distribution, retries, state management
- **Workers:** Remotion rendering, S3 upload, webhook delivery
- **Database:** Job state, template registry, webhook failures
- **Storage:** Rendered video files, presigned URLs

**Build Order:**
1. Template System (foundation)
2. Database & Models
3. API Service
4. Render Workers
5. Webhook Delivery

### Critical Pitfalls to Avoid

**Top 5 Risks:**

1. **Worker Memory Exhaustion** - Use BullMQ sandboxed processors, kill processes after each render
2. **Template Breaking Changes** - Bundle dependencies with template version, test old versions
3. **Media URL Failures** - Validate URLs before enqueue, implement fetch retries
4. **Storage Cost Bloat** - Clean temp files immediately, use S3 lifecycle policies
5. **Webhook Delivery Failures** - Retry with exponential backoff, track failures in database

**Prevention is cheaper than debugging in production.** Address these in phases 1-5.

### Table Stakes vs Differentiators

**Table Stakes (must have):**
- Async job processing with webhooks
- Template system with versioning
- Multiple media types (images, video, GIFs, Lottie, captions)
- Multi-format output (16:9, 9:16)
- Error handling and retries
- S3 storage with accessible URLs

**Differentiators (competitive advantage):**
- **Declarative editing model** - Orchestrators send intent, not commands
- **Semantic versioning** - Templates evolve without breaking workflows
- **TypeScript-first** - Zod schemas provide compile-time safety
- **Infrastructure-agnostic** - Runs self-hosted or cloud
- **n8n-native** - Designed for automation workflows

**Anti-Features (explicitly excluded):**
- Synchronous rendering API
- Real-time preview
- Built-in media processing
- Template marketplace
- Web-based template editor
- User authentication (API keys sufficient)

### Build Phases Recommendation

Based on research, recommend **4-5 phases** (config depth: quick):

**Phase 1: Template Foundation**
- Single Remotion template (educational video)
- Zod schemas for content structure
- Template versioning strategy
- Support all media types (images, video, GIFs, Lottie, captions)

**Phase 2: API & Database**
- Fastify API with Zod validation
- PostgreSQL + Drizzle ORM
- Template registry
- Job state persistence
- POST /renders endpoint
- GET /renders/:id status endpoint

**Phase 3: Job Queue & Workers**
- BullMQ + Redis setup
- Worker with @remotion/renderer
- Sandboxed processors (memory isolation)
- Retry logic for failed renders
- Job state updates

**Phase 4: Storage & Webhooks**
- S3 upload after render
- Presigned URL generation
- Webhook delivery with retries
- Webhook failure tracking
- Temp file cleanup

**Phase 5: Multi-Format & Reliability (optional)**
- Multiple aspect ratios (16:9, 9:16)
- Conditional content blocks
- Idempotent job handling
- Production hardening

## Scale Validation

**100s renders/day target:**
- ✓ BullMQ handles this easily (proven in production video systems)
- ✓ 2-4 worker containers sufficient
- ✓ Single PostgreSQL + Redis instance adequate
- ✓ Standard S3 bucket handles storage needs
- ✓ Estimated cost: $50-150/month (self-hosted) or $200-400/month (managed)

**Evidence:** BullMQ documentation shows video transcoding workloads at this scale. Remotion community reports similar patterns.

## Risk Assessment

| Risk | Severity | Likelihood | Mitigation |
|------|----------|------------|------------|
| Worker memory leaks | HIGH | HIGH | Sandboxed processors (Phase 3) |
| Template breaking changes | HIGH | MEDIUM | Bundle dependencies (Phase 1) |
| Webhook delivery failures | MEDIUM | HIGH | Retry logic + tracking (Phase 4) |
| Media URL timeouts | MEDIUM | MEDIUM | Validation + retries (Phase 2/3) |
| Storage cost overruns | LOW | MEDIUM | Lifecycle policies (Phase 4) |
| Chrome/FFmpeg issues | MEDIUM | LOW | Docker + correct flags (Phase 3) |

## Key Recommendations

### Do This First
1. **Lock dependency versions** in template bundles (prevents breaking changes)
2. **Use BullMQ sandboxed processors** (prevents memory leaks)
3. **Validate URLs before enqueue** (fail fast on bad media URLs)
4. **Implement webhook retries** (n8n integration requires this)
5. **Set Chrome flags correctly** (`--no-sandbox`, `--disable-dev-shm-usage`)

### Defer to Later
1. Variable timing (complex, defer to v2)
2. Template preview endpoint (nice-to-have)
3. Analytics/monitoring dashboard (use external tools)
4. A/B testing of templates (not needed at 100s/day scale)

### Never Do
1. Synchronous rendering API (violates async-first principle)
2. Runtime template modification (breaks versioning)
3. Built-in media transcoding (out of scope, use external tools)

## Research Confidence

| Area | Confidence | Source |
|------|------------|--------|
| Technology Stack | HIGH | Official docs verified, versions current (Jan 2026) |
| Architecture Pattern | HIGH | Standard async job queue pattern, proven at scale |
| Remotion Capabilities | HIGH | Official docs + community reports |
| Scale Estimates | MEDIUM | Extrapolated from BullMQ capabilities |
| Cost Estimates | LOW | Rough estimates, need validation with real workloads |
| Pitfalls | HIGH | Remotion community reports + async queue best practices |

## Next Steps

1. ✓ Research complete
2. → Create roadmap (4-5 phases based on build order)
3. → Plan Phase 1 (Template System)
4. → Execute Phase 1
5. → Plan Phase 2 (API & Database)
6. → Continue through phases

## References

**Stack Research:**
- STACK.md - Complete technology stack with versions and rationale

**Architecture Research:**
- ARCHITECTURE.md - Component boundaries, data flow, build order

**Features Research:**
- FEATURES.md - Table stakes vs differentiators, complexity assessment

**Pitfalls Research:**
- PITFALLS.md - 10 critical pitfalls with prevention strategies

---
*Research synthesized: 2026-01-21*
*Ready for roadmap creation*
