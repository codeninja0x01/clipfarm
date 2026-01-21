# Pitfalls Research

**Domain:** Automated Video Rendering Platform (Remotion-based)
**Researched:** 2026-01-21
**Confidence:** HIGH

## Critical Pitfalls

### 1. Worker Memory Exhaustion

**Problem:**
Remotion renders spawn Chromium processes that can consume 1-4GB RAM per render. Without proper cleanup, workers leak memory and crash.

**Warning Signs:**
- Worker processes killed by OOM (Out of Memory)
- Render success rate degrades over time
- Increased swap usage on worker hosts
- Docker containers restarting frequently

**Prevention:**
- Use BullMQ sandboxed processors (spawn separate process per job)
- Set Node.js `--max-old-space-size` limit (e.g., 4096 MB)
- Kill worker process after each render completes
- Monitor worker memory usage with metrics
- Set Docker container memory limits

**Phase to Address:** Phase 4 (Render Workers)

**Implementation:**
```javascript
// BullMQ sandboxed processor
const worker = new Worker('renders', {
  processor: './render-processor.js', // Runs in separate process
  concurrency: 2 // Limit concurrent renders per worker
});

// render-processor.js exits after job completes (memory cleaned up)
```

### 2. Template Breaking Changes Despite Versioning

**Problem:**
Template versions depend on external packages (@remotion/gif, @remotion/lottie). Package updates can break old template versions.

**Warning Signs:**
- Old renders fail after deploying new code
- Different output for same template version + inputs
- Errors about missing dependencies or incompatible APIs

**Prevention:**
- Lock ALL dependency versions in template bundle (npm ci, not npm install)
- Bundle templates with Webpack (include all dependencies)
- Version the entire bundle (not just template code)
- Test old template versions after worker deploys
- Use semantic versioning strictly (major.minor.patch)

**Phase to Address:** Phase 1 (Template System)

**Implementation:**
- Template v1.0.0 bundles Remotion 4.0.407, @remotion/gif 4.0.407
- Template v1.1.0 can use different versions (isolated bundle)
- Workers load specific bundle version per job

### 3. Media URL Accessibility Issues

**Problem:**
Workers fetch media URLs (images, video, audio) at render time. URLs can timeout, require auth, have CORS issues, or be rate-limited.

**Warning Signs:**
- Renders fail with "Failed to fetch" or timeout errors
- Sporadic failures for same inputs
- Errors mentioning CORS, 403 Forbidden, 429 Too Many Requests

**Prevention:**
- Validate URLs are accessible before enqueuing job (preflight check)
- Set aggressive timeouts (10s for images, 30s for video)
- Support presigned URLs (S3, GCS) with auth tokens
- Implement retry with exponential backoff for fetch failures
- Cache frequently-used assets in worker filesystem

**Phase to Address:** Phase 3 (API validation) + Phase 4 (Worker retries)

**Implementation:**
```javascript
// API validation
const response = await fetch(imageUrl, { method: 'HEAD', timeout: 5000 });
if (!response.ok) throw new Error('Media URL not accessible');

// Worker render with retries
const asset = await fetchWithRetry(url, { attempts: 3, timeout: 10000 });
```

### 4. Storage Costs Ballooning with Temp Files

**Problem:**
Remotion generates temp files during render (frames, audio chunks). Without cleanup, S3 storage costs explode.

**Warning Signs:**
- S3 bucket size growing faster than render count
- Unexpected S3 storage bills
- Leftover temp files in S3 with ".tmp" or frame filenames

**Prevention:**
- Clean up temp files immediately after render
- Use separate S3 prefix for temp files (/tmp/)
- S3 lifecycle policy to delete /tmp/ files after 24 hours
- Store only final rendered video in permanent location
- Use local disk for temp files (worker filesystem), not S3

**Phase to Address:** Phase 4 (Render Workers)

