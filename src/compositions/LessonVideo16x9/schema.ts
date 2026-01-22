import { z } from 'zod';
import {
  globalCaptionSchema,
  textBlockSchema,
  imageBlockSchema,
  videoBlockSchema,
  audioBlockSchema,
  gifBlockSchema,
  lottieBlockSchema,
} from '../../shared/schemas';

/**
 * LessonVideo 16:9 Template Schema
 *
 * Scene-based composition where n8n controls which scenes to include,
 * their order, and their duration. Each scene can have its own background
 * and contains its own content blocks.
 *
 * This template owns its scene type definitions - other templates
 * (music videos, job interviews) will define their own scene types.
 */

// ============================================================================
// SCENE TYPE DEFINITIONS (Template-Specific)
// ============================================================================

/**
 * Scene types for lesson videos.
 * Each template defines its own scene types.
 */
export const sceneTypeEnum = z.enum([
  'intro',
  'teaching',
  'quiz',
  'answer',
  'outro',
  'example',
  'transition',
]);

/**
 * Background options for scenes.
 */
export const backgroundSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('color'), value: z.string().regex(/^#[0-9a-fA-F]{6}$/) }).strict(),
  z.object({ type: z.literal('image'), url: z.string().url() }).strict(),
  z.object({ type: z.literal('video'), url: z.string().url(), volume: z.number().min(0).max(1).optional() }).strict(),
]);

/**
 * Base scene schema - all scene types extend this.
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
 * Discriminated union of all scene types for this template.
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

// ============================================================================
// TEMPLATE SCHEMA
// ============================================================================
export const lessonVideoSchema = z.object({
  templateId: z.literal('lesson-video-16x9'),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Must be semver format'),
  aspectRatio: z.enum(['16:9']).describe('Aspect ratio - this template only supports 16:9'),
  fps: z.number().int().positive().default(30),

  // Dynamic scenes array - n8n controls order and inclusion
  scenes: z.array(sceneSchema).min(1).describe('Ordered array of scenes to render'),

  // Global audio (background music, main voiceover)
  globalAudioUrl: z.string().url().optional().describe('Background audio for entire video'),
  globalAudioVolume: z.number().min(0).max(1).default(0.3),

  // Global captions with styling and animations
  captions: globalCaptionSchema.optional().describe('Global captions with customizable styling'),

  // Webhook and metadata
  webhookUrl: z.string().url().optional(),
  metadata: z.record(z.unknown()).optional(),
}).strict();

export type LessonVideoProps = z.infer<typeof lessonVideoSchema>;
export type Scene = z.infer<typeof sceneSchema>;
