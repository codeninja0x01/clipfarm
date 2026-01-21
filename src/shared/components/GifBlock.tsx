import React from 'react';
import { Gif } from '@remotion/gif';
import { GifBlock as GifBlockType } from '../types';

interface GifBlockProps extends GifBlockType {
  style?: React.CSSProperties;
  width?: number;
  height?: number;
  fit?: 'contain' | 'cover' | 'fill';
}

/**
 * GifBlock component for rendering animated GIFs
 *
 * Uses @remotion/gif which syncs GIF playback with useCurrentFrame()
 * Templates own: positioning, sizing, layout
 * Component owns: GIF loading and frame-synced playback
 */
export const GifBlock: React.FC<GifBlockProps> = ({
  url,
  enabled,
  style,
  width,
  height,
  fit = 'contain',
}) => {
  // If disabled, render nothing
  if (!enabled) {
    return null;
  }

  // Warn if URL is empty/invalid
  if (!url || url.trim() === '') {
    console.warn('GifBlock: Empty or invalid URL provided');
    return null;
  }

  return (
    <Gif
      src={url}
      width={width}
      height={height}
      fit={fit}
      style={style}
    />
  );
};
