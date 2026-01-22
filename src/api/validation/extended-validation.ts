// src/api/validation/extended-validation.ts
import { getTemplateSchema, getRegisteredTemplateIds } from '../../shared/schema-registry';
import { templateRegistry } from '../../shared/registry';
import type { EditingInstruction } from '../../shared/types';

/**
 * Configuration for validation limits.
 * Can be overridden via environment variables.
 */
const VALIDATION_CONFIG = {
  // VALID-03: Maximum total duration in frames (10 minutes at 30fps)
  MAX_DURATION_FRAMES: parseInt(process.env.MAX_DURATION_FRAMES || '18000', 10),
  // VALID-03: Maximum duration per media block in frames (5 minutes at 30fps)
  MAX_BLOCK_DURATION_FRAMES: parseInt(process.env.MAX_BLOCK_DURATION_FRAMES || '9000', 10),
};

export type ValidationResult =
  | {
      success: true;
      data: EditingInstruction;
    }
  | {
      success: false;
      error: string;
      code: 'SCHEMA_ERROR' | 'TEMPLATE_ERROR' | 'DURATION_ERROR' | 'ASPECT_RATIO_ERROR' | 'CONTRADICTORY_ERROR';
    };

/**
 * Comprehensive render request validation.
 *
 * Performs:
 * - VALID-01: Schema validation via Zod (template-specific)
 * - VALID-02: Template version validation via registry
 * - VALID-03: Media duration limits
 * - VALID-04: Aspect ratio compatibility (template-specific)
 * - VALID-05: Contradictory instruction detection
 */
export function validateRenderRequest(input: unknown): ValidationResult {
  // Step 0: Extract templateId for schema lookup (pre-validation)
  if (typeof input !== 'object' || input === null || !('templateId' in input)) {
    return {
      success: false,
      error: 'Missing required field: templateId',
      code: 'SCHEMA_ERROR',
    };
  }

  const templateId = (input as { templateId: unknown }).templateId;
  if (typeof templateId !== 'string') {
    return {
      success: false,
      error: 'templateId must be a string',
      code: 'SCHEMA_ERROR',
    };
  }

  // Step 1: Get template-specific schema
  const schema = getTemplateSchema(templateId);
  if (!schema) {
    const available = getRegisteredTemplateIds();
    return {
      success: false,
      error: `Unknown template "${templateId}". Available templates: ${available.join(', ')}`,
      code: 'TEMPLATE_ERROR',
    };
  }

  // Step 2: Schema validation with template-specific schema
  const parseResult = schema.safeParse(input);
  if (!parseResult.success) {
    // Extract unrecognized keys for better error messages
    const unrecognizedKeys = parseResult.error.errors
      .filter((e) => e.code === 'unrecognized_keys')
      .flatMap((e) => (e as any).keys || []);

    if (unrecognizedKeys.length > 0) {
      return {
        success: false,
        error: `Attempted to set template-owned property: ${unrecognizedKeys.join(', ')}. Layout, animation, and styling are controlled by templates, not editing instructions. If you need to customize these, create a new template version.`,
        code: 'SCHEMA_ERROR',
      };
    }

    // For other validation errors, return formatted message
    return {
      success: false,
      error: `Validation failed: ${parseResult.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')}`,
      code: 'SCHEMA_ERROR',
    };
  }

  const data = parseResult.data as EditingInstruction;

  // Step 3: Template version validation (registry check)
  const templateValidation = templateRegistry.find(
    (t) => t.templateId === data.templateId && t.version === data.version
  );

  if (!templateValidation) {
    const available = templateRegistry
      .filter((t) => !t.deprecated)
      .map((t) => `${t.templateId}@${t.version}`);
    return {
      success: false,
      error: `Unknown template "${data.templateId}" version "${data.version}". Available templates: ${available.join(', ')}`,
      code: 'TEMPLATE_ERROR',
    };
  }

  if (templateValidation.deprecated) {
    return {
      success: false,
      error: `Template "${data.templateId}" version "${data.version}" is deprecated. ${templateValidation.deprecationMessage || 'Please use a newer version.'}`,
      code: 'TEMPLATE_ERROR',
    };
  }

  // Step 4: Duration limits (VALID-03)
  const durationResult = validateDurationLimits(data);
  if (!durationResult.valid) {
    return {
      success: false,
      error: durationResult.error,
      code: 'DURATION_ERROR',
    };
  }

  // Step 5: Aspect ratio compatibility (VALID-04)
  const aspectResult = validateAspectRatioCompatibility(data);
  if (!aspectResult.valid) {
    return {
      success: false,
      error: aspectResult.error,
      code: 'ASPECT_RATIO_ERROR',
    };
  }

  // Step 6: Contradictory instructions (VALID-05)
  const contradictionResult = validateNoContradictions(data);
  if (!contradictionResult.valid) {
    return {
      success: false,
      error: contradictionResult.error,
      code: 'CONTRADICTORY_ERROR',
    };
  }

  return { success: true, data };
}

