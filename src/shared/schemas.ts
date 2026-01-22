import { z } from 'zod';
import { validateTemplateVersion } from './registry';

/**
 * EDIT-04 ENFORCEMENT: Template-owned properties are NOT exposed in schemas.
 *
 * Templates own: layout, positioning, animation timing, styling, colors, fonts
 * Runtime owns: content (text, URLs), timing (startFrame, duration), enabled state
 *
 * All schemas use .strict() which rejects any properties not explicitly defined.
 * This means attempts to pass layout/styling props will fail validation with
 * a clear Zod error: "Unrecognized key(s) in object: 'position', 'style', etc."
 *
 * If you need to customize layout/styling, create a new template version.
 */

/**
 * CONTENT-01: Text Block Schema
 * For text content like titles, subtitles, body text, labels
 */
export const textBlockSchema = z
  .object({
    id: z.string().describe('Semantic identifier like "title", "subtitle"'),
    text: z.string(),
    enabled: z.boolean().default(true).describe('Enable/disable this block'),
    startFrame: z.number().int().nonnegative().optional().describe('When to show'),
    durationFrames: z
      .number()
      .int()
      .positive()
      .optional()
      .describe('How long to show'),
  })
  .strict();

/**
 * CONTENT-02: Image Block Schema
 * For static images - no base64, URLs only
 */
export const imageBlockSchema = z
  .object({
    id: z.string().describe('Semantic identifier'),
    url: z.string().url().describe('Image URL - no base64'),
    enabled: z.boolean().default(true),
    startFrame: z.number().int().nonnegative().optional(),
    durationFrames: z.number().int().positive().optional(),
  })
  .strict();

/**
 * CONTENT-03: Video Block Schema
 * For video clips with optional volume control
 */
export const videoBlockSchema = z
  .object({
    id: z.string().describe('Semantic identifier'),
    url: z.string().url().describe('Video URL'),
    enabled: z.boolean().default(true),
    startFrame: z.number().int().nonnegative().optional(),
    durationFrames: z.number().int().positive().optional(),
    volume: z
      .number()
      .min(0)
      .max(1)
      .optional()
      .describe('Volume level 0-1'),
  })
  .strict();

/**
 * CONTENT-05: Audio Block Schema
 * For audio files like background music, voiceovers, sound effects
 */
export const audioBlockSchema = z
  .object({
    id: z
      .string()
      .describe('Semantic identifier like "background_music", "voiceover"'),
    url: z.string().url().describe('Audio URL'),
    enabled: z.boolean().default(true),
    startFrame: z.number().int().nonnegative().optional(),
    durationFrames: z.number().int().positive().optional(),
    volume: z.number().min(0).max(1).optional().describe('Volume level 0-1'),
  })
  .strict();

/**
 * CONTENT-04: GIF Block Schema
 * For animated GIF content
 */
export const gifBlockSchema = z
  .object({
    id: z.string().describe('Semantic identifier'),
    url: z.string().url().describe('GIF URL'),
    enabled: z.boolean().default(true),
    startFrame: z.number().int().nonnegative().optional(),
    durationFrames: z.number().int().positive().optional(),
  })
  .strict();

/**
 * CONTENT-06: Lottie Block Schema
 * For Lottie JSON animations
 */
export const lottieBlockSchema = z
  .object({
    id: z.string().describe('Semantic identifier'),
    url: z.string().url().describe('URL to Lottie JSON file'),
    enabled: z.boolean().default(true),
    startFrame: z.number().int().nonnegative().optional(),
    durationFrames: z.number().int().positive().optional(),
    direction: z
      .enum(['forward', 'backward'])
      .optional()
      .describe('Animation playback direction'),
  })
  .strict();

/**
 * CONTENT-07: Caption Block Schema
 * For subtitle/caption files (SRT/VTT format)
 */
export const captionBlockSchema = z
  .object({
    id: z.string().describe('Semantic identifier'),
    srtUrl: z.string().url().describe('URL to SRT/VTT subtitle file'),
    enabled: z.boolean().default(true),
    startFrame: z.number().int().nonnegative().optional(),
  })
  .strict();

