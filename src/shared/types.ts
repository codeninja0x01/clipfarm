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
  unifiedEditingInstructionSchema,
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

// Block-based editing instruction (educational templates)
export type EditingInstruction = z.infer<typeof editingInstructionSchema>;

// Unified type (currently same as EditingInstruction)
export type UnifiedEditingInstruction = z.infer<typeof unifiedEditingInstructionSchema>;