**Implementation:**
```javascript
// Render to local tmp directory
const outputPath = await renderMedia({
  composition,
  outputLocation: `/tmp/${jobId}.mp4`,
});

// Upload to S3
await s3.putObject({ Key: `renders/${jobId}.mp4`, Body: fs.createReadStream(outputPath) });

// Clean up local temp file
fs.unlinkSync(outputPath);
```

### 5. Race Conditions in Job State Management

**Problem:**
Multiple workers or webhook retries can update job state concurrently, causing inconsistent state (e.g., job marked completed but failed).

**Warning Signs:**
- Job status doesn't match actual outcome
- Duplicate webhook callbacks
- Database deadlocks or serialization errors
- Job appears "stuck" in processing state

**Prevention:**
- Use PostgreSQL row-level locking (`SELECT ... FOR UPDATE`)
- Use database transactions for state updates
- Implement optimistic locking (version column)
- Make state transitions atomic (single UPDATE query)
- Use BullMQ's built-in idempotency (job ID deduplication)

**Phase to Address:** Phase 2 (Database design) + Phase 4 (Worker state updates)

**Implementation:**
```javascript
// Atomic state update with version check
await db.execute(
  `UPDATE jobs SET status = $1, version = version + 1
   WHERE id = $2 AND version = $3`,
  ['completed', jobId, currentVersion]
);
```

### 6. Webhook Delivery Failures

**Problem:**
n8n endpoints can be down, timeout, or return errors. Without retries, render results are lost.

**Warning Signs:**
- Renders complete but n8n doesn't receive notification
- Manual checks show job completed but webhook never sent
- webhook_failures table accumulating entries

**Prevention:**
- Retry webhook POST with exponential backoff (1s, 2s, 4s, 8s, 16s)
- Persist webhook failures in database for manual review
- Timeout webhook requests after 10s
- Make webhook payloads idempotent (n8n can receive duplicates safely)
- Provide manual retry endpoint for failed webhooks

**Phase to Address:** Phase 5 (Webhook Delivery)

**Implementation:**
```javascript
async function sendWebhook(url, payload, attempts = 0) {
  try {
    await fetch(url, {
      method: 'POST',
      body: JSON.stringify(payload),
      timeout: 10000,
    });
  } catch (error) {
    if (attempts < 5) {
      await sleep(2 ** attempts * 1000); // Exponential backoff
      return sendWebhook(url, payload, attempts + 1);
    }
    await db.insert('webhook_failures', { jobId, url, error });
  }
}
```

### 7. Render Timeouts and Zombie Processes

**Problem:**
Long videos or complex compositions can timeout. Zombie Chromium processes accumulate, exhausting system resources.

**Warning Signs:**
- Renders timeout after 2-5 minutes
- `ps aux | grep chrome` shows dozens of orphaned processes
- Worker CPU at 100% but no active renders
- System runs out of file descriptors or PIDs

**Prevention:**
- Set render timeout (e.g., 10 minutes for educational videos)
- Kill Chromium process if render exceeds timeout
- Use BullMQ job timeout setting (failJobAfter)
- Monitor for orphaned Chrome processes and kill them
- Set Chrome flags: `--disable-dev-shm-usage`, `--no-sandbox`

**Phase to Address:** Phase 4 (Render Workers)

**Implementation:**
```javascript
// BullMQ timeout
const worker = new Worker('renders', {
  processor: './render-processor.js',
  lockDuration: 600000, // 10 minutes max per job
});

// Remotion timeout
await renderMedia({
  composition,
  timeoutInMilliseconds: 600000, // 10 minutes
});
```

### 8. Schema Drift Between API and Templates

**Problem:**
Template expects new editing instruction fields, but API schema hasn't been updated. Or vice versa. Renders fail with "missing field" errors.

**Warning Signs:**
- Renders fail with "undefined" or "missing property" errors
- Template versioning doesn't prevent breakage
- Schema validation passes but template crashes

