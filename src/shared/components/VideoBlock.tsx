import React from 'react';
import { Video } from 'remotion';
import { VideoBlock as VideoBlockType } from '../types';

interface VideoBlockProps extends VideoBlockType {
  style?: React.CSSProperties;
  className?: string;
}

/**
 * VideoBlock component for rendering video content
 *
 * Uses Remotion's Video component for frame-synced playback
 * Templates own: positioning, sizing, layout
 * Component owns: content loading and playback
 */
export const VideoBlock: React.FC<VideoBlockProps> = ({
  url,
  enabled,
  volume = 1,
  style,
  className,
}) => {
  // If disabled, render nothing
  if (!enabled) {
    return null;
  }

  // Warn if URL is empty/invalid
  if (!url || url.trim() === '') {
    console.warn('VideoBlock: Empty or invalid URL provided');
    return null;
  }

  return (
    <Video
      src={url}
      volume={volume}
      style={style}
      className={className}
    />
  );
};
