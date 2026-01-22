import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate, spring } from 'remotion';
import { z } from 'zod';
import { quizSceneSchema } from '../../../shared/schemas';
import {
  TextBlock,
  ImageBlock,
  VideoBlock,
  AudioBlock,
  GifBlock,
  LottieBlock,
} from '../../../shared/components';
import { SceneBackground, TitleZone, ContentZone } from '../components/Layout';

type QuizSceneType = z.infer<typeof quizSceneSchema>;

interface QuizSceneProps {
  scene: QuizSceneType;
  fps: number;
}

/**
 * Quiz Scene Component
 *
 * Displays quiz question and optional multiple choice options.
 * Template-owned animations for question reveal and option entrance.
 */
export const QuizScene: React.FC<QuizSceneProps> = ({ scene, fps }) => {
  const frame = useCurrentFrame();

  // Question animation: scale + fade
  const questionScale = spring({
    frame,
    fps,
    config: { stiffness: 100, damping: 12 },
  });

  const questionOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
  });

  // Options animation: staggered entrance
  const getOptionOpacity = (index: number) => {
    const delay = 30 + index * 8; // Stagger by 8 frames
    return interpolate(frame, [delay, delay + 15], [0, 1], {
      extrapolateRight: 'clamp',
    });
  };

  return (
    <AbsoluteFill>
      {/* Scene background */}
      <SceneBackground background={scene.background} />

      {/* Question */}
      <TitleZone>
        <div
          style={{
            fontSize: 52,
            fontWeight: 'bold',
            color: '#ffffff',
            textAlign: 'center',
            padding: '0 40px',
            transform: `scale(${questionScale})`,
            opacity: questionOpacity,
            textShadow: '0 2px 8px rgba(0, 0, 0, 0.4)',
          }}
        >
          {scene.question}
        </div>
      </TitleZone>

      {/* Multiple choice options */}
      {scene.options && scene.options.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 300,
            left: 0,
            width: 1920,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
            padding: '0 200px',
            zIndex: 10,
          }}
        >
          {scene.options.map((option, index) => (
            <div
              key={index}
              style={{
                width: '100%',
                padding: '20px 30px',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderRadius: 12,
                border: '2px solid rgba(255, 255, 255, 0.3)',
                fontSize: 32,
                color: '#ffffff',
                textAlign: 'center',
                opacity: getOptionOpacity(index),
              }}
            >
              {String.fromCharCode(65 + index)}. {option}
            </div>
          ))}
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
                  maxWidth: 1000,
                  maxHeight: 500,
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
                  maxWidth: 1000,
                  maxHeight: 500,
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
                  maxWidth: 1000,
                  maxHeight: 500,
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
