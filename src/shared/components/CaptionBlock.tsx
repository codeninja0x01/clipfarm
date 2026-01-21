import React, { useEffect, useState } from 'react';
import { useCurrentFrame, useVideoConfig, continueRender, delayRender } from 'remotion';
import parseSRT from 'parse-srt';
import { CaptionBlock as CaptionBlockType } from '../types';

interface ParsedCaption {
  id: string;
  start: number; // seconds
  end: number; // seconds
  text: string;
}

interface CaptionBlockProps extends CaptionBlockType {
  style?: React.CSSProperties;
  className?: string;
}

/**
 * CaptionBlock component for rendering SRT/VTT captions
 *
 * Fetches and parses SRT file, displays active caption for current frame
 * Templates own: positioning, styling (font, color, background)
 * Component owns: SRT parsing and caption timing logic
 */
export const CaptionBlock: React.FC<CaptionBlockProps> = ({
  srtUrl,
  enabled,
  startFrame = 0,
  style,
  className,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [captions, setCaptions] = useState<ParsedCaption[]>([]);
  const [handle] = useState(() => delayRender('Loading captions'));

  // If disabled, render nothing
  if (!enabled) {
    return null;
  }

  useEffect(() => {
    // Warn if URL is empty/invalid
    if (!srtUrl || srtUrl.trim() === '') {
      console.warn('CaptionBlock: Empty or invalid srtUrl provided');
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
  }, [srtUrl, handle]);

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

  return (
    <div
      style={style}
      className={className}
    >
      {activeCaption.text}
    </div>
  );
};
