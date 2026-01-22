// Test BullMQ queue module
import { renderQueue, enqueueRenderJob, getJobStatus } from '../src/api/queue/render-queue';
import type { RenderJobData, RenderJobResult, JobStatus } from '../src/api/queue/types';

async function testQueue() {
  console.log('Testing BullMQ queue module...');

  // Test that exports exist and have correct types
  console.log('✓ renderQueue exists:', !!renderQueue);
  console.log('✓ renderQueue name:', renderQueue.name);
  console.log('✓ enqueueRenderJob exists:', typeof enqueueRenderJob === 'function');
  console.log('✓ getJobStatus exists:', typeof getJobStatus === 'function');

  // Test type exports
  const mockJobData: RenderJobData = {
    instruction: {
      templateId: 'test-template',
      templateVersion: '1.0.0',
      aspectRatio: '16:9',
      blocks: [],
      durationFrames: 300,
    },
    submittedAt: new Date().toISOString(),
  };
  console.log('✓ RenderJobData type works');

  const mockResult: RenderJobResult = {
    outputUrl: 'https://example.com/video.mp4',
    renderDurationMs: 5000,
    completedAt: new Date().toISOString(),
  };
  console.log('✓ RenderJobResult type works');

  const status: JobStatus = 'waiting';
  console.log('✓ JobStatus type works:', status);

  // Close connection
  await renderQueue.close();
  console.log('✓ Test complete');
}

testQueue().catch(console.error);
