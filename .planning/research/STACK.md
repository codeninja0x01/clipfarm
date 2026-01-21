# Stack Research

**Domain:** Automated Video Rendering Platform (Remotion-based)
**Researched:** 2026-01-21
**Confidence:** HIGH

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Remotion | 4.0.407+ | Video rendering engine | Industry standard for programmatic React-based video generation. Bundled FFmpeg (v6.0), supports all required media types (GIF, Lottie, captions), active development with v4.0.407 released Jan 2026 |
| Node.js | 20.6.0+ | Runtime environment | Native .env file support (--env-file flag), required for @remotion/renderer, LTS support through April 2026 |
| TypeScript | 5.x | Type system | First-class support across entire stack (Remotion, Fastify, Drizzle, Zod), reduces runtime errors, enables better tooling |
| BullMQ | 5.66.5+ | Job queue system | Redis-based, proven for video rendering workloads, handles 100s renders/day easily, supports retries/priorities/concurrency, sandboxed processors for isolation |
| PostgreSQL | 16+ | Relational database | Superior for job state management with SKIP LOCKED, ACID compliance, complex queries, better concurrency than MySQL for write-heavy workloads |
| Redis | 7.x | Queue backing store | Required for BullMQ, noeviction policy critical for queue integrity, AOF persistence for durability, managed services available (ElastiCache, etc) |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Fastify | 5.7.1+ | API framework | 4.5x faster than Express, native TypeScript support, built-in schema validation, low overhead for high-throughput rendering APIs |
| Drizzle ORM | 0.45.1+ | Database ORM | Code-first TypeScript approach, 7kb minified, zero runtime overhead, excellent for serverless/workers, superior DX to Prisma for this use case |
| Zod | 4.3.5+ | Schema validation | TypeScript-first with automatic type inference, validates job payloads, composable schemas, zero dependencies (lighter than Joi) |
| @aws-sdk/client-s3 | 3.x | S3 client | Modular AWS SDK v3, works with MinIO/S3-compatible storage, TypeScript native, tree-shakeable, required for asset storage |
| Pino | 9.x | Structured logging | 5x faster than Winston, JSON structured logs, worker thread transports, minimal overhead critical for render workers |
| @remotion/gif | Latest | GIF support | Official Remotion plugin, syncs with useCurrentFrame(), required for GIF assets in videos |
| @remotion/lottie | Latest | Lottie animations | Official Remotion plugin, After Effects export support, direction control, required for animation assets |
| @remotion/captions | Latest | Caption rendering | Official Remotion plugin, SRT/VTT support, required for subtitle/caption features |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| tsx | TypeScript execution | Replaces ts-node, faster, simpler for development and scripts |
| drizzle-kit | Schema migrations | Generate SQL migrations from TypeScript definitions, manual application for control |
| pino-pretty | Dev log formatting | Human-readable logs in development, NEVER use in production (defeats Pino performance) |
| @types/node | Node.js types | Required for TypeScript, match Node.js version |

## Installation

