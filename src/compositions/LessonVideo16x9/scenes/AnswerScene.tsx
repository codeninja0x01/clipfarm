import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate, spring } from 'remotion';
import { z } from 'zod';
import { answerSceneSchema } from '../../../shared/schemas';
import {
  TextBlock,
  ImageBlock,
  VideoBlock,
  AudioBlock,
  GifBlock,
  LottieBlock,
} from '../../../shared/components';
import { SceneBackground, TitleZone, ContentZone } from '../components/Layout';

type AnswerSceneType = z.infer<typeof answerSceneSchema>;

interface AnswerSceneProps {
  scene: AnswerSceneType;
  fps: number;
}

/**
 * Answer Scene Component
 *
 * Reveals the correct answer with optional explanation.
 * Template-owned animations for answer reveal.
 */
export const AnswerScene: React.FC<AnswerSceneProps> = ({ scene, fps }) => {
  const frame = useCurrentFrame();

  // "Correct Answer" label animation
  const labelOpacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateRight: 'clamp',
  });

  // Answer animation: pop-in effect
  const answerScale = spring({
    frame: frame - 15,
    fps,
    config: { stiffness: 150, damping: 10 },
  });

  const answerOpacity = interpolate(frame, [15, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });

  // Explanation animation: delayed fade in
  const explanationOpacity = interpolate(frame, [45, 65], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      {/* Scene background */}
      <SceneBackground background={scene.background} />

      {/* "Correct Answer" label */}
      <div
        style={{
          position: 'absolute',
          top: 100,
          left: 0,
          width: 1920,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10,
        }}
      >
        <div
          style={{
            fontSize: 36,
            fontWeight: 'bold',
            color: '#4CAF50',
            textAlign: 'center',
            opacity: labelOpacity,
            textTransform: 'uppercase',
            letterSpacing: 2,
          }}
        >
          Correct Answer
        </div>
      </div>

      {/* Answer */}
      <TitleZone>
        <div
          style={{
            fontSize: 60,
            fontWeight: 'bold',
            color: '#ffffff',
            textAlign: 'center',
            transform: `scale(${answerScale})`,
            opacity: answerOpacity,
            backgroundColor: 'rgba(76, 175, 80, 0.2)',
            borderRadius: 16,
            padding: '20px 40px',
            border: '3px solid #4CAF50',
          }}
        >
          {scene.correctAnswer}
        </div>
      </TitleZone>

      {/* Explanation if provided */}
      {scene.explanation && (
        <div
          style={{
            position: 'absolute',
            top: 280,
            left: 0,
            width: 1920,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 200px',
            zIndex: 10,
          }}
        >
          <div
            style={{
              fontSize: 32,
              color: '#e0e0e0',
              textAlign: 'center',
              opacity: explanationOpacity,
              lineHeight: 1.5,
            }}
          >
            {scene.explanation}
          </div>
        </div>
      )}

      {/* Content blocks */}
      <ContentZone>
        {/* Text blocks */}
        {scene.textBlocks
          .filter((block) => block.enabled !== false)
          .map((block) => (
            <Sequence
              key={block.id}
              from={block.startFrame || 0}
              durationInFrames={block.durationFrames}
            >
              <TextBlock
                {...block}
                style={{
                  fontSize: 32,
                  color: '#ffffff',
                  textAlign: 'center',
                }}
              />
            </Sequence>
          ))}

        {/* Image blocks */}
        {scene.imageBlocks
          .filter((block) => block.enabled !== false)
          .map((block) => (
            <Sequence
              key={block.id}
              from={block.startFrame || 0}
              durationInFrames={block.durationFrames}
            >
              <ImageBlock
                {...block}
                style={{
                  maxWidth: 1200,
                  maxHeight: 600,
                  objectFit: 'contain',
                }}
              />
            </Sequence>
          ))}

        {/* Video blocks */}
        {scene.videoBlocks
          .filter((block) => block.enabled !== false)
          .map((block) => (
            <Sequence
              key={block.id}
              from={block.startFrame || 0}
              durationInFrames={block.durationFrames}
            >
              <VideoBlock
                {...block}
                style={{
                  maxWidth: 1200,
                  maxHeight: 600,
                  objectFit: 'contain',
                }}
              />
            </Sequence>
          ))}

        {/* GIF blocks */}
        {scene.gifBlocks
          .filter((block) => block.enabled !== false)
          .map((block) => (
            <Sequence
              key={block.id}
              from={block.startFrame || 0}
              durationInFrames={block.durationFrames}
            >
              <GifBlock
                {...block}
                style={{
                  maxWidth: 1200,
                  maxHeight: 600,
                }}
              />
            </Sequence>
          ))}

        {/* Lottie blocks */}
        {scene.lottieBlocks
          .filter((block) => block.enabled !== false)
          .map((block) => (
            <Sequence
              key={block.id}
              from={block.startFrame || 0}
              durationInFrames={block.durationFrames}
            >
              <LottieBlock
                {...block}
                style={{
                  width: 600,
                  height: 450,
                }}
              />
            </Sequence>
          ))}
      </ContentZone>

      {/* Audio blocks - invisible but present */}
      {scene.audioBlocks
        .filter((block) => block.enabled !== false)
        .map((block) => (
          <Sequence
            key={block.id}
            from={block.startFrame || 0}
            durationInFrames={block.durationFrames}
          >
            <AudioBlock {...block} />
          </Sequence>
        ))}
    </AbsoluteFill>
  );
};
