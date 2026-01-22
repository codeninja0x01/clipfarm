import { z } from 'zod';
import {
  textBlockSchema,
  imageBlockSchema,
  videoBlockSchema,
  audioBlockSchema,
  gifBlockSchema,
  lottieBlockSchema,
  captionBlockSchema,
  editingInstructionSchema,
  sceneBasedEditingInstructionSchema,
  unifiedEditingInstructionSchema,
  sceneSchema,
} from './schemas';

/**
 * TypeScript types inferred from Zod schemas
 * These types provide type safety throughout the application
 */

export type TextBlock = z.infer<typeof textBlockSchema>;
export type ImageBlock = z.infer<typeof imageBlockSchema>;
export type VideoBlock = z.infer<typeof videoBlockSchema>;
export type AudioBlock = z.infer<typeof audioBlockSchema>;
export type GifBlock = z.infer<typeof gifBlockSchema>;
export type LottieBlock = z.infer<typeof lottieBlockSchema>;
export type CaptionBlock = z.infer<typeof captionBlockSchema>;

// Block-based editing instruction (legacy educational templates)
export type EditingInstruction = z.infer<typeof editingInstructionSchema>;

// Scene-based editing instruction (lesson video templates)
export type SceneBasedEditingInstruction = z.infer<typeof sceneBasedEditingInstructionSchema>;

// Scene type
export type Scene = z.infer<typeof sceneSchema>;

// Unified type that accepts both formats
export type UnifiedEditingInstruction = z.infer<typeof unifiedEditingInstructionSchema>;

/**
 * Type guard to check if an editing instruction is scene-based
 */
export function isSceneBasedInstruction(
  instruction: UnifiedEditingInstruction
): instruction is SceneBasedEditingInstruction {
  return 'scenes' in instruction;
}
