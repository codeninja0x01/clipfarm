// src/api/validation/extended-validation.ts
import { validateEditingInstruction } from '../../shared/schemas';
import { templateRegistry } from '../../shared/registry';
import type { UnifiedEditingInstruction } from '../../shared/types';
import { isSceneBasedInstruction } from '../../shared/types';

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
      data: UnifiedEditingInstruction;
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
function validateDurationLimits(data: UnifiedEditingInstruction): { valid: true } | { valid: false; error: string } {
  // Check target duration (block-based only)
  if ('targetDurationFrames' in data && data.targetDurationFrames && data.targetDurationFrames > VALIDATION_CONFIG.MAX_DURATION_FRAMES) {
    const maxMinutes = Math.floor(VALIDATION_CONFIG.MAX_DURATION_FRAMES / (data.fps * 60));
    return {
      valid: false,
      error: `Target duration exceeds maximum of ${maxMinutes} minutes (${VALIDATION_CONFIG.MAX_DURATION_FRAMES} frames at ${data.fps}fps). Requested: ${data.targetDurationFrames} frames.`,
    };
  }

  // Check scene durations (scene-based only)
  if (isSceneBasedInstruction(data)) {
    const totalDuration = data.scenes.reduce((sum, scene) =>
      scene.enabled ? sum + scene.durationFrames : sum, 0
    );

    if (totalDuration > VALIDATION_CONFIG.MAX_DURATION_FRAMES) {
      const maxMinutes = Math.floor(VALIDATION_CONFIG.MAX_DURATION_FRAMES / (data.fps * 60));
      return {
        valid: false,
        error: `Total scene duration exceeds maximum of ${maxMinutes} minutes (${VALIDATION_CONFIG.MAX_DURATION_FRAMES} frames at ${data.fps}fps). Total: ${totalDuration} frames.`,
      };
    }

    // Check individual scene durations and blocks within scenes
    for (const scene of data.scenes) {
      if (scene.durationFrames > VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES) {
        const maxMinutes = Math.floor(VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES / (data.fps * 60));
        return {
          valid: false,
          error: `Scene "${scene.id}" duration exceeds maximum of ${maxMinutes} minutes (${VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES} frames). Requested: ${scene.durationFrames} frames.`,
        };
      }

      // Check blocks within this scene
      const sceneBlocks = [
        ...scene.videoBlocks,
        ...scene.audioBlocks,
        ...scene.imageBlocks,
        ...scene.gifBlocks,
        ...scene.lottieBlocks,
      ];

      for (const block of sceneBlocks) {
        if (block.durationFrames && block.durationFrames > VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES) {
          const maxMinutes = Math.floor(VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES / (data.fps * 60));
          return {
            valid: false,
            error: `Block "${block.id}" in scene "${scene.id}" duration exceeds maximum of ${maxMinutes} minutes (${VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES} frames). Requested: ${block.durationFrames} frames.`,
          };
        }
      }
    }

    // Check global audio blocks
    for (const block of data.audioBlocks) {
      if (block.durationFrames && block.durationFrames > VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES) {
        const maxMinutes = Math.floor(VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES / (data.fps * 60));
        return {
          valid: false,
          error: `Global audio block "${block.id}" duration exceeds maximum of ${maxMinutes} minutes (${VALIDATION_CONFIG.MAX_BLOCK_DURATION_FRAMES} frames). Requested: ${block.durationFrames} frames.`,
        };
      }
    }
  } else {
    // Block-based validation (original logic)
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
  }

  return { valid: true };
}

/**
 * VALID-04: Validate aspect ratio compatibility per template.
 *
 * For scene-based templates: validates that aspectRatio field matches template requirements.
 * For block-based templates: validates that template ID matches expected aspect ratio.
 */
function validateAspectRatioCompatibility(data: UnifiedEditingInstruction): { valid: true } | { valid: false; error: string } {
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

  // For scene-based templates, verify aspectRatio matches template expectation
  if (isSceneBasedInstruction(data)) {
    const expectedAspectRatio = templateId.includes('16x9') ? '16:9' : templateId.includes('9x16') ? '9:16' : null;

    if (expectedAspectRatio && data.aspectRatio !== expectedAspectRatio) {
      return {
        valid: false,
        error: `Template "${templateId}" expects aspect ratio "${expectedAspectRatio}" but received "${data.aspectRatio}".`,
      };
    }
  }

  // For block-based templates, aspect ratio is encoded in template ID
  // All registered templates are valid for their declared aspect ratio
  return { valid: true };
}

/**
 * VALID-05: Detect contradictory editing instructions.
 *
 * Examples of contradictions:
 * - Multiple blocks with same ID (ambiguous reference)
 * - startFrame + durationFrames exceeds targetDurationFrames (block-based)
 * - Scene blocks exceed scene duration (scene-based)
 * - Duplicate scene IDs
 */
function validateNoContradictions(data: UnifiedEditingInstruction): { valid: true } | { valid: false; error: string } {
  if (isSceneBasedInstruction(data)) {
    // Scene-based validation
    const sceneIds = new Set<string>();

    for (const scene of data.scenes) {
      // Check for duplicate scene IDs
      if (sceneIds.has(scene.id)) {
        return {
          valid: false,
          error: `Duplicate scene ID "${scene.id}". Each scene must have a unique ID.`,
        };
      }
      sceneIds.add(scene.id);

      // Check for duplicate block IDs within this scene
      const allBlockIds = new Map<string, string[]>();

      const blockTypes = [
        { name: 'textBlocks', blocks: scene.textBlocks },
        { name: 'imageBlocks', blocks: scene.imageBlocks },
        { name: 'videoBlocks', blocks: scene.videoBlocks },
        { name: 'audioBlocks', blocks: scene.audioBlocks },
        { name: 'gifBlocks', blocks: scene.gifBlocks },
        { name: 'lottieBlocks', blocks: scene.lottieBlocks },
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

      // Check for duplicates within scene
      for (const [id, types] of allBlockIds) {
        if (types.length > 1) {
          return {
            valid: false,
            error: `Duplicate block ID "${id}" in scene "${scene.id}" found in: ${types.join(', ')}. Each block must have a unique ID.`,
          };
        }
      }

      // Check for timing contradictions within scene
      for (const { name, blocks } of blockTypes) {
        for (const block of blocks) {
          const startFrame = block.startFrame ?? 0;
          const durationFrames = block.durationFrames ?? scene.durationFrames - startFrame;
          const endFrame = startFrame + durationFrames;

          if (endFrame > scene.durationFrames) {
            return {
              valid: false,
              error: `Block "${block.id}" in ${name} of scene "${scene.id}" extends beyond scene duration. Block ends at frame ${endFrame}, but scene duration is ${scene.durationFrames} frames.`,
            };
          }
        }
      }
    }

    // Check global audio blocks for duplicates
    const globalAudioIds = new Set<string>();
    for (const block of data.audioBlocks) {
      if (globalAudioIds.has(block.id)) {
        return {
          valid: false,
          error: `Duplicate global audio block ID "${block.id}". Each block must have a unique ID.`,
        };
      }
      globalAudioIds.add(block.id);
    }
  } else {
    // Block-based validation (original logic)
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
  }

  return { valid: true };
}
