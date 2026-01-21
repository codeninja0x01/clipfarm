import React from 'react';
import { Audio } from 'remotion';
import { AudioBlock as AudioBlockType } from '../types';

interface AudioBlockProps extends AudioBlockType {
  // Optional callback for dynamic volume based on frame
  volumeCallback?: (frame: number) => number;
}

/**
 * AudioBlock component for rendering audio content
 *
 * Audio is not visible - just plays synchronized with video timeline
 * Supports volume control and dynamic volume via callback
 */
export const AudioBlock: React.FC<AudioBlockProps> = ({
  url,
  enabled,
  volume = 1,
  volumeCallback,
}) => {
  // If disabled, render nothing
  if (!enabled) {
    return null;
  }

  // Warn if URL is empty/invalid
  if (!url || url.trim() === '') {
    console.warn('AudioBlock: Empty or invalid URL provided');
    return null;
  }

  return (
    <Audio
      src={url}
      volume={volumeCallback || volume}
    />
  );
};
