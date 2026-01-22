import React from 'react';
import { Composition } from 'remotion';
import { Educational16x9 } from './compositions/Educational16x9';
import { Educational9x16 } from './compositions/Educational9x16';
import { LessonVideo16x9 } from './compositions/LessonVideo16x9';
import { educationalSchema } from './compositions/Educational16x9/schema';
import { lessonVideoSchema } from './compositions/LessonVideo16x9/schema';
import { calculateMetadata as calc16x9 } from './compositions/Educational16x9/metadata';
import { calculateMetadata as calc9x16 } from './compositions/Educational9x16/metadata';
import { calculateMetadata as calcLesson16x9 } from './compositions/LessonVideo16x9/metadata';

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
        id={`educational-16x9-v${TEMPLATE_VERSION_ID}`}
        component={Educational16x9}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        schema={educationalSchema}
        calculateMetadata={calc16x9}
        defaultProps={{
          templateId: 'educational-16x9',
          version: TEMPLATE_VERSION,
          fps: 30,
          textBlocks: [
            {
              id: 'title',
              text: 'Sample Educational Video',
              enabled: true,
            },
          ],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
          captionBlock: undefined,
        }}
      />
      <Composition
        id={`educational-9x16-v${TEMPLATE_VERSION_ID}`}
        component={Educational9x16}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        schema={educationalSchema}
        calculateMetadata={calc9x16}
        defaultProps={{
          templateId: 'educational-9x16',
          version: TEMPLATE_VERSION,
          fps: 30,
          textBlocks: [
            {
              id: 'title',
              text: 'Sample Educational Video',
              enabled: true,
            },
          ],
          imageBlocks: [],
          videoBlocks: [],
          audioBlocks: [],
          gifBlocks: [],
          lottieBlocks: [],
          captionBlock: undefined,
        }}
      />
      <Composition
        id={`lesson-video-16x9-v${TEMPLATE_VERSION_ID}`}
        component={LessonVideo16x9}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        schema={lessonVideoSchema}
        calculateMetadata={calcLesson16x9}
        defaultProps={{
          templateId: 'lesson-video-16x9',
          version: TEMPLATE_VERSION,
          fps: 30,
          globalAudioVolume: 0.3,
          scenes: [
            {
              id: 'intro-1',
              type: 'intro',
              enabled: true,
              durationFrames: 150,
              title: 'Sample Lesson Video',
              subtitle: 'Scene-Based Composition',
              background: { type: 'color', value: '#1a1a2e' },
              textBlocks: [],
              imageBlocks: [],
              videoBlocks: [],
              audioBlocks: [],
              gifBlocks: [],
              lottieBlocks: [],
            },
            {
              id: 'teaching-1',
              type: 'teaching',
              enabled: true,
              durationFrames: 150,
              topic: 'Dynamic Scene Editing',
              background: { type: 'color', value: '#2c3e50' },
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
