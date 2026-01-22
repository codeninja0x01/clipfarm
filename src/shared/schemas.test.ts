// src/shared/schemas.test.ts
import {
  validateEditingInstruction,
  unifiedEditingInstructionSchema,
  editingInstructionSchema,
  sceneBasedEditingInstructionSchema,
} from './schemas';

/**
 * Schema Validation Tests
 *
 * Tests both block-based and scene-based editing instruction schemas.
 * Ensures unified schema accepts both formats and rejects invalid payloads.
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

  // Test 2: Scene-based payload passes validation
  {
    const sceneBasedPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [
        {
          id: 'intro-1',
          type: 'intro' as const,
          enabled: true,
          durationFrames: 150,
          title: 'Test Lesson',
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      audioBlocks: [],
    };

    const result = validateEditingInstruction(sceneBasedPayload);
    if (result.success) {
      console.log('✓ Scene-based payload passes validation');
      passed++;
    } else {
      console.log('✗ Scene-based payload failed:', result.error);
      failed++;
    }
  }

  // Test 3: Scene-based with multiple scenes
  {
    const multiScenePayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [
        {
          id: 'intro-1',
          type: 'intro' as const,
          enabled: true,
          durationFrames: 150,
          title: 'Test Lesson',
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
        {
          id: 'teaching-1',
          type: 'teaching' as const,
          enabled: true,
          durationFrames: 300,
          topic: 'Introduction to Programming',
          textBlocks: [
            { id: 'explanation', text: 'Programming is writing instructions for computers.' },
          ],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
        {
          id: 'outro-1',
          type: 'outro' as const,
          enabled: true,
          durationFrames: 120,
          callToAction: 'Subscribe for more!',
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      audioBlocks: [
        { id: 'background-music', url: 'https://example.com/music.mp3', volume: 0.3 },
      ],
    };

    const result = validateEditingInstruction(multiScenePayload);
    if (result.success) {
      console.log('✓ Multi-scene payload with global audio passes validation');
      passed++;
    } else {
      console.log('✗ Multi-scene payload failed:', result.error);
      failed++;
    }
  }

  // Test 4: Scene-based with global captions
  {
    const sceneWithCaptionsPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [
        {
          id: 'intro-1',
          type: 'intro' as const,
          enabled: true,
          durationFrames: 150,
          title: 'Test Lesson',
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      audioBlocks: [],
      captionBlock: {
        id: 'captions',
        srtUrl: 'https://example.com/captions.srt',
      },
    };

    const result = validateEditingInstruction(sceneWithCaptionsPayload);
    if (result.success) {
      console.log('✓ Scene-based payload with global captions passes validation');
      passed++;
    } else {
      console.log('✗ Scene-based with captions failed:', result.error);
      failed++;
    }
  }

  // Test 5: Scene-based with different aspect ratio (9:16)
  {
    const verticalScenePayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '9:16' as const,
      fps: 30,
      scenes: [
        {
          id: 'intro-1',
          type: 'intro' as const,
          enabled: true,
          durationFrames: 150,
          title: 'Vertical Video',
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      audioBlocks: [],
    };

    const result = validateEditingInstruction(verticalScenePayload);
    if (result.success) {
      console.log('✓ Scene-based 9:16 payload passes validation');
      passed++;
    } else {
      console.log('✗ Scene-based 9:16 failed:', result.error);
      failed++;
    }
  }

  // Test 6: Scene-based missing aspectRatio should fail
  {
    const invalidPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      // Missing aspectRatio
      fps: 30,
      scenes: [
        {
          id: 'intro-1',
          type: 'intro' as const,
          enabled: true,
          durationFrames: 150,
          title: 'Test Lesson',
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      audioBlocks: [],
    };

    const result = validateEditingInstruction(invalidPayload);
    if (!result.success) {
      console.log('✓ Scene-based without aspectRatio correctly fails');
      passed++;
    } else {
      console.log('✗ Scene-based without aspectRatio should fail but didn\'t');
      console.log('  Result:', JSON.stringify(result, null, 2));
      failed++;
    }
  }

  // Test 7: Scene-based with empty scenes array should fail
  {
    const invalidPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [], // Empty array
      audioBlocks: [],
    };

    const result = validateEditingInstruction(invalidPayload);
    if (!result.success) {
      console.log('✓ Scene-based with empty scenes array correctly fails');
      passed++;
    } else {
      console.log('✗ Scene-based with empty scenes should fail but didn\'t');
      failed++;
    }
  }

  // Test 8: Block-based with extra aspectRatio field should fail (strict mode)
  {
    const invalidPayload = {
      templateId: 'educational-16x9',
      version: '1.0.0',
      aspectRatio: '16:9', // Not allowed in block-based schema
      fps: 30,
      textBlocks: [{ id: 'title', text: 'Test' }],
      imageBlocks: [],
      videoBlocks: [],
      audioBlocks: [],
      gifBlocks: [],
      lottieBlocks: [],
    };

    const result = validateEditingInstruction(invalidPayload);
    if (!result.success && result.error.includes('aspectRatio')) {
      console.log('✓ Block-based with extra aspectRatio correctly fails');
      passed++;
    } else {
      console.log('✗ Block-based with aspectRatio should fail but didn\'t');
      failed++;
    }
  }

  // Test 9: Payload with both scenes and top-level textBlocks should fail
  {
    const invalidPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [
        {
          id: 'intro-1',
          type: 'intro' as const,
          enabled: true,
          durationFrames: 150,
          title: 'Test Lesson',
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      textBlocks: [{ id: 'title', text: 'Invalid' }], // Not allowed with scenes
      audioBlocks: [],
    };

    const result = validateEditingInstruction(invalidPayload);
    if (!result.success) {
      console.log('✓ Mixed scenes and textBlocks correctly fails');
      passed++;
    } else {
      console.log('✗ Mixed format should fail but didn\'t');
      console.log('  Result:', JSON.stringify(result, null, 2));
      failed++;
    }
  }

  // Test 10: Invalid template version should fail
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

  // Test 11: Scene with background color
  {
    const sceneWithBgPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [
        {
          id: 'intro-1',
          type: 'intro' as const,
          enabled: true,
          durationFrames: 150,
          title: 'Test Lesson',
          background: {
            type: 'color' as const,
            value: '#FF5733',
          },
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      audioBlocks: [],
    };

    const result = validateEditingInstruction(sceneWithBgPayload);
    if (result.success) {
      console.log('✓ Scene with color background passes validation');
      passed++;
    } else {
      console.log('✗ Scene with color background failed:', result.error);
      failed++;
    }
  }

  // Test 12: Scene with background image
  {
    const sceneWithImageBgPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [
        {
          id: 'teaching-1',
          type: 'teaching' as const,
          enabled: true,
          durationFrames: 300,
          topic: 'Variables',
          background: {
            type: 'image' as const,
            url: 'https://example.com/bg.jpg',
          },
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      audioBlocks: [],
    };

    const result = validateEditingInstruction(sceneWithImageBgPayload);
    if (result.success) {
      console.log('✓ Scene with image background passes validation');
      passed++;
    } else {
      console.log('✗ Scene with image background failed:', result.error);
      failed++;
    }
  }

  // Test 13: Scene with background video
  {
    const sceneWithVideoBgPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [
        {
          id: 'example-1',
          type: 'example' as const,
          enabled: true,
          durationFrames: 600,
          label: 'Example 1',
          background: {
            type: 'video' as const,
            url: 'https://example.com/bg-video.mp4',
            volume: 0.2,
          },
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      audioBlocks: [],
    };

    const result = validateEditingInstruction(sceneWithVideoBgPayload);
    if (result.success) {
      console.log('✓ Scene with video background passes validation');
      passed++;
    } else {
      console.log('✗ Scene with video background failed:', result.error);
      failed++;
    }
  }

  // Test 14: Scene with content blocks
  {
    const sceneWithContentPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [
        {
          id: 'quiz-1',
          type: 'quiz' as const,
          enabled: true,
          durationFrames: 400,
          question: 'What is 2 + 2?',
          options: ['3', '4', '5', '6'],
          textBlocks: [
            { id: 'hint', text: 'Think carefully!', startFrame: 100, durationFrames: 200 },
          ],
          imageBlocks: [
            { id: 'diagram', url: 'https://example.com/diagram.png', startFrame: 0, durationFrames: 400 },
          ],
          videoBlocks: [],
          audioBlocks: [
            { id: 'question-audio', url: 'https://example.com/q1.mp3', volume: 1.0 },
          ],
          gifBlocks: [
            { id: 'thinking', url: 'https://example.com/thinking.gif', startFrame: 50, durationFrames: 150 },
          ],
          lottieBlocks: [
            { id: 'timer', url: 'https://example.com/timer.json', direction: 'forward' as const },
          ],
        },
      ],
      audioBlocks: [],
    };

    const result = validateEditingInstruction(sceneWithContentPayload);
    if (result.success) {
      console.log('✓ Scene with all content block types passes validation');
      passed++;
    } else {
      console.log('✗ Scene with content blocks failed:', result.error);
      failed++;
    }
  }

  // Test 15: Scene with disabled state
  {
    const sceneDisabledPayload = {
      templateId: 'lesson-video-16x9',
      version: '1.0.0',
      aspectRatio: '16:9' as const,
      fps: 30,
      scenes: [
        {
          id: 'intro-1',
          type: 'intro' as const,
          enabled: true,
          durationFrames: 150,
          title: 'Enabled Scene',
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
        {
          id: 'teaching-1',
          type: 'teaching' as const,
          enabled: false, // Disabled scene
          durationFrames: 300,
          topic: 'Skipped Topic',
          textBlocks: [],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
        },
      ],
      audioBlocks: [],
    };

    const result = validateEditingInstruction(sceneDisabledPayload);
    if (result.success) {
      console.log('✓ Scene with enabled/disabled states passes validation');
      passed++;
    } else {
      console.log('✗ Scene with disabled state failed:', result.error);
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
