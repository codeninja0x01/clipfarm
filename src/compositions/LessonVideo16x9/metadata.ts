import { CalculateMetadataFunction } from 'remotion';
import { LessonVideoProps } from './schema';

/**
 * Dynamic Metadata Calculation for LessonVideo16x9
 *
 * Calculates total video duration by summing enabled scenes' durations.
 * This allows n8n to dynamically control video length by adding/removing scenes.
 */
export const calculateMetadata: CalculateMetadataFunction<LessonVideoProps> = ({
  props,
}) => {
  // Sum duration of all enabled scenes
  const totalFrames = props.scenes
    .filter((scene) => scene.enabled !== false)
    .reduce((sum, scene) => sum + scene.durationFrames, 0);

  return {
    durationInFrames: totalFrames,
    fps: props.fps,
    width: 1920,
    height: 1080,
  };
};
