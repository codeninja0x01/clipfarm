# ClipFarm End-to-End Testing Guide

Complete walkthrough for testing the ClipFarm video rendering API, from environment setup to webhook reception.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Environment Setup](#2-environment-setup)
3. [Starting Services](#3-starting-services)
4. [Submit a Render Job](#4-submit-a-render-job)
5. [Poll Job Status](#5-poll-job-status)
6. [n8n HTTP Node Configuration](#6-n8n-http-node-configuration)
7. [Webhook Callbacks](#7-webhook-callbacks)
8. [Troubleshooting](#8-troubleshooting)
9. [Available Templates](#9-available-templates)
10. [API Reference](#10-api-reference)

---

## 1. Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** - [Download here](https://nodejs.org/)
- **Docker** - For running Redis locally ([Install Docker](https://docs.docker.com/get-docker/))
- **Google Cloud CLI (gcloud)** - For GCS authentication ([Install gcloud](https://cloud.google.com/sdk/docs/install))
- **Google Cloud Storage bucket** - For video storage
- **n8n** (optional) - For workflow automation ([Install n8n](https://docs.n8n.io/hosting/installation/))

**Note:** ClipFarm requires Redis for job queueing and Google Cloud Storage for video hosting.

---

## 2. Environment Setup

ClipFarm uses environment variables for configuration. Create a `.env` file in the project root with the following variables:

### Required Environment Variables

```bash
# Redis Configuration (required for API and Worker)
REDIS_HOST=localhost
REDIS_PORT=6379

# Google Cloud Storage (required for Worker)
GCS_BUCKET_NAME=your-bucket-name

# Webhook Authentication (required for Worker)
WEBHOOK_BEARER_TOKEN=your-secret-token-here
```

### Optional Environment Variables

```bash
# API Server Configuration
PORT=3000                          # API server port (default: 3000)
HOST=0.0.0.0                       # API server host (default: 0.0.0.0)
LOG_LEVEL=info                     # Logging level: debug, info, warn, error

# Worker Configuration
WORKER_CONCURRENCY=2               # Number of concurrent render jobs (default: 2)
RENDER_TIMEOUT_MS=300000           # Render timeout in milliseconds (default: 300000 = 5 minutes)
RENDER_OUTPUT_DIR=/tmp             # Directory for temporary render files (default: /tmp)

# Validation Limits
MAX_DURATION_FRAMES=18000          # Max video duration in frames (default: 18000 = 10 minutes at 30fps)
MAX_BLOCK_DURATION_FRAMES=9000     # Max block duration in frames (default: 9000 = 5 minutes at 30fps)

# Cleanup Configuration
CLEANUP_MAX_AGE_HOURS=48           # Age threshold for temp file cleanup (default: 48 hours)
```

### Example `.env` File

```bash
# Copy this to .env and fill in your values

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Google Cloud Storage
GCS_BUCKET_NAME=my-clipfarm-videos

# Webhook Security
WEBHOOK_BEARER_TOKEN=sk_live_abc123xyz789secrettoken

# Optional: Worker Configuration
WORKER_CONCURRENCY=2
RENDER_TIMEOUT_MS=300000
```

### Google Cloud Authentication

ClipFarm uses Application Default Credentials (ADC) for GCS authentication.

**For local development:**

```bash
# Authenticate with your Google Cloud account
gcloud auth application-default login

# Set your project
gcloud config set project YOUR_PROJECT_ID
```

**For production:**

Set the `GOOGLE_APPLICATION_CREDENTIALS` environment variable to point to your service account key:

```bash
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json
```

---

## 3. Starting Services

ClipFarm requires three services running simultaneously:

1. **Redis** - Job queue and status storage
2. **API Server** - REST API for job submission and status queries
3. **Worker** - Processes render jobs and uploads videos

### Terminal 1: Start Redis

```bash
docker run -d -p 6379:6379 redis
```

Verify Redis is running:

```bash
docker ps
# Should show redis container running on port 6379
```

### Terminal 2: Install Dependencies and Start API Server

```bash
# Install dependencies (first time only)
npm install

# Start the API server
npm run api

# Or use development mode with auto-reload:
# npm run api:dev
```

Expected output:

```
Server listening at http://0.0.0.0:3000
```

The API server handles:
- Job submission (`POST /api/v1/render`)
- Job status queries (`GET /api/v1/jobs/:id`)
- Job listing (`GET /api/v1/jobs`)
- Health checks (`GET /health`)

### Terminal 3: Start Worker

```bash
# Start the worker process
npm run worker
```

Expected output:

```
[Worker] Starting render worker...
[Worker] Redis: localhost:6379
[Worker] Concurrency: 2
[Worker] GCS Bucket: your-bucket-name
[Cleanup] Cron scheduled: 0 3 * * * (daily at 3 AM)
[Worker] Worker started successfully
```

The worker handles:
- Processing render jobs from the queue
- Uploading completed videos to GCS
- Sending webhook callbacks on completion/failure
- Cleaning up temporary files

**Development mode with hot-reload:**

```bash
npm run worker:dev
```

---

## 4. Submit a Render Job

Submit a render job using `curl` or any HTTP client.

### Basic Request

```bash
curl -X POST http://localhost:3000/api/v1/render \
  -H "Content-Type: application/json" \
  -d '{
    "templateId": "educational-16x9",
    "version": "1.0.0",
    "fps": 30,
    "textBlocks": [
      {
        "id": "title",
        "text": "Welcome to ClipFarm"
      },
      {
        "id": "subtitle",
        "text": "Automated video generation made simple"
      }
    ]
  }'
```

### Request with Webhook

```bash
curl -X POST http://localhost:3000/api/v1/render \
  -H "Content-Type: application/json" \
  -d '{
    "templateId": "educational-16x9",
    "version": "1.0.0",
    "fps": 30,
    "webhookUrl": "https://your-webhook.example.com/callback",
    "textBlocks": [
      {
        "id": "title",
        "text": "My First Video",
        "enabled": true
      }
    ],
    "imageBlocks": [
      {
        "id": "logo",
        "url": "https://example.com/logo.png",
        "enabled": true
      }
    ]
  }'
```

### Expected Response (202 Accepted)

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "waiting",
  "statusUrl": "/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000",
  "message": "Job queued successfully"
}
```

**Response Fields:**
- `jobId` - Unique identifier for tracking the job (UUID v4)
- `status` - Initial status (always "waiting")
- `statusUrl` - Endpoint to poll for job status
- `message` - Confirmation message

**Important:** Save the `jobId` for polling job status.

---

## 5. Poll Job Status

Use the `jobId` from the submission response to poll job status.

### Basic Status Query

```bash
curl http://localhost:3000/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000
```

### Job Status Values

| Status | Description | Next Action |
|--------|-------------|-------------|
| `waiting` | Job queued, waiting for worker | Keep polling |
| `active` | Worker is processing the render | Keep polling |
| `completed` | Video rendered and uploaded successfully | Download video from `videoUrl` |
| `failed` | Job failed due to error | Check `error` field |

### Waiting/Active Job Response (200 OK)

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "active",
  "progress": 45,
  "createdAt": "2026-01-22T12:00:00Z",
  "processedAt": "2026-01-22T12:00:10Z",
  "finishedAt": null,
  "attemptsMade": 0,
  "request": {
    "templateId": "educational-16x9",
    "version": "1.0.0"
  },
  "result": null,
  "error": null
}
```

**Headers:**
- `Retry-After: 5` - Suggested polling interval (5 seconds)

### Completed Job Response (200 OK)

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "progress": 100,
  "createdAt": "2026-01-22T12:00:00Z",
  "processedAt": "2026-01-22T12:00:10Z",
  "finishedAt": "2026-01-22T12:02:30Z",
  "attemptsMade": 0,
  "request": {
    "templateId": "educational-16x9",
    "version": "1.0.0"
  },
  "result": {
    "outputUrl": "https://storage.googleapis.com/your-bucket/videos/educational-16x9/1.0.0/550e8400-e29b-41d4-a716-446655440000_educational-16x9_1.0.0.mp4",
    "renderDurationMs": 125000,
    "completedAt": "2026-01-22T12:02:30Z"
  },
  "error": null
}
```

### Failed Job Response (200 OK)

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "failed",
  "progress": 0,
  "createdAt": "2026-01-22T12:00:00Z",
  "processedAt": "2026-01-22T12:00:10Z",
  "finishedAt": "2026-01-22T12:01:15Z",
  "attemptsMade": 1,
  "request": {
    "templateId": "educational-16x9",
    "version": "1.0.0"
  },
  "result": null,
  "error": "Render failed: Invalid composition ID"
}
```

### Polling Loop Example (Bash)

```bash
#!/bin/bash

JOB_ID="550e8400-e29b-41d4-a716-446655440000"
MAX_WAIT=300  # 5 minutes
POLL_INTERVAL=5  # 5 seconds

elapsed=0
while [ $elapsed -lt $MAX_WAIT ]; do
  response=$(curl -s http://localhost:3000/api/v1/jobs/$JOB_ID)
  status=$(echo $response | grep -o '"status":"[^"]*"' | cut -d'"' -f4)

  echo "Status: $status"

  if [ "$status" = "completed" ]; then
    echo "Job completed!"
    echo $response | grep -o '"outputUrl":"[^"]*"'
    exit 0
  fi

  if [ "$status" = "failed" ]; then
    echo "Job failed!"
    echo $response | grep -o '"error":"[^"]*"'
    exit 1
  fi

  sleep $POLL_INTERVAL
  elapsed=$((elapsed + POLL_INTERVAL))
done

echo "Timeout: Job did not complete in time"
exit 1
```

---

## 6. n8n HTTP Node Configuration

Use n8n to automate ClipFarm job submission and status polling.

### Workflow Overview

```
[Submit Job] → [Poll Status Loop] → [Process Result]
     ↓              ↓                    ↓
  Save jobId    Wait 5s             Download video
                Check status
```

### Node 1: Submit Render Job

**Node Type:** HTTP Request

**Configuration:**
- **Method:** POST
- **URL:** `http://localhost:3000/api/v1/render`
- **Authentication:** None (or Basic Auth if you add it)
- **Body Type:** JSON
- **JSON Body:**

```json
{
  "templateId": "educational-16x9",
  "version": "1.0.0",
  "fps": 30,
  "webhookUrl": "{{ $env.WEBHOOK_URL }}",
  "textBlocks": [
    {
      "id": "title",
      "text": "{{ $json.title }}",
      "enabled": true
    }
  ]
}
```

**Options:**
- Response Format: JSON
- Ignore SSL Issues: Off

**Output:**

Save the `jobId` to a workflow variable:

```javascript
// Code node after HTTP Request
const jobId = $input.first().json.jobId;
return { jobId };
```

### Node 2: Wait Node

**Node Type:** Wait

**Configuration:**
- **Wait Time:** 5 seconds
- **Resume On:** After time interval

### Node 3: Poll Job Status

**Node Type:** HTTP Request (inside a loop)

**Configuration:**
- **Method:** GET
- **URL:** `http://localhost:3000/api/v1/jobs/{{ $json.jobId }}`
- **Authentication:** None
- **Response Format:** JSON

**Output Expression:**

```javascript
$json.status
```

### Node 4: IF Node - Check Completion

**Node Type:** IF

**Configuration:**
- **Condition:** `{{ $json.status }}` equals `completed`

**True Branch:** Continue to download/process video
**False Branch:** Loop back to Wait node (unless status is `failed`)

### Node 5: IF Node - Check Failure

**Node Type:** IF

**Configuration:**
- **Condition:** `{{ $json.status }}` equals `failed`

**True Branch:** Handle error, send alert
**False Branch:** Loop back to Wait node

### Node 6: Process Completed Video

**Node Type:** HTTP Request or Code

**Configuration:**
- Download video from `{{ $json.result.outputUrl }}`
- Send notification with video link
- Store video metadata in database

### Full n8n Workflow JSON (Import this)

```json
{
  "nodes": [
    {
      "name": "Submit Render Job",
      "type": "n8n-nodes-base.httpRequest",
      "position": [250, 300],
      "parameters": {
        "method": "POST",
        "url": "http://localhost:3000/api/v1/render",
        "jsonParameters": true,
        "bodyParametersJson": "={{ JSON.stringify({\n  templateId: 'educational-16x9',\n  version: '1.0.0',\n  fps: 30,\n  textBlocks: [{ id: 'title', text: $json.title }]\n}) }}"
      }
    },
    {
      "name": "Wait 5 Seconds",
      "type": "n8n-nodes-base.wait",
      "position": [450, 300],
      "parameters": {
        "unit": "seconds",
        "amount": 5
      }
    },
    {
      "name": "Poll Status",
      "type": "n8n-nodes-base.httpRequest",
      "position": [650, 300],
      "parameters": {
        "method": "GET",
        "url": "=http://localhost:3000/api/v1/jobs/{{ $('Submit Render Job').item.json.jobId }}"
      }
    },
    {
      "name": "Check Status",
      "type": "n8n-nodes-base.if",
      "position": [850, 300],
      "parameters": {
        "conditions": {
          "string": [
            {
              "value1": "={{ $json.status }}",
              "operation": "equals",
              "value2": "completed"
            }
          ]
        }
      }
    }
  ]
}
```

---

## 7. Webhook Callbacks

If you provide a `webhookUrl` in the render request, ClipFarm will send a callback when the job completes or fails.

### Webhook Authentication

All webhook requests include an `Authorization` header with the bearer token:

```
Authorization: Bearer your-secret-token-here
```

This token matches the `WEBHOOK_BEARER_TOKEN` environment variable you set earlier.

**Verify the token in your webhook endpoint to ensure requests are authentic.**

### Success Webhook Payload

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "videoUrl": "https://storage.googleapis.com/your-bucket/videos/educational-16x9/1.0.0/550e8400-e29b-41d4-a716-446655440000_educational-16x9_1.0.0.mp4"
}
```

**Fields:**
- `jobId` - The job identifier from submission
- `status` - Always `"completed"` for success webhooks
- `videoUrl` - Public URL to download the rendered video

### Failure Webhook Payload

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "failed",
  "error": "Render failed: Template validation failed - Unknown template"
}
```

**Fields:**
- `jobId` - The job identifier from submission
- `status` - Always `"failed"` for failure webhooks
- `error` - Detailed error message describing what went wrong

### Webhook Retry Behavior

ClipFarm automatically retries failed webhook deliveries:

- **Retry attempts:** 3 retries (4 total delivery attempts)
- **Retry strategy:** Exponential backoff
- **Retry conditions:** Network errors, timeouts, 5xx status codes, 429 rate limits
- **No retry:** 4xx client errors (except 429)

**Example retry timeline:**
1. Initial attempt: Immediate
2. Retry 1: ~2 seconds later
3. Retry 2: ~4 seconds later
4. Retry 3: ~8 seconds later

**If all retries fail:** The failure is logged internally (accessible via worker logs or failure tracking API if implemented).

### Webhook Endpoint Example (Node.js + Express)

```javascript
const express = require('express');
const app = express();

app.use(express.json());

app.post('/webhook/clipfarm', (req, res) => {
  // Verify bearer token
  const authHeader = req.headers.authorization;
  const expectedToken = process.env.WEBHOOK_BEARER_TOKEN;

  if (authHeader !== `Bearer ${expectedToken}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { jobId, status, videoUrl, error } = req.body;

  if (status === 'completed') {
    console.log(`Job ${jobId} completed!`);
    console.log(`Video URL: ${videoUrl}`);
    // Download video, send notification, etc.
  } else if (status === 'failed') {
    console.error(`Job ${jobId} failed: ${error}`);
    // Handle failure, send alert, etc.
  }

  // Respond with 200 to acknowledge receipt
  res.status(200).json({ received: true });
});

app.listen(3001, () => console.log('Webhook server listening on port 3001'));
```

### Webhook Endpoint Example (n8n)

**Node Type:** Webhook

**Configuration:**
- **HTTP Method:** POST
- **Path:** `/webhook/clipfarm`
- **Authentication:** Header Auth
- **Header Name:** `Authorization`
- **Header Value:** `Bearer your-secret-token-here`
- **Response Code:** 200
- **Response Data:** `{ "received": true }`

**Processing:**

Use a Switch node to handle success vs. failure:

```javascript
// Switch node expression
$json.status === 'completed' ? 'success' : 'failure'
```

---

## 8. Troubleshooting

### Common Errors and Solutions

#### 400 Bad Request

**Symptom:**

```json
{
  "error": "Unknown template \"my-template\" version \"1.0.0\". Available templates: educational-16x9@1.0.0, educational-9x16@1.0.0"
}
```

**Cause:** Invalid `templateId` or `version`.

**Solution:**
- Check available templates (see section 9)
- Ensure template ID is exactly `educational-16x9` or `educational-9x16`
- Ensure version is `1.0.0` (semver format)

#### 400 Bad Request - Invalid Schema

**Symptom:**

```json
{
  "error": "Validation failed: textBlocks.0.text: Required"
}
```

**Cause:** Missing required field or invalid data type.

**Solution:**
- Verify all required fields are present (`templateId`, `version`)
- Check that `textBlocks`, `imageBlocks`, etc. have correct structure
- Ensure URLs are valid (start with `http://` or `https://`)

#### 404 Job Not Found

**Symptom:**

```json
{
  "error": "Job 550e8400-e29b-41d4-a716-446655440000 not found"
}
```

**Cause:** Invalid `jobId` or job expired from Redis.

**Solution:**
- Verify the `jobId` is correct (copy-paste from submission response)
- Ensure the `jobId` is a valid UUID format
- Check if Redis is running and accessible

#### Job Stuck in "waiting" Status

**Symptom:** Job status remains `"waiting"` for several minutes.

**Cause:** Worker is not running or not connected to Redis.

**Solution:**
1. Check worker is running: `ps aux | grep render-worker`
2. Check worker logs for errors
3. Verify Redis connection:
   ```bash
   docker exec -it <redis-container> redis-cli PING
   # Should respond: PONG
   ```
4. Restart the worker: `npm run worker`

#### Webhook Not Received

**Symptom:** Job completes but webhook callback never arrives.

**Cause:** Webhook URL unreachable, incorrect bearer token, or delivery failed.

**Solution:**
1. Verify webhook URL is publicly accessible (use ngrok for local testing)
2. Check `WEBHOOK_BEARER_TOKEN` matches between ClipFarm and your endpoint
3. Review worker logs for webhook delivery errors:
   ```
   [Webhook] Failed to deliver to https://... after 4 attempts
   ```
4. Test your webhook endpoint manually:
   ```bash
   curl -X POST https://your-webhook.example.com/callback \
     -H "Authorization: Bearer your-token" \
     -H "Content-Type: application/json" \
     -d '{"jobId":"test","status":"completed","videoUrl":"https://test.com/video.mp4"}'
   ```

#### Render Timeout

**Symptom:**

```json
{
  "error": "Render failed: Timeout exceeded"
}
```

**Cause:** Video render took longer than `RENDER_TIMEOUT_MS`.

**Solution:**
- Increase `RENDER_TIMEOUT_MS` in `.env` (default: 300000 = 5 minutes)
- Reduce video complexity (fewer blocks, shorter duration)
- Check system resources (CPU, memory)

#### GCS Upload Failed

**Symptom:**

```json
{
  "error": "Upload failed: Access denied to bucket"
}
```

**Cause:** Missing GCS credentials or incorrect bucket permissions.

**Solution:**
1. Verify you're authenticated:
   ```bash
   gcloud auth application-default print-access-token
   ```
2. Check bucket exists and you have write permission:
   ```bash
   gsutil ls gs://your-bucket-name
   ```
3. Ensure `GCS_BUCKET_NAME` in `.env` matches your actual bucket name

#### Worker Crashes

**Symptom:** Worker process exits unexpectedly.

**Cause:** Uncaught error, memory issue, or Chromium crash.

**Solution:**
1. Check worker logs for error stack trace
2. Reduce `WORKER_CONCURRENCY` (try `WORKER_CONCURRENCY=1`)
3. Ensure sufficient disk space in `/tmp` or `RENDER_OUTPUT_DIR`
4. Update dependencies: `npm install`

---

## 9. Available Templates

ClipFarm currently supports the following templates:

| Template ID | Version | Aspect Ratio | Description |
|-------------|---------|--------------|-------------|
| `educational-16x9` | `1.0.0` | 16:9 (Landscape) | Educational video template with title, subtitle, content zones |
| `educational-9x16` | `1.0.0` | 9:16 (Portrait) | Educational video template optimized for mobile/social media |

### Template Features

Both templates support:
- **Text blocks** - Titles, subtitles, body text
- **Image blocks** - Static images from URLs
- **Video blocks** - Video clips with volume control
- **Audio blocks** - Background music, voiceovers, sound effects
- **GIF blocks** - Animated GIFs
- **Lottie blocks** - Lottie JSON animations
- **Caption blocks** - SRT/VTT subtitle files

### Content Block IDs (Template-specific)

When submitting text/image blocks, use these semantic IDs:

**Common IDs (both templates):**
- `title` - Main title
- `subtitle` - Secondary title
- `mainContent` - Primary content text
- `logo` - Logo/brand image

**Check template documentation for complete list of supported block IDs.**

### Adding New Templates

To add a new template or version:

1. Create the template in `src/templates/`
2. Register in `src/shared/registry.ts`
3. Add composition to `src/Root.tsx`
4. Restart API server and worker

---

## 10. API Reference

Quick reference for all ClipFarm API endpoints.

### Base URL

```
http://localhost:3000
```

### Endpoints

| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/health` | GET | Health check | No |
| `/api/v1/render` | POST | Submit render job | No |
| `/api/v1/jobs/:id` | GET | Get job status | No |
| `/api/v1/jobs` | GET | List jobs | No |

### POST /api/v1/render

Submit a new render job.

**Request Body:**

```json
{
  "templateId": "string (required)",
  "version": "string (required, semver format)",
  "fps": "number (optional, default: 30)",
  "targetDurationFrames": "number (optional)",
  "webhookUrl": "string (optional, URL)",
  "textBlocks": "array (optional)",
  "imageBlocks": "array (optional)",
  "videoBlocks": "array (optional)",
  "audioBlocks": "array (optional)",
  "gifBlocks": "array (optional)",
  "lottieBlocks": "array (optional)",
  "captionBlock": "object (optional)",
  "metadata": "object (optional)"
}
```

**Response:** 202 Accepted

```json
{
  "jobId": "uuid",
  "status": "waiting",
  "statusUrl": "string",
  "message": "string"
}
```

### GET /api/v1/jobs/:id

Get status of a specific job.

**Path Parameters:**
- `id` - Job ID (UUID)

**Response:** 200 OK

```json
{
  "jobId": "uuid",
  "status": "waiting | active | completed | failed | delayed",
  "progress": "number (0-100)",
  "createdAt": "ISO 8601 timestamp",
  "processedAt": "ISO 8601 timestamp | null",
  "finishedAt": "ISO 8601 timestamp | null",
  "attemptsMade": "number",
  "request": {
    "templateId": "string",
    "version": "string"
  },
  "result": {
    "outputUrl": "string",
    "renderDurationMs": "number",
    "completedAt": "ISO 8601 timestamp"
  } | null,
  "error": "string | null"
}
```

**Headers:**
- `Retry-After: 5` (for waiting/active jobs)

**Error Responses:**
- 400 Bad Request - Invalid UUID format
- 404 Not Found - Job does not exist

### GET /api/v1/jobs

List all jobs (with pagination).

**Query Parameters:**
- `limit` - Number of jobs to return (default: 10, max: 100)
- `status` - Filter by status: waiting, active, completed, failed, delayed (optional)

**Response:** 200 OK

```json
{
  "jobs": [
    {
      "jobId": "uuid",
      "status": "string",
      "createdAt": "ISO 8601 timestamp"
    }
  ],
  "total": "number"
}
```

### GET /health

Health check endpoint.

**Response:** 200 OK

```json
{
  "status": "ok"
}
```

---

## Next Steps

Now that you understand the E2E workflow:

1. **Run the integration tests:**
   ```bash
   npm run test:api     # Test API endpoints
   npm run test:worker  # Test full render pipeline
   ```

2. **Explore template customization:**
   - View template source in `src/templates/`
   - Modify layouts, animations, styling
   - Create new template versions

3. **Set up production deployment:**
   - Deploy API server to cloud platform (GCP, AWS, etc.)
   - Run workers as background jobs or containers
   - Configure Redis for production (persistent storage)
   - Set up monitoring and logging

4. **Integrate with your orchestrator:**
   - n8n workflows
   - Zapier integrations
   - Custom applications via REST API

---

## Support

For issues or questions:

- Check the [Troubleshooting section](#8-troubleshooting)
- Review worker logs for detailed error messages
- Verify environment variables are set correctly
- Ensure all services (Redis, API, Worker) are running

---

**Last Updated:** 2026-01-22
**ClipFarm Version:** 1.0.0
