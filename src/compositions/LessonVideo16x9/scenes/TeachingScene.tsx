import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate } from 'remotion';
import { z } from 'zod';
import { teachingSceneSchema } from '../../../shared/schemas';
import {
  TextBlock,
  ImageBlock,
  VideoBlock,
  AudioBlock,
  GifBlock,
  LottieBlock,
} from '../../../shared/components';
import { SceneBackground, TitleZone, ContentZone } from '../components/Layout';

type TeachingSceneType = z.infer<typeof teachingSceneSchema>;

interface TeachingSceneProps {
  scene: TeachingSceneType;
  fps: number;
}

/**
 * Teaching Scene Component
 *
 * Displays topic heading and educational content blocks.
 * Used for main teaching sections with text, images, videos, etc.
 */
export const TeachingScene: React.FC<TeachingSceneProps> = ({ scene, fps }) => {
  const frame = useCurrentFrame();

  // Topic heading animation: slide in from top
  const topicY = interpolate(frame, [0, 20], [-50, 0], {
    extrapolateRight: 'clamp',
  });

  const topicOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
  });

  // Content animation: delayed fade in
  const contentOpacity = interpolate(frame, [15, 35], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      {/* Scene background */}
      <SceneBackground background={scene.background} />

      {/* Topic heading */}
      <TitleZone>
        <div
          style={{
            fontSize: 56,
            fontWeight: 'bold',
            color: '#ffffff',
            textAlign: 'center',
            transform: `translateY(${topicY}px)`,
            opacity: topicOpacity,
            textShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
          }}
        >
          {scene.topic}
        </div>
      </TitleZone>

      {/* Content blocks */}
      <ContentZone
        style={{
          opacity: contentOpacity,
        }}
      >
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
                  fontSize: 36,
                  color: '#e0e0e0',
                  textAlign: 'center',
                  maxWidth: 1600,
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
                  maxWidth: 1400,
                  maxHeight: 700,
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
                  maxWidth: 1400,
                  maxHeight: 700,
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
                  maxWidth: 1400,
                  maxHeight: 700,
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
                  width: 800,
                  height: 600,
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
