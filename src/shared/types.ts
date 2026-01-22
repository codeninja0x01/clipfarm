import { z } from 'zod';
import {
  textBlockSchema,
  imageBlockSchema,
  videoBlockSchema,
  audioBlockSchema,
  gifBlockSchema,
  lottieBlockSchema,
  captionBlockSchema,
  globalCaptionSchema,
  captionStyleSchema,
  captionAnimationSchema,
  captionPositionSchema,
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

// Global caption types (enhanced with styling and animations)
export type GlobalCaption = z.infer<typeof globalCaptionSchema>;
export type CaptionStyle = z.infer<typeof captionStyleSchema>;
export type CaptionAnimation = z.infer<typeof captionAnimationSchema>;
export type CaptionPosition = z.infer<typeof captionPositionSchema>;

// Block-based editing instruction (educational templates)
export type EditingInstruction = z.infer<typeof editingInstructionSchema>;

// Unified type (currently same as EditingInstruction)
export type UnifiedEditingInstruction = z.infer<typeof unifiedEditingInstructionSchema>;