**Prevention:**
- Store Zod schema with each template version in database
- API validates against specific template version's schema (not generic schema)
- Templates validate inputs defensively (provide defaults for missing fields)
- Use TypeScript strict mode to catch missing fields at compile time
- Version schemas alongside template code

**Phase to Address:** Phase 1 (Template System) + Phase 3 (API validation)

**Implementation:**
```javascript
// Template registers schema with version
const templateV1Schema = z.object({
  title: z.string(),
  images: z.array(z.string().url()),
});

// API loads schema for requested template version
const template = await db.getTemplate(templateId, version);
const schema = template.schema; // Zod schema
schema.parse(requestBody); // Validate against version-specific schema
```

### 9. Chrome Headless Configuration Issues

**Problem:**
Remotion uses Puppeteer/Chrome. Default Chrome settings can cause crashes, hangs, or rendering artifacts on Linux servers.

**Warning Signs:**
- Renders fail with "Browser crashed" or "Page crashed"
- Renders hang indefinitely (no timeout error)
- Visual glitches in rendered videos (wrong colors, missing elements)

**Prevention:**
- Use Docker image with Chrome dependencies installed
- Set Chrome flags: `--no-sandbox`, `--disable-setuid-sandbox`, `--disable-dev-shm-usage`
- Increase `/dev/shm` size in Docker (default 64MB is too small)
- Use Remotion's recommended Chrome flags
- Test renders on Linux production environment (not just Mac dev)

**Phase to Address:** Phase 4 (Render Workers)

**Implementation:**
```javascript
// Remotion config
await renderMedia({
  composition,
  chromiumOptions: {
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  },
});

// Dockerfile
FROM node:20
RUN apt-get update && apt-get install -y \
    chromium \
    fonts-liberation \
    libasound2 \
    libatk-bridge2.0-0 \
    libgbm1 \
    libnss3 \
    libxss1
```

### 10. FFmpeg Configuration Mismatches

**Problem:**
Remotion bundles FFmpeg, but custom FFmpeg builds or missing codecs can cause render failures or quality issues.

**Warning Signs:**
- Renders fail with "Codec not found" or "Unsupported format"
- Output videos have wrong codec, bitrate, or quality
- Audio sync issues in rendered videos

**Prevention:**
- Use Remotion's bundled FFmpeg (don't override)
- Don't install system FFmpeg (conflicts with bundled version)
- Test output video quality on target platform (YouTube, social media)
- Configure codec explicitly (H.264, AAC for compatibility)
- Set bitrate/quality settings per output format

**Phase to Address:** Phase 1 (Template System) + Phase 4 (Render Workers)

**Implementation:**
```javascript
// Use Remotion bundled FFmpeg
await renderMedia({
  composition,
  codec: 'h264', // Explicit codec
  videoBitrate: '8M', // 8 Mbps for 1080p
  audioBitrate: '192k', // 192 kbps AAC
});

// Don't set FFMPEG_PATH or FFPROBE_PATH env vars (use Remotion's)
```

## Operational Pitfalls

### Missing Monitoring

**Problem:** Can't detect issues until users report them.

**Prevention:**
- Track queue depth (alert if > 20 jobs)
- Track render success rate (alert if < 95%)
- Track render duration p95 (alert if > 5 minutes for educational videos)
- Track webhook failure rate (alert if > 5%)
- Track worker memory usage (alert if > 80%)

**Phase to Address:** Phase 4 (Render Workers) + future monitoring phase

### No Render Quality Validation

**Problem:** Renders complete successfully but output video is blank, corrupted, or wrong.

**Prevention:**
- Validate output video exists and has non-zero size
- Check output duration matches expected duration (±10%)
- Optionally: Generate thumbnail and verify it's not blank
- Optionally: Run ffprobe to validate video/audio streams

**Phase to Address:** Phase 4 (Render Workers)

---
*Pitfalls research for: ClipFarm - Remotion-based automated video rendering platform*
*Researched: 2026-01-21*
*Focus: Common mistakes, prevention strategies, Remotion-specific gotchas at 100s renders/day*
