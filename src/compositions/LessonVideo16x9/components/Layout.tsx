import React from 'react';
import { AbsoluteFill, Video } from 'remotion';
import { z } from 'zod';
import { backgroundSchema } from '../../../shared/schemas';

/**
 * Layout zones for LessonVideo 16:9 template (1920x1080)
 *
 * Template-owned positioning - layouts are NOT configurable via props.
 * All positioning is defined here with known pixel values.
 */

interface LayoutZoneProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}

/**
 * Title zone - Top area for main title/heading
 * Top 15% of screen (0-162px)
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
      width: 1920,
      height: 162,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px 80px',
      zIndex: 10,
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * Main content zone - Center area for images, videos, animations
 * Middle 70% of screen (162-918px)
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
      top: 162,
      left: 0,
      width: 1920,
      height: 756,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 120px',
      zIndex: 10,
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * Caption zone - Bottom area for subtitles/captions
 * Bottom 15% of screen (918-1080px)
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
      top: 918,
      left: 0,
      width: 1920,
      height: 162,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px 80px',
      zIndex: 10,
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * Scene Background Component
 * Renders color, image, or video background based on background prop
 */
type BackgroundType = z.infer<typeof backgroundSchema>;

interface SceneBackgroundProps {
  background?: BackgroundType;
}

export const SceneBackground: React.FC<SceneBackgroundProps> = ({ background }) => {
  if (!background) {
    // Default background color
    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#1a1a2e',
          zIndex: 0,
        }}
      />
    );
  }

  switch (background.type) {
    case 'color':
      return (
        <AbsoluteFill
          style={{
            backgroundColor: background.value,
            zIndex: 0,
          }}
        />
      );

    case 'image':
      return (
        <AbsoluteFill
          style={{
            zIndex: 0,
          }}
        >
          <img
            src={background.url}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        </AbsoluteFill>
      );

    case 'video':
      return (
        <AbsoluteFill
          style={{
            zIndex: 0,
          }}
        >
          <Video
            src={background.url}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
            volume={background.volume ?? 0.5}
          />
        </AbsoluteFill>
      );
  }
};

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
