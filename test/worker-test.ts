/**
 * Worker Integration Test
 *
 * Prerequisites:
 * 1. Redis running: docker run -d -p 6379:6379 redis
 * 2. Worker running: npm run worker (in separate terminal)
 *
 * Run:
 *   npm run test:worker
 *
 * Tests:
 * - TEST 1: Basic render job completion
 * - TEST 2: Idempotency (RELIABLE-01) - duplicate submissions
 * - TEST 3: Disabled content blocks (RELIABLE-04)
 */

import { enqueueRenderJob, getJobStatus } from '../src/api/queue/render-queue';
import { v4 as uuidv4 } from 'uuid';
import type { RenderJobData } from '../src/api/queue/types';
import { existsSync } from 'fs';

// Test instruction with valid template from registry
const testInstruction = {
  templateId: 'educational-16x9',
  version: '1.0.0',
  aspectRatio: '16:9' as const,
  contentBlocks: {
    title: {
      type: 'text' as const,
      content: 'Worker Integration Test',
      enabled: true,
    },
    mainContent: {
      type: 'text' as const,
      content: 'Testing the render worker pipeline',
      enabled: true,
    },
  },
  timing: {
    totalDuration: 90,  // 3 seconds at 30fps
  },
};

// Test instruction with DISABLED content block (RELIABLE-04)
const testInstructionWithDisabledBlock = {
  templateId: 'educational-16x9',
  version: '1.0.0',
  aspectRatio: '16:9' as const,
  contentBlocks: {
    title: {
      type: 'text' as const,
      content: 'Disabled Block Test',
      enabled: true,
    },
    mainContent: {
      type: 'text' as const,
      content: 'This block is enabled',
      enabled: true,
    },
    // Disabled block - should not cause render failure
    optionalSection: {
      type: 'text' as const,
      content: 'This content should be skipped',
      enabled: false,
    },
  },
  timing: {
    totalDuration: 90,
  },
};

/**
 * Helper function for polling job status until completion or timeout.
 */
async function waitForJobCompletion(
  jobId: string,
  maxWaitMs: number = 5 * 60 * 1000,
  pollIntervalMs: number = 2000
): Promise<{ success: boolean; status: any; error?: string }> {
  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitMs) {
    const status = await getJobStatus(jobId);
    if (!status) {
      return { success: false, status: null, error: 'Job not found' };
    }

    console.log(`   Status: ${status.status}, Progress: ${status.progress}%`);

    if (status.status === 'completed') {
      return { success: true, status };
    }

    if (status.status === 'failed') {
      return { success: false, status, error: status.error };
    }

    await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
  }

  return { success: false, status: null, error: 'Timeout' };
}

/**
 * Main test function with ALL test cases.
 */
async function testWorkerPipeline() {
  console.log('=== Worker Integration Test ===\n');
  let allPassed = true;

  // TEST 1: Basic render job
  console.log('TEST 1: Basic render job');
  const jobId1 = uuidv4();
  const jobData1: RenderJobData = {
    instruction: testInstruction,
    submittedAt: new Date().toISOString(),
  };

  console.log(`  Enqueueing job ${jobId1}...`);
  await enqueueRenderJob(jobId1, jobData1);
  console.log('  Job enqueued successfully');

  const result1 = await waitForJobCompletion(jobId1);
  if (result1.success) {
    console.log('  PASSED: Job completed');
    if (result1.status?.result?.outputUrl && existsSync(result1.status.result.outputUrl)) {
      console.log(`  Output file exists: ${result1.status.result.outputUrl}`);
    }
  } else {
    console.log(`  FAILED: ${result1.error}`);
    allPassed = false;
  }
  console.log('');

  // TEST 2: Idempotency - same jobId returns existing job (RELIABLE-01)
  console.log('TEST 2: Idempotency (duplicate job submission)');
  const idempotentJobId = uuidv4();
  const idempotentJobData: RenderJobData = {
    instruction: testInstruction,
    submittedAt: new Date().toISOString(),
  };

  console.log(`  First submission of job ${idempotentJobId}...`);
  await enqueueRenderJob(idempotentJobId, idempotentJobData);
  const firstStatus = await getJobStatus(idempotentJobId);

  console.log(`  Second submission of same jobId...`);
  await enqueueRenderJob(idempotentJobId, idempotentJobData);
  const secondStatus = await getJobStatus(idempotentJobId);

  // Should return same job, not create duplicate
  if (firstStatus && secondStatus) {
    console.log('  PASSED: Duplicate submission handled (job exists)');
  } else {
    console.log('  FAILED: Idempotency check failed');
    allPassed = false;
  }
  console.log('');

  // TEST 3: Disabled content blocks (RELIABLE-04)
  console.log('TEST 3: Disabled content blocks');
  const jobId3 = uuidv4();
  const jobData3: RenderJobData = {
    instruction: testInstructionWithDisabledBlock,
    submittedAt: new Date().toISOString(),
  };

  console.log(`  Enqueueing job with disabled block ${jobId3}...`);
  await enqueueRenderJob(jobId3, jobData3);

  const result3 = await waitForJobCompletion(jobId3);
  if (result3.success) {
    console.log('  PASSED: Render completed with disabled block');
  } else {
    console.log(`  FAILED: ${result3.error}`);
    allPassed = false;
  }
  console.log('');

  // Final result
  console.log('=== RESULTS ===');
  if (allPassed) {
    console.log('ALL TESTS PASSED');
    process.exit(0);
  } else {
    console.log('SOME TESTS FAILED');
    process.exit(1);
  }
}

// Run the test
testWorkerPipeline().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
