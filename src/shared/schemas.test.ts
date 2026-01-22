// src/shared/schemas.test.ts
import {
  validateEditingInstruction,
  unifiedEditingInstructionSchema,
  editingInstructionSchema,
} from './schemas';

/**
 * Schema Validation Tests
 *
 * Tests block-based editing instruction schemas.
 * Ensures validation accepts valid payloads and rejects invalid ones.
 */
async function runTests() {
  console.log('Running schema validation tests...\n');
  let passed = 0;
  let failed = 0;

  // Test 1: Block-based payload passes validation
  {
    const blockBasedPayload = {
      templateId: 'educational-16x9',
      version: '1.0.0',
      fps: 30,
      textBlocks: [
        { id: 'title', text: 'Test Title' },
      ],
      imageBlocks: [],
      videoBlocks: [],
      audioBlocks: [],
      gifBlocks: [],
      lottieBlocks: [],
    };

    const result = validateEditingInstruction(blockBasedPayload);
    if (result.success) {
      console.log('✓ Block-based payload passes validation');
      passed++;
    } else {
      console.log('✗ Block-based payload failed:', result.error);
      failed++;
    }
  }

  // Test 2: Block-based with extra unrecognized field should fail (strict mode)
  {
    const invalidPayload = {
      templateId: 'educational-16x9',
      version: '1.0.0',
      fps: 30,
      textBlocks: [{ id: 'title', text: 'Test' }],
      imageBlocks: [],
      videoBlocks: [],
      audioBlocks: [],
      gifBlocks: [],
      lottieBlocks: [],
      extraField: 'not allowed', // Should fail strict validation
    };

    const result = validateEditingInstruction(invalidPayload);
    if (!result.success) {
      console.log('✓ Block-based with extra field correctly fails');
      passed++;
    } else {
      console.log('✗ Block-based with extra field should fail but didn\'t');
      failed++;
    }
  }

  // Test 3: Invalid template version should fail
  {
    const invalidPayload = {
      templateId: 'educational-16x9',
      version: '99.99.99', // Non-existent version
      fps: 30,
      textBlocks: [],
      imageBlocks: [],
      videoBlocks: [],
      audioBlocks: [],
      gifBlocks: [],
      lottieBlocks: [],
    };

    const result = validateEditingInstruction(invalidPayload);
    if (!result.success && result.error.includes('template')) {
      console.log('✓ Invalid template version correctly fails');
      passed++;
    } else {
      console.log('✗ Invalid template version should fail but didn\'t');
      failed++;
    }
  }

  // Test 4: Block-based with all content types
  {
    const fullPayload = {
      templateId: 'educational-16x9',
      version: '1.0.0',
      fps: 30,
      targetDurationFrames: 600,
      textBlocks: [
        { id: 'title', text: 'Main Title', startFrame: 0, durationFrames: 150 },
        { id: 'subtitle', text: 'Subtitle', startFrame: 150, durationFrames: 150 },
      ],
      imageBlocks: [
        { id: 'logo', url: 'https://example.com/logo.png', startFrame: 0, durationFrames: 600 },
      ],
      videoBlocks: [
        { id: 'background', url: 'https://example.com/bg.mp4', volume: 0.5 },
      ],
      audioBlocks: [
        { id: 'music', url: 'https://example.com/music.mp3', volume: 0.3 },
      ],
      gifBlocks: [
        { id: 'animation', url: 'https://example.com/anim.gif', startFrame: 200, durationFrames: 200 },
      ],
      lottieBlocks: [
        { id: 'icon', url: 'https://example.com/icon.json', direction: 'forward' as const },
      ],
      captionBlock: {
        id: 'captions',
        srtUrl: 'https://example.com/captions.srt',
      },
    };

    const result = validateEditingInstruction(fullPayload);
    if (result.success) {
      console.log('✓ Block-based with all content types passes validation');
      passed++;
    } else {
      console.log('✗ Block-based with all content types failed:', result.error);
      failed++;
    }
  }

  // Results summary
  console.log('\n' + '='.repeat(50));
  console.log(`Tests complete: ${passed} passed, ${failed} failed`);
  console.log('='.repeat(50));

  if (failed > 0) {
    process.exit(1);
  }
}

// Run tests
runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
