import React, { useEffect, useState } from 'react';
import { Lottie, LottieAnimationData } from '@remotion/lottie';
import { continueRender, delayRender } from 'remotion';
import { LottieBlock as LottieBlockType } from '../types';

interface LottieBlockProps extends LottieBlockType {
  style?: React.CSSProperties;
}

/**
 * LottieBlock component for rendering Lottie animations
 *
 * Fetches Lottie JSON from URL and renders with @remotion/lottie
 * Templates own: positioning, sizing, layout
 * Component owns: JSON loading and animation playback
 */
export const LottieBlock: React.FC<LottieBlockProps> = ({
  url,
  enabled,
  direction = 'forward',
  style,
}) => {
  const [animationData, setAnimationData] = useState<LottieAnimationData | null>(null);
  const [handle] = useState(() => delayRender('Loading Lottie animation'));

  // If disabled, render nothing
  if (!enabled) {
    return null;
  }

  useEffect(() => {
    // Warn if URL is empty/invalid
    if (!url || url.trim() === '') {
      console.warn('LottieBlock: Empty or invalid URL provided');
      continueRender(handle);
      return;
    }

    // Fetch Lottie JSON
    fetch(url)
      .then((response) => response.json())
      .then((data) => {
        setAnimationData(data);
        continueRender(handle);
      })
      .catch((error) => {
        console.error('LottieBlock: Failed to fetch Lottie JSON:', error);
        continueRender(handle);
      });
  }, [url, handle]);

  // Don't render until data is loaded
  if (!animationData) {
    return null;
  }

  return (
    <Lottie
      animationData={animationData}
      style={style}
      playbackRate={direction === 'backward' ? -1 : 1}
    />
  );
};
