// src/api/validation/extended-validation.ts
import { validateEditingInstruction } from '../../shared/schemas';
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
 * - VALID-01: Schema validation via Zod
 * - VALID-02: Template version validation via registry
 * - VALID-03: Media duration limits
 * - VALID-04: Aspect ratio compatibility (template-specific)
 * - VALID-05: Contradictory instruction detection
 */
export function validateRenderRequest(input: unknown): ValidationResult {
  // Step 1: Schema + template validation (VALID-01, VALID-02)
  const schemaResult = validateEditingInstruction(input);
  if (!schemaResult.success) {
    return {
      success: false,
      error: schemaResult.error,
      code: schemaResult.error.includes('template') ? 'TEMPLATE_ERROR' : 'SCHEMA_ERROR',
    };
  }

  const data = schemaResult.data;

  // Step 2: Duration limits (VALID-03)
  const durationResult = validateDurationLimits(data);
  if (!durationResult.valid) {
    return {
      success: false,
      error: durationResult.error,
      code: 'DURATION_ERROR',
    };
  }

  // Step 3: Aspect ratio compatibility (VALID-04)
  const aspectResult = validateAspectRatioCompatibility(data);
  if (!aspectResult.valid) {
    return {
      success: false,
      error: aspectResult.error,
      code: 'ASPECT_RATIO_ERROR',
    };
  }

  // Step 4: Contradictory instructions (VALID-05)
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

  // Check individual block durations
  const allBlocks = [
    ...data.videoBlocks,
    ...data.audioBlocks,
    ...data.imageBlocks,
    ...data.gifBlocks,
    ...data.lottieBlocks,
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

  return { valid: true };
}

/**
 * VALID-04: Validate aspect ratio compatibility per template.
 *
 * Currently all templates support all aspect ratios (educational-16x9 and educational-9x16
 * use the same schema). This function validates that the requested template exists for
 * the desired aspect ratio.
 */
function validateAspectRatioCompatibility(data: EditingInstruction): { valid: true } | { valid: false; error: string } {
  // Extract aspect ratio from template ID if present
  const templateId = data.templateId;

  // Check if template exists in registry (already done in schema validation,
  // but we double-check for explicit aspect ratio validation)
  const templateEntry = templateRegistry.find(
    t => t.templateId === templateId && t.version === data.version
  );

  if (!templateEntry) {
    // This shouldn't happen if schema validation passed, but be defensive
    return {
      valid: false,
      error: `Template "${templateId}" version "${data.version}" not found in registry.`,
    };
  }

  // For now, all registered templates are valid for their declared aspect ratio
  // Future: Add aspect ratio metadata to registry and validate here
  return { valid: true };
}

/**
 * VALID-05: Detect contradictory editing instructions.
 *
 * Examples of contradictions:
 * - Multiple blocks with same ID (ambiguous reference)
 * - startFrame + durationFrames exceeds targetDurationFrames
 * - Block references non-existent dependencies
 */
function validateNoContradictions(data: EditingInstruction): { valid: true } | { valid: false; error: string } {
  // Check for duplicate block IDs across all block types
  const allBlockIds = new Map<string, string[]>();

  const blockTypes = [
    { name: 'textBlocks', blocks: data.textBlocks },
    { name: 'imageBlocks', blocks: data.imageBlocks },
    { name: 'videoBlocks', blocks: data.videoBlocks },
    { name: 'audioBlocks', blocks: data.audioBlocks },
    { name: 'gifBlocks', blocks: data.gifBlocks },
    { name: 'lottieBlocks', blocks: data.lottieBlocks },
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

  // Check for timing contradictions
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

  return { valid: true };
}
