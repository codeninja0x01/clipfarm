import React from 'react';
import { z } from 'zod';
import { Sequence, useCurrentFrame, interpolate, spring } from 'remotion';
import {
  TextBlock,
  ImageBlock,
  VideoBlock,
  AudioBlock,
  GifBlock,
  LottieBlock,
  CaptionBlock,
} from '../../shared/components';
import { educationalSchema } from './schema';
import {
  LayoutWrapper,
  TitleZone,
  ContentZone,
  CaptionZone,
} from './components/Layout';

type Educational9x16Props = z.infer<typeof educationalSchema>;

/**
 * Educational 9:16 Template (1080x1920)
 *
 * Vertical educational video template optimized for mobile/social media.
 * Accepts content via editing instructions, positions and animates content blocks.
 *
 * Template version: 1.0.0
 */
export const Educational9x16: React.FC<Educational9x16Props> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = props;

  // Template-owned animations (same timing as 16:9)
  const titleOpacity = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const contentScale = spring({
    frame: frame - 15, // Slight delay after title
    fps,
    config: { stiffness: 100, damping: 10 },
  });

  return (
    <LayoutWrapper>
      {/* Title section - top zone */}
      <TitleZone>
        {props.textBlocks
          .filter((block) => block.enabled !== false && block.id === 'title')
          .map((block) => (
            <Sequence
              key={block.id}
              from={block.startFrame || 0}
              durationInFrames={block.durationFrames}
            >
              <TextBlock
                {...block}
                style={{
                  fontSize: 56,
                  fontWeight: 'bold',
                  color: '#ffffff',
                  textAlign: 'center',
                  opacity: titleOpacity,
                }}
              />
            </Sequence>
          ))}
      </TitleZone>

      {/* Main content - center zone (vertical stack) */}
      <ContentZone
        style={{
          transform: `scale(${contentScale})`,
        }}
      >
        {/* Text blocks (non-title) - larger text for mobile */}
        {props.textBlocks
          .filter((block) => block.enabled !== false && block.id !== 'title')
          .map((block) => (
            <Sequence
              key={block.id}
              from={block.startFrame || 0}
              durationInFrames={block.durationFrames}
            >
              <TextBlock
                {...block}
                style={{
                  fontSize: 42,
                  color: '#e0e0e0',
                  textAlign: 'center',
                  maxWidth: 1000,
                }}
              />
            </Sequence>
          ))}

        {/* Image blocks - optimized for vertical */}
        {props.imageBlocks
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
                  maxHeight: 1000,
                  objectFit: 'contain',
                }}
              />
            </Sequence>
          ))}

        {/* Video blocks */}
        {props.videoBlocks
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
                  maxHeight: 1000,
                  objectFit: 'contain',
                }}
              />
            </Sequence>
          ))}

        {/* GIF blocks */}
        {props.gifBlocks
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
                  maxHeight: 1000,
                }}
              />
            </Sequence>
          ))}

        {/* Lottie blocks */}
        {props.lottieBlocks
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
                  height: 600,
                }}
              />
            </Sequence>
          ))}
      </ContentZone>

      {/* Audio blocks - invisible but present */}
      {props.audioBlocks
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

      {/* Caption zone - bottom (larger for mobile readability) */}
      <CaptionZone>
        {props.captionBlock && props.captionBlock.enabled !== false && (
          <Sequence from={props.captionBlock.startFrame || 0}>
            <CaptionBlock
              {...props.captionBlock}
              style={{
                fontSize: 38,
                color: '#ffffff',
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                padding: '15px 25px',
                borderRadius: 8,
                textAlign: 'center',
              }}
            />
          </Sequence>
        )}
      </CaptionZone>
    </LayoutWrapper>
  );
};
