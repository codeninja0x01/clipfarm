import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate, spring } from 'remotion';
import { z } from 'zod';
import { outroSceneSchema } from '../../../shared/schemas';
import {
  TextBlock,
  ImageBlock,
  VideoBlock,
  AudioBlock,
  GifBlock,
  LottieBlock,
} from '../../../shared/components';
import { SceneBackground, TitleZone, ContentZone } from '../components/Layout';

type OutroSceneType = z.infer<typeof outroSceneSchema>;

interface OutroSceneProps {
  scene: OutroSceneType;
  fps: number;
}

/**
 * Outro Scene Component
 *
 * Displays call-to-action and closing content.
 * Template-owned animations for CTA emphasis.
 */
export const OutroScene: React.FC<OutroSceneProps> = ({ scene, fps }) => {
  const frame = useCurrentFrame();

  // CTA animation: pulse effect
  const ctaScale = 1 + Math.sin((frame / fps) * Math.PI * 2) * 0.05; // Subtle pulse

  const ctaOpacity = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });

  // Content blocks animation: fade in
  const contentOpacity = interpolate(frame, [20, 40], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      {/* Scene background */}
      <SceneBackground background={scene.background} />

      {/* Call to Action */}
      {scene.callToAction && (
        <TitleZone>
          <div
            style={{
              fontSize: 56,
              fontWeight: 'bold',
              color: '#ffffff',
              textAlign: 'center',
              transform: `scale(${ctaScale})`,
              opacity: ctaOpacity,
              textShadow: '0 2px 10px rgba(0, 0, 0, 0.4)',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              padding: '20px 60px',
              borderRadius: 16,
              border: '2px solid rgba(255, 255, 255, 0.3)',
            }}
          >
            {scene.callToAction}
          </div>
        </TitleZone>
      )}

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
                  fontSize: 32,
                  color: '#e0e0e0',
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
