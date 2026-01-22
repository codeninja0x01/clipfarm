import React, { useEffect, useState } from 'react';
import { useCurrentFrame, useVideoConfig, continueRender, delayRender, interpolate } from 'remotion';
import parseSRT from 'parse-srt';
import { CaptionBlock as CaptionBlockType, GlobalCaption, CaptionStyle, CaptionAnimation } from '../types';

interface ParsedCaption {
  id: string;
  start: number; // seconds
  end: number; // seconds
  text: string;
}

// Support both old CaptionBlock props and new GlobalCaption props
interface OldCaptionBlockProps extends CaptionBlockType {
  style?: React.CSSProperties;
  className?: string;
}

interface GlobalCaptionProps extends Partial<GlobalCaption> {
  style?: CaptionStyle;
  animation?: CaptionAnimation;
}

type CaptionBlockProps = OldCaptionBlockProps | GlobalCaptionProps;

/**
 * Helper to get enter animation transforms
 */
function getEnterAnimation(
  frame: number,
  animationType: string,
  duration: number
): React.CSSProperties {
  if (animationType === 'none') return {};

  const progress = interpolate(frame, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  switch (animationType) {
    case 'fadeIn':
      return { opacity: progress };
    case 'slideUp':
      return {
        opacity: progress,
        transform: `translateY(${interpolate(progress, [0, 1], [20, 0])}px)`,
      };
    case 'slideDown':
      return {
        opacity: progress,
        transform: `translateY(${interpolate(progress, [0, 1], [-20, 0])}px)`,
      };
    case 'scaleIn':
      return {
        opacity: progress,
        transform: `scale(${interpolate(progress, [0, 1], [0.8, 1])})`,
      };
    default:
      return {};
  }
}

/**
 * Helper to get exit animation transforms
 */
function getExitAnimation(
  frame: number,
  captionEnd: number,
  animationType: string,
  duration: number,
  fps: number
): React.CSSProperties {
  if (animationType === 'none') return {};

  const exitStartFrame = captionEnd * fps - duration;
  const progress = interpolate(frame, [exitStartFrame, captionEnd * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  switch (animationType) {
    case 'fadeOut':
      return { opacity: 1 - progress };
    case 'slideUp':
      return {
        opacity: 1 - progress,
        transform: `translateY(${interpolate(progress, [0, 1], [0, -20])}px)`,
      };
    case 'slideDown':
      return {
        opacity: 1 - progress,
        transform: `translateY(${interpolate(progress, [0, 1], [0, 20])}px)`,
      };
    case 'scaleOut':
      return {
        opacity: 1 - progress,
        transform: `scale(${interpolate(progress, [0, 1], [1, 0.8])})`,
      };
    default:
      return {};
  }
}

/**
 * CaptionBlock component for rendering SRT/VTT captions
 *
 * Supports both legacy captionBlockSchema and new globalCaptionSchema.
 * Fetches and parses SRT file, displays active caption for current frame
 * with customizable styling and entrance/exit animations.
 *
 * Templates own: positioning (via CaptionZone)
 * Component owns: SRT parsing, caption timing, styling, animations
 */
export const CaptionBlock: React.FC<CaptionBlockProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [captions, setCaptions] = useState<ParsedCaption[]>([]);
  const [handle] = useState(() => delayRender('Loading captions'));

  // Type guard to check if using old props
  const isOldProps = (p: CaptionBlockProps): p is OldCaptionBlockProps => {
    return 'srtUrl' in p;
  };

  // Extract props based on type
  const enabled = isOldProps(props) ? props.enabled : props.enabled ?? true;
  const startFrame = isOldProps(props) ? props.startFrame ?? 0 : props.startFrame ?? 0;
  const srtUrl = isOldProps(props) ? props.srtUrl : props.url;
  const content = isOldProps(props) ? undefined : props.content;
  const customStyle = isOldProps(props) ? props.style : undefined;
  const className = isOldProps(props) ? props.className : undefined;

  // New props (GlobalCaption)
  const captionStyle = isOldProps(props) ? undefined : props.style;
  const captionAnimation = isOldProps(props) ? undefined : props.animation;

  // If disabled, render nothing
  if (!enabled) {
    return null;
  }

  useEffect(() => {
    // If inline content provided, parse directly
    if (content) {
      try {
        const parsed = parseSRT(content) as ParsedCaption[];
        setCaptions(parsed);
        continueRender(handle);
      } catch (error) {
        console.error('CaptionBlock: Failed to parse inline SRT:', error);
        continueRender(handle);
      }
      return;
    }

    // Otherwise fetch from URL
    if (!srtUrl || srtUrl.trim() === '') {
      console.warn('CaptionBlock: No content or URL provided');
      continueRender(handle);
      return;
    }

    // Fetch SRT content
    fetch(srtUrl)
      .then((response) => response.text())
      .then((srtContent) => {
        const parsed = parseSRT(srtContent) as ParsedCaption[];
        setCaptions(parsed);
        continueRender(handle);
      })
      .catch((error) => {
        console.error('CaptionBlock: Failed to fetch or parse SRT:', error);
        continueRender(handle);
      });
  }, [srtUrl, content, handle]);

  // Calculate current time in seconds (accounting for startFrame offset)
  const currentTime = (frame - startFrame) / fps;

  // Find active caption for current time
  const activeCaption = captions.find(
    (caption) => currentTime >= caption.start && currentTime <= caption.end
  );

  // Don't render if no active caption
  if (!activeCaption) {
    return null;
  }

  // Calculate animation styles
  let animationStyles: React.CSSProperties = {};
  if (captionAnimation) {
    const captionDuration = activeCaption.end - activeCaption.start;
    const captionStartFrame = activeCaption.start * fps;
    const relativeFrame = frame - startFrame - captionStartFrame;

    // Enter animation (first N frames)
    if (relativeFrame < captionAnimation.duration) {
      animationStyles = getEnterAnimation(
        relativeFrame,
        captionAnimation.enter,
        captionAnimation.duration
      );
    }
    // Exit animation (last N frames)
    else if (
      relativeFrame >= captionDuration * fps - captionAnimation.duration
    ) {
      animationStyles = getExitAnimation(
        frame - startFrame,
        activeCaption.end,
        captionAnimation.exit,
        captionAnimation.duration,
        fps
      );
    }
  }

  // Build final style object
  const finalStyle: React.CSSProperties = {
    // Apply caption style if provided
    ...(captionStyle && {
      color: captionStyle.color,
      backgroundColor: captionStyle.backgroundColor,
      fontSize: captionStyle.fontSize,
      fontWeight: captionStyle.fontWeight,
      fontFamily: captionStyle.fontFamily,
      padding: captionStyle.padding,
      borderRadius: captionStyle.borderRadius,
      textAlign: 'center' as const,
    }),
    // Apply old style prop (backward compat)
    ...customStyle,
    // Apply animation transforms
    ...animationStyles,
  };

  return (
    <div style={finalStyle} className={className}>
      {activeCaption.text}
    </div>
  );
};