/**
 * Main Editing Instruction Schema
 * Combines all content block types with template versioning
 */
export const editingInstructionSchema = z
  .object({
    templateId: z
      .string()
      .describe('Template identifier (e.g., "educational-16x9")'),
    version: z
      .string()
      .regex(/^\d+\.\d+\.\d+$/, 'Must be semver format like "1.0.0"')
      .describe('Template version'),
    targetDurationFrames: z
      .number()
      .int()
      .positive()
      .optional()
      .describe('Target video duration for calculateMetadata'),
    fps: z
      .number()
      .int()
      .positive()
      .default(30)
      .describe('Frames per second'),
    textBlocks: z.array(textBlockSchema).default([]),
    imageBlocks: z.array(imageBlockSchema).default([]),
    videoBlocks: z.array(videoBlockSchema).default([]),
    audioBlocks: z.array(audioBlockSchema).default([]),
    gifBlocks: z.array(gifBlockSchema).default([]),
    lottieBlocks: z.array(lottieBlockSchema).default([]),
    captionBlock: captionBlockSchema.optional(),
    metadata: z
      .record(z.unknown())
      .optional()
      .describe('Optional metadata like requester ID, timestamp'),
    webhookUrl: z
      .string()
      .url()
      .optional()
      .describe('Optional webhook URL for job completion callback'),
  })
  .strict();

/**
 * Validation helper with descriptive error messages
 * Accepts both block-based and scene-based editing instructions
 */
export function validateEditingInstruction(input: unknown): {
  success: true;
  data: z.infer<typeof unifiedEditingInstructionSchema>;
} | {
  success: false;
  error: string;
} {
  try {
    // First, parse with Zod schema (handles both block-based and scene-based)
    const parsed = unifiedEditingInstructionSchema.parse(input);

    // Then validate template version against registry
    const templateValidation = validateTemplateVersion(
      parsed.templateId,
      parsed.version
    );

    if (!templateValidation.valid) {
      return {
        success: false,
        error: templateValidation.error,
      };
    }

    return {
      success: true,
      data: parsed,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      // Extract unrecognized keys for better error messages
      const unrecognizedKeys = error.errors
        .filter((e) => e.code === 'unrecognized_keys')
        .flatMap((e) => (e as any).keys || []);

      if (unrecognizedKeys.length > 0) {
        return {
          success: false,
          error: `Attempted to set template-owned property: ${unrecognizedKeys.join(', ')}. Layout, animation, and styling are controlled by templates, not editing instructions. If you need to customize these, create a new template version.`,
        };
      }

      // For other validation errors, return formatted message
      return {
        success: false,
        error: `Validation failed: ${error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')}`,
      };
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown validation error',
    };
  }
}

// ============================================================================
// SCENE TYPES for lesson video composition
// ============================================================================

/**
 * Scene types for educational lesson videos.
 * Scenes are containers that combine background + content blocks.
 */
export const sceneTypeEnum = z.enum([
  'intro',
  'teaching',
  'quiz',
  'answer',
  'outro',
  'example',    // For code/demo examples
  'transition', // For scene transitions
]);

/**
 * Background options for scenes.
 * Each scene can have its own background: solid color, image, or video.
 */
export const backgroundSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('color'), value: z.string().regex(/^#[0-9a-fA-F]{6}$/) }).strict(),
  z.object({ type: z.literal('image'), url: z.string().url() }).strict(),
  z.object({ type: z.literal('video'), url: z.string().url(), volume: z.number().min(0).max(1).optional() }).strict(),
]);

/**
 * Base scene schema - all scene types extend this.
 * A scene is a time-based container with optional background and content blocks.
 */
export const baseSceneSchema = z.object({
  id: z.string().describe('Unique scene identifier'),
  type: sceneTypeEnum,
  enabled: z.boolean().default(true),
  durationFrames: z.number().int().positive().describe('Scene duration in frames'),
  background: backgroundSchema.optional().describe('Optional scene-specific background'),
  // Content blocks within this scene
  textBlocks: z.array(textBlockSchema).default([]),
  imageBlocks: z.array(imageBlockSchema).default([]),
  videoBlocks: z.array(videoBlockSchema).default([]),
  audioBlocks: z.array(audioBlockSchema).default([]),
  gifBlocks: z.array(gifBlockSchema).default([]),
  lottieBlocks: z.array(lottieBlockSchema).default([]),
}).strict();

