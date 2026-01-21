import React from 'react';
import { useCurrentFrame, interpolate } from 'remotion';
import { TextBlock as TextBlockType } from '../types';

interface TextBlockProps extends TextBlockType {
  style?: React.CSSProperties;
  className?: string;
}

/**
 * TextBlock component for rendering text content
 *
 * Templates own: positioning, layout, styling
 * Component owns: content rendering, basic animations
 *
 * Timing is controlled by template via Sequence wrapper
 */
export const TextBlock: React.FC<TextBlockProps> = ({
  text,
  enabled,
  style,
  className,
}) => {
  const frame = useCurrentFrame();

  // If disabled, render nothing
  if (!enabled) {
    return null;
  }

  // Basic fade-in animation (first 15 frames)
  // Template can override by wrapping in its own animation logic
  const opacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        opacity,
        ...style,
      }}
      className={className}
    >
      {text}
    </div>
  );
};
