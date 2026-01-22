import { z } from 'zod';
import { editingInstructionSchema } from './schemas';

/**
 * Template Schema Registry
 *
 * Maps templateId to its Zod validation schema.
 * Each template owns its schema definition - this registry provides
 * the lookup mechanism for API validation.
 *
 * Why separate from template registry (registry.ts)?
 * - registry.ts: templateId + version -> compositionId (for Remotion)
 * - schema-registry.ts: templateId -> validation schema (for API)
 *
 * Future templates register their schemas here. For example:
 * - music-video-16x9: verse, chorus, bridge scene types
 * - job-interview-16x9: greeting, question, answer scene types
 */

// Type for any template schema (must have templateId and version)
type TemplateSchema = z.ZodType<{
  templateId: string;
  version: string;
  [key: string]: unknown;
}>;

// Registry map: templateId -> schema
const schemaRegistry = new Map<string, TemplateSchema>();

/**
 * Register a template's validation schema.
 * Call this when defining a new template.
 */
export function registerTemplateSchema(templateId: string, schema: TemplateSchema): void {
  if (schemaRegistry.has(templateId)) {
    throw new Error(`Schema already registered for template "${templateId}"`);
  }
  schemaRegistry.set(templateId, schema);
}

/**
 * Get validation schema for a template.
 * Returns undefined if template not registered.
 */
export function getTemplateSchema(templateId: string): TemplateSchema | undefined {
  return schemaRegistry.get(templateId);
}

/**
 * Check if a template has a registered schema.
 */
export function hasTemplateSchema(templateId: string): boolean {
  return schemaRegistry.has(templateId);
}

/**
 * Get all registered template IDs (for error messages).
 */
export function getRegisteredTemplateIds(): string[] {
  return Array.from(schemaRegistry.keys());
}

// ============================================================================
// REGISTER BUILT-IN TEMPLATES
// ============================================================================

// Educational templates use the shared editingInstructionSchema
// Both 16:9 and 9:16 accept the same schema - only layout differs
registerTemplateSchema('educational-16x9', editingInstructionSchema);
registerTemplateSchema('educational-9x16', editingInstructionSchema);
