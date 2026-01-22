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
 * CONTENT-08: Caption Style Schema
 * Styling options for caption appearance
 */
export const captionStyleSchema = z
  .object({
    color: z.string().default('#FFFFFF').describe('Text color'),
    backgroundColor: z.string().default('rgba(0,0,0,0.8)').describe('Background color'),
    fontSize: z.number().int().positive().default(32).describe('Font size in pixels'),
    fontWeight: z.enum(['normal', 'bold', '500', '600', '700']).default('bold').describe('Font weight'),
    fontFamily: z.string().optional().describe('Font family - uses template default if not provided'),
    padding: z.string().optional().describe('CSS padding (e.g., "10px 20px")'),
    borderRadius: z.number().optional().describe('Border radius in pixels'),
  })
  .strict();

/**
 * CONTENT-09: Caption Animation Schema
 * Animation options for caption entrance and exit
 */
export const captionAnimationSchema = z
  .object({
    enter: z.enum(['none', 'fadeIn', 'slideUp', 'slideDown', 'scaleIn']).default('fadeIn').describe('Entrance animation'),
    exit: z.enum(['none', 'fadeOut', 'slideUp', 'slideDown', 'scaleOut']).default('fadeOut').describe('Exit animation'),
    duration: z.number().int().positive().default(10).describe('Animation duration in frames'),
  })
  .strict();

/**
 * CONTENT-10: Caption Position Schema
 * Position options for caption placement
 */
export const captionPositionSchema = z
  .object({
    position: z.enum(['top', 'center', 'bottom']).default('bottom').describe('Vertical position anchor'),
    yOffset: z.number().default(80).describe('Pixels from position anchor'),
    xPadding: z.number().default(80).describe('Horizontal padding from edges'),
  })
  .strict();

/**
 * CONTENT-11: Global Caption Schema
 * Enhanced caption schema with styling, animations, and positioning
 * Supports both inline SRT content and URL fetching
 */
export const globalCaptionSchema = z
  .object({
    content: z.string().optional().describe('Inline SRT content'),
    url: z.string().url().optional().describe('URL to SRT/VTT file'),
    format: z.enum(['srt', 'vtt']).default('srt').describe('Caption format'),
    enabled: z.boolean().default(true).describe('Enable/disable captions'),
    startFrame: z.number().int().nonnegative().default(0).describe('When to start showing captions'),
    style: captionStyleSchema.optional().describe('Caption styling options'),
    animation: captionAnimationSchema.optional().describe('Caption animation options'),
    position: captionPositionSchema.optional().describe('Caption position options'),
  })
  .strict()
  .refine((data) => data.content !== undefined || data.url !== undefined, {
    message: 'Either content or url must be provided',
  });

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
 * Unified Editing Instruction Schema
 * Currently supports block-based editing (educational templates)
 */
export const unifiedEditingInstructionSchema = editingInstructionSchema;

/**
 * Permissive schema for route-level validation.
 * Only validates templateId and version exist - full validation
 * happens in validateRenderRequest() using template-specific schemas.
 */
export const renderRequestSchema = z.object({
  templateId: z.string().describe('Template identifier'),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Must be semver format'),
}).passthrough();

/**
 * Validation helper with descriptive error messages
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