/**
 * Scene-specific schemas with type discriminant and scene-specific properties.
 */

export const introSceneSchema = baseSceneSchema.extend({
  type: z.literal('intro'),
  title: z.string().describe('Lesson title'),
  subtitle: z.string().optional().describe('Optional subtitle'),
}).strict();

export const teachingSceneSchema = baseSceneSchema.extend({
  type: z.literal('teaching'),
  topic: z.string().describe('Teaching topic/heading'),
}).strict();

export const quizSceneSchema = baseSceneSchema.extend({
  type: z.literal('quiz'),
  question: z.string().describe('Quiz question text'),
  options: z.array(z.string()).min(2).max(6).optional().describe('Multiple choice options'),
}).strict();

export const answerSceneSchema = baseSceneSchema.extend({
  type: z.literal('answer'),
  correctAnswer: z.string().describe('The correct answer'),
  explanation: z.string().optional().describe('Optional explanation'),
}).strict();

export const outroSceneSchema = baseSceneSchema.extend({
  type: z.literal('outro'),
  callToAction: z.string().optional().describe('CTA text like "Subscribe!"'),
}).strict();

export const exampleSceneSchema = baseSceneSchema.extend({
  type: z.literal('example'),
  label: z.string().optional().describe('Example label like "Example 1"'),
}).strict();

export const transitionSceneSchema = baseSceneSchema.extend({
  type: z.literal('transition'),
  transitionText: z.string().optional().describe('Text shown during transition'),
}).strict();

/**
 * Discriminated union of all scene types.
 * Type-safe scene handling based on scene.type field.
 */
export const sceneSchema = z.discriminatedUnion('type', [
  introSceneSchema,
  teachingSceneSchema,
  quizSceneSchema,
  answerSceneSchema,
  outroSceneSchema,
  exampleSceneSchema,
  transitionSceneSchema,
]);

/**
 * Scene-Based Editing Instruction Schema
 * For templates like lesson-video-16x9 that use scene-based composition.
 *
 * Key differences from block-based schema:
 * - Requires aspectRatio field (16:9 or 9:16)
 * - Uses scenes array instead of top-level content blocks
 * - Each scene contains its own content blocks and background
 * - Global audioBlocks/captionBlock for cross-scene audio/captions
 */
export const sceneBasedEditingInstructionSchema = z
  .object({
    templateId: z
      .string()
      .describe('Template identifier (e.g., "lesson-video-16x9")'),
    version: z
      .string()
      .regex(/^\d+\.\d+\.\d+$/, 'Must be semver format like "1.0.0"')
      .describe('Template version'),
    aspectRatio: z
      .enum(['16:9', '9:16'])
      .describe('Required for scene-based templates'),
    fps: z
      .number()
      .int()
      .positive()
      .default(30)
      .describe('Frames per second'),
    scenes: z
      .array(sceneSchema)
      .min(1)
      .describe('Array of scenes - at least one scene required'),
    audioBlocks: z
      .array(audioBlockSchema)
      .default([])
      .describe('Global audio like background music'),
    captionBlock: captionBlockSchema
      .optional()
      .describe('Global captions spanning multiple scenes'),
    metadata: z
      .record(z.unknown())
      .optional()
      .describe('Optional metadata like requester ID, timestamp'),
    webhookUrl: z
      .string()
      .url()
      .optional()
      .describe('Optional webhook URL for job completion callback'),
  })
  .strict();

/**
 * Unified Editing Instruction Schema
 * Accepts both block-based and scene-based formats via union.
 *
 * The union tries block-based first, then scene-based.
 * Both use .strict() so invalid payloads will fail clearly.
 */
export const unifiedEditingInstructionSchema = z.union([
  editingInstructionSchema,
  sceneBasedEditingInstructionSchema,
]);
