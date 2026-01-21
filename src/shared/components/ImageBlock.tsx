import React from 'react';
import { Img } from 'remotion';
import { ImageBlock as ImageBlockType } from '../types';

interface ImageBlockProps extends ImageBlockType {
  style?: React.CSSProperties;
  className?: string;
}

/**
 * ImageBlock component for rendering images
 *
 * Uses Remotion's Img component which waits for image load
 * Templates own: positioning, sizing, layout
 * Component owns: content loading and rendering
 */
export const ImageBlock: React.FC<ImageBlockProps> = ({
  url,
  enabled,
  style,
  className,
}) => {
  // If disabled, render nothing
  if (!enabled) {
    return null;
  }

  // Warn if URL is empty/invalid
  if (!url || url.trim() === '') {
    console.warn('ImageBlock: Empty or invalid URL provided');
    return null;
  }

  return (
    <Img
      src={url}
      style={style}
      className={className}
    />
  );
};
