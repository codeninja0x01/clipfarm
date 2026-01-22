// src/workers/storage/uploader.ts
import { Storage } from '@google-cloud/storage';

/**
 * GCS bucket name from environment.
 * Must be set before worker starts.
 */
const GCS_BUCKET_NAME = process.env.GCS_BUCKET_NAME;

if (!GCS_BUCKET_NAME) {
  throw new Error(
    'GCS_BUCKET_NAME environment variable is required for storage operations'
  );
}

/**
 * Initialize GCS client with retry configuration.
 * Uses Application Default Credentials (ADC):
 * - Dev: gcloud CLI credentials
 * - Prod: Service account from GOOGLE_APPLICATION_CREDENTIALS or metadata server
 */
const storage = new Storage({
  retryOptions: {
    autoRetry: true,
    maxRetries: 5,
    retryDelayMultiplier: 2,
    totalTimeout: 600, // 10 minutes total
    maxRetryDelay: 64, // Max 64s between retries
  },
});

const bucket = storage.bucket(GCS_BUCKET_NAME);

/**
 * Upload rendered video to Google Cloud Storage with public URL generation.
 *
 * Path structure: videos/{templateId}/{version}/{jobId}_{template}_{version}.mp4
 * This organizes videos by template and version for easy browsing and cleanup.
 *
 * @param localPath - Absolute path to the local video file
 * @param jobId - Unique job identifier
 * @param templateId - Template identifier (e.g., "educational-horizontal")
 * @param version - Semantic version string (e.g., "1.0.0")
 * @returns Public URL to access the uploaded video
 * @throws Error if upload fails after retries (network, permissions, etc.)
 */
export async function uploadVideo(
  localPath: string,
  jobId: string,
  templateId: string,
  version: string
): Promise<string> {
  // Build self-describing filename
  const filename = `${jobId}_${templateId}_${version}.mp4`;

  // Build destination path following template organization structure
  const destination = `videos/${templateId}/${version}/${filename}`;

  console.log(`[Storage] Uploading ${filename} to gs://${GCS_BUCKET_NAME}/${destination}`);

  // Upload file with streaming (handles large videos efficiently)
  await bucket.upload(localPath, {
    destination,
    metadata: {
      contentType: 'video/mp4', // Ensures browser plays video inline instead of downloading
    },
  });

  console.log(`[Storage] Upload complete: ${destination}`);

  // Get file reference and return public URL
  const file = bucket.file(destination);
  return file.publicUrl();
}
