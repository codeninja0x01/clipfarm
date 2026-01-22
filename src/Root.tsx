import React from 'react';
import { Composition } from 'remotion';
import { LessonVideo16x9 } from './compositions/LessonVideo16x9';
import { lessonVideoSchema } from './compositions/LessonVideo16x9/schema';
import { calculateMetadata } from './compositions/LessonVideo16x9/metadata';

/**
 * Remotion Root - Template Registry
 *
 * All templates are registered here with version-encoded composition IDs.
 * Version format: {template-name}-v{semver}
 *
 * VERSION IMMUTABILITY:
 * - Once published, a version's composition code should not change
 * - Bug fixes go in patch versions (v1.0.1)
 * - New features go in minor versions (v1.1.0)
 * - Breaking changes go in major versions (v2.0.0)
 *
 * BACKWARD COMPATIBILITY:
 * - Old versions remain registered for existing workflows
 * - Multiple versions can coexist (v1.0.0, v1.1.0, v2.0.0)
 */

// Version constant - update when releasing new template versions
const TEMPLATE_VERSION = '1.0.0';
// Format version for composition ID (periods not allowed by Remotion)
const TEMPLATE_VERSION_ID = TEMPLATE_VERSION.replace(/\./g, '-');

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id={`lesson-video-16x9-v${TEMPLATE_VERSION_ID}`}
        component={LessonVideo16x9}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        schema={lessonVideoSchema}
        calculateMetadata={calculateMetadata}
        defaultProps={{
          templateId: 'lesson-video-16x9',
          version: TEMPLATE_VERSION,
          aspectRatio: '16:9' as const,
          fps: 30,
          globalAudioVolume: 0.3,
          scenes: [
            {
              id: 'intro',
              type: 'intro',
              durationFrames: 150,
              enabled: true,
              title: 'Sample Lesson',
              textBlocks: [],
              imageBlocks: [],
              videoBlocks: [],
              audioBlocks: [],
              gifBlocks: [],
              lottieBlocks: [],
            },
          ],
        }}
      />
    </>
  );
};
