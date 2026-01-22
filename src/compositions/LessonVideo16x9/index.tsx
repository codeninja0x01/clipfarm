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

      {/* Global captions with styling - displayed across all scenes */}
      {props.captions && props.captions.enabled !== false && (
        <Sequence from={props.captions.startFrame || 0}>
          <CaptionZone
            style={{
              // Apply position.yOffset if provided
              ...(props.captions.position?.position === 'top' && {
                top: props.captions.position?.yOffset ?? 80,
                bottom: 'auto',
                height: 'auto',
              }),
              ...(props.captions.position?.position === 'center' && {
                top: '50%',
                transform: 'translateY(-50%)',
                bottom: 'auto',
                height: 'auto',
              }),
              ...(props.captions.position?.position === 'bottom' && {
                bottom: props.captions.position?.yOffset ?? 80,
                top: 'auto',
                height: 'auto',
              }),
              // Apply horizontal padding
              ...(props.captions.position && {
                padding: `20px ${props.captions.position?.xPadding ?? 80}px`,
              }),
            }}
          >
            <CaptionBlock
              content={props.captions.content}
              url={props.captions.url}
              format={props.captions.format}
              enabled={props.captions.enabled}
              startFrame={0}
              style={props.captions.style}
              animation={props.captions.animation}
            />
          </CaptionZone>
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