```bash
# Core rendering
npm install remotion @remotion/renderer @remotion/gif @remotion/lottie @remotion/captions

# API & validation
npm install fastify@5 zod@4

# Database & queue
npm install drizzle-orm@0.45 postgres bullmq@5 ioredis

# S3 storage (works with MinIO)
npm install @aws-sdk/client-s3

# Logging
npm install pino@9

# Dev dependencies
npm install -D typescript@5 tsx drizzle-kit @types/node pino-pretty
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| BullMQ | Celery (Python) | Never for this project - ClipFarm is TypeScript-only by constraint |
| PostgreSQL | MySQL | If you need read-heavy workload optimization, but PostgreSQL is superior for job queue state (SKIP LOCKED) |
| Fastify | Express | If you need maximum ecosystem compatibility or existing Express codebase, but Fastify is 4.5x faster with native TypeScript |
| Drizzle ORM | Prisma | If you prefer schema-first with code generation and visual tools, but Drizzle has better performance and serverless optimization |
| Zod | Joi | If you need extensive built-in validators and don't prioritize TypeScript, but Zod has superior type inference |
| @aws-sdk/client-s3 | MinIO SDK | MinIO SDK works but AWS SDK is more universal, smaller (with tree-shaking), and works with MinIO via S3 compatibility |
| Self-hosted workers | Remotion Lambda | If you can accept AWS lock-in and higher cost, Lambda enables 200-function parallelism per render (fastest option) |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| dotenv package | Node.js 20.6+ has native --env-file support, dotenv adds unnecessary dependency | Native Node.js --env-file flag for development, secrets manager (Vault, AWS Secrets) for production |
| Express.js | 4.5x slower than Fastify, requires manual TypeScript setup, no built-in validation | Fastify 5.x with native TypeScript |
| Joi validation | JavaScript-first, no automatic TypeScript type inference, larger bundle | Zod 4.x for TypeScript-first projects |
| Prisma ORM | Heavier (code generation step), slower queries, not optimized for serverless | Drizzle ORM for performance and TypeScript-native DX |
| AWS SDK v2 | Entering maintenance mode Sept 2024, end-of-support Sept 2025 | AWS SDK v3 (@aws-sdk/client-s3) |
| Winston logger | 5x slower than Pino, synchronous overhead blocks event loop | Pino 9.x with worker thread transports |
| Remotion Lambda | AWS lock-in, requires company license (3+ people), higher complexity | Self-hosted workers with BullMQ for infrastructure independence |

## Stack Patterns by Variant

**If deploying to AWS with budget for Lambda:**
- Use Remotion Lambda (@remotion/lambda) for distributed rendering
- Renders 200 parallel Lambda functions per video (fastest option)
- Trade-off: AWS lock-in, requires Remotion company license, higher cost

**If self-hosting or cloud-agnostic:**
- Use @remotion/renderer with BullMQ workers
- Docker containers with render workers, scale horizontally
- Trade-off: Slower than Lambda (sequential or limited parallelism), but infrastructure-agnostic

**If targeting 100s renders/day (ClipFarm scale):**
- Self-hosted workers are cost-effective and sufficient
- BullMQ handles concurrency, BullMQ sandboxed processors isolate render jobs
- Scale workers horizontally as needed

**If targeting 1000s renders/day:**
- Consider Remotion Lambda for parallelism
- Or scale self-hosted workers aggressively (10-20+ workers)
- Monitor queue depth, adjust worker count dynamically

## Architecture Decisions

### Job Queue: BullMQ + Redis

**Why BullMQ:**
- Proven for video rendering workloads (found in production video transcoding systems)
- Redis-backed for reliability and horizontal scaling
- Sandboxed processors (spawn separate process per job) prevent memory leaks
- Retry logic with exponential backoff built-in
- Job progress tracking, priority queues, delayed jobs

**Configuration for production:**
- Redis `maxmemory-policy: noeviction` (critical for queue integrity)
- AOF persistence enabled (1 second write interval)
- Worker `maxRetriesPerRequest: null` (required for blocking commands)
- Keep last 1000 completed jobs (24 hours), 5000 failed jobs (7 days)

### Database: PostgreSQL + Drizzle

**Why PostgreSQL:**
- `SKIP LOCKED` feature essential for concurrent job processing
- Superior write concurrency for job state updates
- ACID compliance for transactional guarantees
- Better support for complex queries (job history, analytics)

**Why Drizzle over Prisma:**
- Code-first matches TypeScript workflow (no separate schema file)
- No code generation step (faster feedback loop)
- 7kb minified vs Prisma's heavier client
- Better performance (compiles to SQL with minimal overhead)
- Superior for serverless/worker environments

**Connection pooling:**
- Use `pg.Pool` with max 20 connections
- Configure `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 2000`
- One pool instance per application, reuse across requests

### API Framework: Fastify

**Why Fastify:**
- 4.5x faster than Express (45K req/s vs 10K req/s in benchmarks)
- Native TypeScript support (no @types/express setup needed)
- Built-in schema validation (integrates with Zod)
- Low latency routing (sub-millisecond)
- Future-proof (Express is legacy, Fastify is modern standard for 2025+)

### Storage: S3-Compatible (AWS S3 or MinIO)

**Why S3-compatible:**
- Industry standard for video/media storage
- Scalable, durable, cost-effective
- MinIO provides self-hosted S3 compatibility
- @aws-sdk/client-s3 works with both AWS S3 and MinIO

**Architecture:**
- Store source assets (images, audio, video) in S3
- Store rendered videos in S3
- Use presigned URLs for time-limited access
- Lifecycle policies for automatic cleanup

### Worker Orchestration: Docker + BullMQ

**Why Docker workers:**
- Isolate render environment (FFmpeg, Chrome, dependencies)
- Horizontal scaling (add more containers)
- Version-safe (each worker uses specific Remotion version)
- Self-hosted or cloud (Render, Fly.io, ECS, GKE)

**Architecture:**
- API service (Fastify) receives render requests, enqueues jobs
- Worker service (BullMQ worker) processes jobs, calls @remotion/renderer
- Workers scale independently from API
- No shared state (queue and DB are shared, workers are stateless)

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| Remotion 4.0.407 | Node.js 18+ | Node.js 20.6+ recommended for native .env support |
| BullMQ 5.66.5 | Redis 6.2+ | Requires Redis Streams (added in Redis 5.0) |
| Drizzle ORM 0.45.1 | PostgreSQL 14+ | PostgreSQL 16+ recommended for latest features |
| Fastify 5.7.1 | Node.js 20+ | Fastify 5.x targets Node.js v20 and above |
| AWS SDK v3 | Node.js 18+ | End-of-support schedule follows Node.js releases |
| Zod 4.3.5 | TypeScript 5.x | Zod 4 requires TypeScript 5+ for type inference improvements |

## Scale Targets

**100s renders/day (ClipFarm target):**
- 2-4 worker containers (2-4 concurrent renders)
- PostgreSQL single instance (RDS or self-hosted)
- Redis single instance (ElastiCache or self-hosted)
- S3 or MinIO for storage
- Estimated cost: $50-150/month (self-hosted) or $200-400/month (managed services)

**1000s renders/day:**
- 10-20 worker containers
- PostgreSQL read replicas for analytics queries
- Redis cluster or managed service with higher throughput
- CDN for rendered video delivery
- Consider Remotion Lambda for burst capacity

## Production Checklist

**Environment:**
- [ ] Node.js 20.6.0+ installed
- [ ] Redis 7.x with `maxmemory-policy: noeviction`
- [ ] PostgreSQL 16+ with connection pooling configured
- [ ] S3 or MinIO configured with lifecycle policies

**Configuration:**
- [ ] Secrets in environment variables (not .env files)
- [ ] BullMQ retry limits set (default: 3 attempts)
- [ ] Pino logger configured (JSON in production, pino-pretty only in dev)
- [ ] Database connection pool sized correctly
- [ ] Redis AOF persistence enabled

**Monitoring:**
- [ ] BullMQ queue depth metrics
- [ ] Worker success/failure rates
- [ ] Render duration p50/p95/p99
- [ ] PostgreSQL connection pool exhaustion
- [ ] Redis memory usage

**Security:**
- [ ] S3 bucket policies restrict access
- [ ] Database credentials in secrets manager
- [ ] API authentication/authorization implemented
- [ ] Rate limiting on render endpoints
- [ ] BullMQ job data does NOT contain sensitive info

## Sources

**HIGH confidence (official docs verified):**
- [Remotion GitHub](https://github.com/remotion-dev/remotion) - v4.0.407 current version
- [BullMQ Changelog](https://docs.bullmq.io/changelog) - v5.66.5 released Jan 2026
- [Fastify Releases](https://github.com/fastify/fastify/releases) - v5.7.1 current version
- [Drizzle ORM Releases](https://github.com/drizzle-team/drizzle-orm/releases) - v0.45.1 current
- [Zod npm](https://www.npmjs.com/package/zod) - v4.3.5 current

**MEDIUM confidence (verified with multiple sources):**
- [BullMQ Production Guide](https://docs.bullmq.io/guide/going-to-production) - Redis configuration
- [Fastify vs Express Comparison](https://betterstack.com/community/guides/scaling-nodejs/fastify-express/) - Performance benchmarks
- [Drizzle vs Prisma Analysis](https://betterstack.com/community/guides/scaling-nodejs/drizzle-vs-prisma/) - ORM comparison
- [Zod vs Joi Comparison](https://betterstack.com/community/guides/scaling-nodejs/joi-vs-zod/) - Validation library comparison
- [Remotion Production Checklist](https://www.remotion.dev/docs/lambda/checklist) - Scale considerations

**LOW confidence (single source, needs validation):**
- WebSearch results for "100s renders/day" scale estimates - no authoritative source found, extrapolated from general BullMQ capacity

---
*Stack research for: ClipFarm - Remotion-based automated video rendering platform*
*Researched: 2026-01-21*
*Target scale: 100s renders/day, TypeScript-only, infrastructure-agnostic*
