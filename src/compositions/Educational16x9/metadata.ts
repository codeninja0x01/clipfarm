import { z } from 'zod';
import { educationalSchema } from './schema';

/**
 * Calculate metadata for Educational 16:9 template
 *
 * This function is called by Remotion to determine video dimensions and duration.
 * Duration can be specified via targetDurationFrames or defaults to 300 frames (10s at 30fps).
 */
export const calculateMetadata = ({
  props,
}: {
  props: z.infer<typeof educationalSchema>;
}) => {
  const durationInFrames = props.targetDurationFrames || 300;

  return {
    durationInFrames,
    fps: 30,
    width: 1920,
    height: 1080,
  };
};
