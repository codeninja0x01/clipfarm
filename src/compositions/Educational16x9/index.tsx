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

type Educational16x9Props = z.infer<typeof educationalSchema>;

/**
 * Educational 16:9 Template (1920x1080)
 *
 * Horizontal educational video template with template-owned layout and animations.
 * Accepts content via editing instructions, positions and animates content blocks.
 *
 * Template version: 1.0.0
 */
export const Educational16x9: React.FC<Educational16x9Props> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = props;

  // Template-owned animations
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
                  fontSize: 64,
                  fontWeight: 'bold',
                  color: '#ffffff',
                  textAlign: 'center',
                  opacity: titleOpacity,
                }}
              />
            </Sequence>
          ))}
      </TitleZone>

      {/* Main content - center zone */}
      <ContentZone
        style={{
          transform: `scale(${contentScale})`,
        }}
      >
        {/* Text blocks (non-title) */}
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
                  fontSize: 36,
                  color: '#e0e0e0',
                  textAlign: 'center',
                  maxWidth: 1600,
                }}
              />
            </Sequence>
          ))}

        {/* Image blocks */}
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
                  maxWidth: 1400,
                  maxHeight: 700,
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
                  maxWidth: 1400,
                  maxHeight: 700,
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
                  maxWidth: 1400,
                  maxHeight: 700,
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
                  width: 800,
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

      {/* Caption zone - bottom */}
      <CaptionZone>
        {props.captionBlock && props.captionBlock.enabled !== false && (
          <Sequence from={props.captionBlock.startFrame || 0}>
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
          </Sequence>
        )}
      </CaptionZone>
    </LayoutWrapper>
  );
};
