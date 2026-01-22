import React from 'react';
import { AbsoluteFill, Sequence, Audio } from 'remotion';
import { z } from 'zod';
import { lessonVideoSchema, Scene } from './schema';
import { CaptionBlock } from '../../shared/components';
import { CaptionZone } from './components/Layout';
import {
  IntroScene,
  TeachingScene,
  QuizScene,
  AnswerScene,
  OutroScene,
} from './scenes';

type LessonVideo16x9Props = z.infer<typeof lessonVideoSchema>;

/**
 * Scene Renderer Component
 *
 * Routes to the appropriate scene component based on scene.type.
 * Uses discriminated union for type-safe scene handling.
 */
const SceneRenderer: React.FC<{ scene: Scene; fps: number }> = ({
  scene,
  fps,
}) => {
  switch (scene.type) {
    case 'intro':
      return <IntroScene scene={scene} fps={fps} />;
    case 'teaching':
      return <TeachingScene scene={scene} fps={fps} />;
    case 'quiz':
      return <QuizScene scene={scene} fps={fps} />;
    case 'answer':
      return <AnswerScene scene={scene} fps={fps} />;
    case 'outro':
      return <OutroScene scene={scene} fps={fps} />;
    case 'example':
      // Reuse teaching scene layout for examples
      // Create a valid teaching scene from example scene
      const exampleAsTeaching = {
        ...scene,
        type: 'teaching' as const,
        topic: scene.label || 'Example',
      };
      return <TeachingScene scene={exampleAsTeaching} fps={fps} />;
    case 'transition':
      // Simple transition scene with just text
      // Create a valid teaching scene from transition scene
      const transitionAsTeaching = {
        ...scene,
        type: 'teaching' as const,
        topic: scene.transitionText || '',
      };
      return <TeachingScene scene={transitionAsTeaching} fps={fps} />;
    default:
      // TypeScript exhaustiveness check - should never reach here
      const _exhaustive: never = scene;
      return null;
  }
};

/**
 * LessonVideo 16:9 Template (1920x1080)
 *
 * Scene-based composition for educational lesson videos.
 * Scenes are rendered sequentially based on array order.
 *
 * Key features:
 * - Dynamic scene ordering (n8n controls which scenes and in what order)
 * - Per-scene backgrounds (color, image, or video)
 * - Independent enable/disable per scene
 * - Global audio and captions across all scenes
 *
 * Template version: 1.0.0
 */
export const LessonVideo16x9: React.FC<LessonVideo16x9Props> = (props) => {
  // Filter enabled scenes and calculate cumulative start frames
  const enabledScenes = props.scenes.filter((s) => s.enabled !== false);

  let currentFrame = 0;
  const sceneTimeline = enabledScenes.map((scene) => {
    const startFrame = currentFrame;
    currentFrame += scene.durationFrames;
    return {
      scene,
      startFrame,
      durationFrames: scene.durationFrames,
    };
  });

  return (
    <AbsoluteFill>
      {/* Render each scene as a Sequence */}
      {sceneTimeline.map(({ scene, startFrame, durationFrames }) => (
        <Sequence
          key={scene.id}
          from={startFrame}
          durationInFrames={durationFrames}
        >
          <SceneRenderer scene={scene} fps={props.fps} />
        </Sequence>
      ))}

      {/* Global audio - plays across all scenes */}
      {props.globalAudioUrl && (
        <Audio
          src={props.globalAudioUrl}
          volume={props.globalAudioVolume}
        />
      )}

      {/* Global captions - displayed across all scenes */}
      {props.captionBlock && props.captionBlock.enabled !== false && (
        <Sequence from={props.captionBlock.startFrame || 0}>
          <CaptionZone>
            <CaptionBlock
              {...props.captionBlock}
              style={{
                fontSize: 32,
                color: '#ffffff',
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                padding: '10px 20px',
                borderRadius: 8,
                textAlign: 'center',
              }}
            />
          </CaptionZone>
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
