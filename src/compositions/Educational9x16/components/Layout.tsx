import React from 'react';
import { AbsoluteFill } from 'remotion';

/**
 * Layout zones for Educational 9:16 template (1080x1920)
 *
 * Template-owned positioning for vertical/mobile format.
 * Optimized for TikTok, Reels, YouTube Shorts.
 * All positioning is defined here with known pixel values.
 */

interface LayoutZoneProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}

/**
 * Title zone - Top area for main title/heading
 * Top 15% of screen (0-288px) - more prominent for mobile
 */
export const TitleZone: React.FC<LayoutZoneProps> = ({
  children,
  style,
  className,
}) => (
  <div
    className={className}
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      width: 1080,
      height: 288,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '30px 40px',
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * Main content zone - Center area for images, videos, animations
 * Middle 60% of screen (288-1440px) - stacked vertically
 */
export const ContentZone: React.FC<LayoutZoneProps> = ({
  children,
  style,
  className,
}) => (
  <div
    className={className}
    style={{
      position: 'absolute',
      top: 288,
      left: 0,
      width: 1080,
      height: 1152,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '30px 40px',
      gap: 20,
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * Caption zone - Bottom area for subtitles/captions
 * Bottom 25% of screen (1440-1920px) - larger for mobile readability
 */
export const CaptionZone: React.FC<LayoutZoneProps> = ({
  children,
  style,
  className,
}) => (
  <div
    className={className}
    style={{
      position: 'absolute',
      top: 1440,
      left: 0,
      width: 1080,
      height: 480,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '30px 40px',
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * Layout wrapper - Provides the overall container
 */
export const LayoutWrapper: React.FC<LayoutZoneProps> = ({
  children,
  style,
}) => (
  <AbsoluteFill
    style={{
      backgroundColor: '#1a1a2e',
      ...style,
    }}
  >
    {children}
  </AbsoluteFill>
);