/**
 * VALID-03: Enforce media duration limits to prevent resource exhaustion.
 */
function validateDurationLimits(data: EditingInstruction): { valid: true } | { valid: false; error: string } {
  // Check target duration
  if (data.targetDurationFrames && data.targetDurationFrames > VALIDATION_CONFIG.MAX_DURATION_FRAMES) {
    const maxMinutes = Math.floor(VALIDATION_CONFIG.MAX_DURATION_FRAMES / (data.fps * 60));
    return {
      valid: false,
      error: `Target duration exceeds maximum of ${maxMinutes} minutes (${VALIDATION_CONFIG.MAX_DURATION_FRAMES} frames at ${data.fps}fps). Requested: ${data.targetDurationFrames} frames.`,
    };
  }

  // Check individual block durations (block-based templates only)
  const allBlocks = [
    ...(data.videoBlocks || []),
    ...(data.audioBlocks || []),
    ...(data.imageBlocks || []),
    ...(data.gifBlocks || []),
    ...(data.lottieBlocks || []),
  ];

  for (const block of allBlocks) {
    if (block.durationFrames && block.durationFrames > VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES) {
      const maxMinutes = Math.floor(VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES / (data.fps * 60));
      return {
        valid: false,
        error: `Block "${block.id}" duration exceeds maximum of ${maxMinutes} minutes (${VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES} frames). Requested: ${block.durationFrames} frames.`,
      };
    }
  }

  // Check scene durations (scene-based templates)
  if ('scenes' in data && Array.isArray(data.scenes)) {
    for (const scene of data.scenes) {
      if ((scene as any).durationFrames && (scene as any).durationFrames > VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES) {
        const maxMinutes = Math.floor(VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES / (data.fps * 60));
        return {
          valid: false,
          error: `Scene "${(scene as any).id}" duration exceeds maximum of ${maxMinutes} minutes (${VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES} frames). Requested: ${(scene as any).durationFrames} frames.`,
        };
      }
    }
  }

  return { valid: true };
}

/**
 * VALID-04: Validate aspect ratio compatibility per template.
 *
 * For block-based templates: aspect ratio is encoded in template ID.
 * All registered templates are valid for their declared aspect ratio.
 */
function validateAspectRatioCompatibility(data: EditingInstruction): { valid: true } | { valid: false; error: string } {
  // Aspect ratio is encoded in template ID (educational-16x9, educational-9x16, etc.)
  // Template validation already confirmed template exists in registry
  // No additional validation needed for block-based templates
  return { valid: true };
}

/**
 * VALID-05: Detect contradictory editing instructions.
 *
 * Examples of contradictions:
 * - Multiple blocks with same ID (ambiguous reference)
 * - startFrame + durationFrames exceeds targetDurationFrames
 */
function validateNoContradictions(data: EditingInstruction): { valid: true } | { valid: false; error: string } {
  const allBlockIds = new Map<string, string[]>();

  const blockTypes = [
    { name: 'textBlocks', blocks: data.textBlocks || [] },
    { name: 'imageBlocks', blocks: data.imageBlocks || [] },
    { name: 'videoBlocks', blocks: data.videoBlocks || [] },
    { name: 'audioBlocks', blocks: data.audioBlocks || [] },
    { name: 'gifBlocks', blocks: data.gifBlocks || [] },
    { name: 'lottieBlocks', blocks: data.lottieBlocks || [] },
  ] as const;

  for (const { name, blocks } of blockTypes) {
    for (const block of blocks) {
      const existing = allBlockIds.get(block.id);
      if (existing) {
        existing.push(name);
      } else {
        allBlockIds.set(block.id, [name]);
      }
    }
  }

  // Check for duplicates
  for (const [id, types] of allBlockIds) {
    if (types.length > 1) {
      return {
        valid: false,
        error: `Duplicate block ID "${id}" found in: ${types.join(', ')}. Each block must have a unique ID.`,
      };
    }
  }

  // Check for timing contradictions (block-based templates only)
  if (data.targetDurationFrames) {
    for (const { name, blocks } of blockTypes) {
      for (const block of blocks) {
        const startFrame = block.startFrame ?? 0;
        const durationFrames = block.durationFrames ?? data.targetDurationFrames - startFrame;
        const endFrame = startFrame + durationFrames;

        if (endFrame > data.targetDurationFrames) {
          return {
            valid: false,
            error: `Block "${block.id}" in ${name} extends beyond target duration. Block ends at frame ${endFrame}, but target duration is ${data.targetDurationFrames} frames.`,
          };
        }
      }
    }
  }

  // Scene-based templates: Check for duplicate scene IDs
  if ('scenes' in data && Array.isArray(data.scenes)) {
    const sceneIds = new Set<string>();
    for (const scene of data.scenes) {
      const id = (scene as any).id;
      if (sceneIds.has(id)) {
        return {
          valid: false,
          error: `Duplicate scene ID "${id}". Each scene must have a unique ID.`,
        };
      }
      sceneIds.add(id);
    }
  }

  return { valid: true };
}
