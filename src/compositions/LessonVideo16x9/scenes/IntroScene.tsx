import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate, spring } from 'remotion';
import { z } from 'zod';
import { introSceneSchema } from '../../../shared/schemas';
import {
  TextBlock,
  ImageBlock,
  VideoBlock,
  AudioBlock,
  GifBlock,
  LottieBlock,
} from '../../../shared/components';
import { SceneBackground, TitleZone, ContentZone } from '../components/Layout';

type IntroSceneType = z.infer<typeof introSceneSchema>;

interface IntroSceneProps {
  scene: IntroSceneType;
  fps: number;
}

/**
 * Intro Scene Component
 *
 * Displays lesson title and optional subtitle with animated entrance.
 * Template-owned animations for title reveal.
 */
export const IntroScene: React.FC<IntroSceneProps> = ({ scene, fps }) => {
  const frame = useCurrentFrame();

  // Title animation: fade in + scale
  const titleOpacity = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const titleScale = spring({
    frame,
    fps,
    config: { stiffness: 80, damping: 15 },
  });

  // Subtitle animation: delayed fade in
  const subtitleOpacity = interpolate(frame, [30, 60], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      {/* Scene background */}
      <SceneBackground background={scene.background} />

      {/* Title zone */}
      <TitleZone>
        <div
          style={{
            fontSize: 72,
            fontWeight: 'bold',
            color: '#ffffff',
            textAlign: 'center',
            opacity: titleOpacity,
            transform: `scale(${titleScale})`,
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
          }}
        >
          {scene.title}
        </div>
      </TitleZone>

      {/* Subtitle if provided */}
      {scene.subtitle && (
        <div
          style={{
            position: 'absolute',
            top: 200,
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
              color: '#e0e0e0',
              textAlign: 'center',
              opacity: subtitleOpacity,
            }}
          >
            {scene.subtitle}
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
