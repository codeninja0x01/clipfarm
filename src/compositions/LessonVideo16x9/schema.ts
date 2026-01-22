import { z } from 'zod';
import { sceneSchema, captionBlockSchema } from '../../shared/schemas';

/**
 * LessonVideo 16:9 Template Schema
 *
 * Scene-based composition where n8n controls which scenes to include,
 * their order, and their duration. Each scene can have its own background
 * and contains its own content blocks.
 *
 * This is different from Educational16x9 which uses flat block arrays.
 * Use LessonVideo16x9 for multi-section educational content with distinct segments.
 */
export const lessonVideoSchema = z.object({
  templateId: z.literal('lesson-video-16x9'),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Must be semver format'),
  fps: z.number().int().positive().default(30),

  // Dynamic scenes array - n8n controls order and inclusion
  scenes: z.array(sceneSchema).min(1).describe('Ordered array of scenes to render'),

  // Global audio (background music, main voiceover)
  globalAudioUrl: z.string().url().optional().describe('Background audio for entire video'),
  globalAudioVolume: z.number().min(0).max(1).default(0.3),

  // Global captions
  captionBlock: captionBlockSchema.optional(),

  // Webhook and metadata
  webhookUrl: z.string().url().optional(),
  metadata: z.record(z.unknown()).optional(),
}).strict();

export type LessonVideoProps = z.infer<typeof lessonVideoSchema>;
export type Scene = z.infer<typeof sceneSchema>;
