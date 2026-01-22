---
id: quick-004
type: quick
status: planned
created: 2026-01-22
files_modified:
  - src/compositions/LessonVideo16x9/ (DELETE)
  - src/Root.tsx
  - src/shared/registry.ts
  - src/shared/schemas.ts
  - src/shared/types.ts
  - src/shared/schema-registry.ts (NEW)
  - src/api/validation/extended-validation.ts
  - src/api/routes/render.ts
  - docs/SCENE-COMPOSITION.md (DELETE)
---

<objective>
Refactor to template-specific scene schemas by deleting LessonVideo16x9 and creating a registry system that maps templateId to schema validator.

Purpose: Enable future templates (music video, job interview) to define their own scene types without polluting shared schemas. Current approach where all scene types live in global schemas.ts doesn't scale.

Output: Clean shared/schemas.ts with only content block definitions, new schema-registry.ts for template-specific validation, updated API validation using registry lookup.
</objective>

<context>
@.planning/STATE.md
@src/shared/schemas.ts
@src/shared/registry.ts
@src/shared/types.ts
@src/compositions/LessonVideo16x9/schema.ts
@src/api/validation/extended-validation.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Delete LessonVideo16x9 Template and Scene Schemas</name>
  <files>
    src/compositions/LessonVideo16x9/ (DELETE entire directory)
    src/Root.tsx
    src/shared/registry.ts
    src/shared/schemas.ts
    src/shared/types.ts
    docs/SCENE-COMPOSITION.md (DELETE)
  </files>
  <action>
    1. Delete entire LessonVideo16x9 directory:
       `rm -rf src/compositions/LessonVideo16x9/`

    2. Delete SCENE-COMPOSITION.md documentation:
       `rm docs/SCENE-COMPOSITION.md`

    3. Update src/Root.tsx:
       - Remove import: `import { LessonVideo16x9 } from './compositions/LessonVideo16x9';`
       - Remove import: `import { lessonVideoSchema } from './compositions/LessonVideo16x9/schema';`
       - Remove import: `import { calculateMetadata as calcLesson16x9 } from './compositions/LessonVideo16x9/metadata';`
       - Remove entire `<Composition id="lesson-video-16x9-v..." />` block (lines 93-139)

    4. Update src/shared/registry.ts:
       - Remove the lesson-video-16x9 entry from templateRegistry array:
         ```typescript
         {
           templateId: 'lesson-video-16x9',
           version: '1.0.0',
           compositionId: 'lesson-video-16x9-v1-0-0',
         },
         ```

    5. Update src/shared/schemas.ts - DELETE all scene-related code (lines 236-400):
       - DELETE sceneTypeEnum (line 244-252)
       - DELETE backgroundSchema (line 258-262)
       - DELETE baseSceneSchema (line 268-281)
       - DELETE introSceneSchema, teachingSceneSchema, quizSceneSchema, answerSceneSchema, outroSceneSchema, exampleSceneSchema, transitionSceneSchema
       - DELETE sceneSchema discriminated union (lines 329-337)
       - DELETE sceneBasedEditingInstructionSchema (lines 349-388)
       - UPDATE unifiedEditingInstructionSchema to just be: `export const unifiedEditingInstructionSchema = editingInstructionSchema;`
       - Keep ONLY: content block schemas (text, image, video, audio, gif, lottie, caption), editingInstructionSchema, validateEditingInstruction

    6. Update src/shared/types.ts:
       - Remove imports: sceneBasedEditingInstructionSchema, sceneSchema
       - Remove exports: SceneBasedEditingInstruction, Scene
       - Remove isSceneBasedInstruction type guard function
       - UnifiedEditingInstruction becomes just EditingInstruction (or keep as alias)
  </action>
  <verify>
    - `ls src/compositions/LessonVideo16x9 2>&1` returns "No such file or directory"
    - `grep -r "LessonVideo16x9" src/` returns no matches
    - `grep -r "sceneSchema" src/shared/` returns no matches
    - `grep -r "isSceneBasedInstruction" src/` returns no matches
    - `npx tsc --noEmit` passes (no type errors)
  </verify>
  <done>
    LessonVideo16x9 template fully deleted. All scene-related code removed from shared schemas. Only block-based educational templates remain. shared/schemas.ts contains only content block definitions.
  </done>
</task>

<task type="auto">
  <name>Task 2: Create Template Schema Registry</name>
  <files>
    src/shared/schema-registry.ts (NEW)
    src/shared/registry.ts
  </files>
  <action>
    Create src/shared/schema-registry.ts with template schema registration:

    ```typescript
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
    ```

    This provides:
    - Clean registration API for future templates
    - Lookup function for API validation
    - Built-in registration for existing Educational templates
    - Clear separation: registry.ts = Remotion routing, schema-registry.ts = API validation
  </action>
  <verify>
    - File exists: `ls src/shared/schema-registry.ts`
    - Exports correct functions: `grep -E "export function (register|get|has)" src/shared/schema-registry.ts`
    - Educational templates registered: `grep "registerTemplateSchema.*educational" src/shared/schema-registry.ts`
    - `npx tsc --noEmit` passes
  </verify>
  <done>
    Template schema registry created with registration API. Educational templates registered. Future templates can call registerTemplateSchema() with their own scene-based schemas.
  </done>
</task>

<task type="auto">
  <name>Task 3: Update API Validation to Use Schema Registry</name>
  <files>
    src/api/validation/extended-validation.ts
    src/api/routes/render.ts
  </files>
  <action>
    1. Update src/api/validation/extended-validation.ts:

       - Update imports:
         ```typescript
         import { getTemplateSchema, hasTemplateSchema, getRegisteredTemplateIds } from '../../shared/schema-registry';
         import { templateRegistry } from '../../shared/registry';
         import type { EditingInstruction } from '../../shared/types';
         // Remove: isSceneBasedInstruction import
         ```

       - Change ValidationResult data type from UnifiedEditingInstruction to EditingInstruction

       - Rewrite validateRenderRequest to use schema registry:
         ```typescript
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
             // ... existing Zod error handling ...
           }

           const data = parseResult.data as EditingInstruction;

           // Step 3: Template version validation (registry check)
           // ... existing validateTemplateVersion logic ...

           // Step 4: Duration limits (simplified - no scene-based branch)
           // ... keep block-based validation only ...

           // Step 5: Aspect ratio (simplified)
           // ... keep block-based validation only ...

           // Step 6: Contradictions (simplified)
           // ... keep block-based validation only ...

           return { success: true, data };
         }
         ```

       - Remove ALL isSceneBasedInstruction() branches from:
         - validateDurationLimits (remove scene-based section lines 99-151)
         - validateAspectRatioCompatibility (remove scene-based section lines 200-208)
         - validateNoContradictions (remove scene-based section lines 226-300)

       - Keep only block-based validation logic (the "else" branches become the main logic)

    2. Update src/api/routes/render.ts:
       - Change import from unifiedEditingInstructionSchema to editingInstructionSchema
       - OR: Create a dynamic schema that uses registry lookup for OpenAPI docs
       - Simplest approach: Keep using editingInstructionSchema for Fastify schema (works for all current templates)
  </action>
  <verify>
    - No isSceneBasedInstruction references: `grep "isSceneBasedInstruction" src/api/` returns empty
    - No scene-based code paths: `grep -n "scene" src/api/validation/extended-validation.ts` returns empty or minimal
    - `npx tsc --noEmit` passes
    - `npm test` passes (existing tests should work - they use educational templates)
    - Manual test: POST to /api/v1/render with educational-16x9 payload succeeds
  </verify>
  <done>
    API validation uses schema registry for template-specific validation. Scene-based validation paths removed. Clean, extensible validation that future templates can plug into by registering their schemas.
  </done>
</task>

</tasks>

<verification>
After all tasks:
- `npm run build` succeeds
- `npm test` passes
- `npx tsc --noEmit` passes
- No references to LessonVideo16x9: `grep -r "LessonVideo16x9" src/`
- No scene schemas in shared: `grep -E "sceneSchema|sceneTypeEnum" src/shared/`
- Schema registry exists and exports: `grep "export function" src/shared/schema-registry.ts`
- API validation works: Start server, POST educational-16x9 request
</verification>

<success_criteria>
1. LessonVideo16x9 template completely deleted (no traces in codebase)
2. All scene-related code removed from src/shared/schemas.ts
3. New schema-registry.ts provides templateId -> schema lookup
4. Educational templates registered and working
5. API validation uses registry-based schema lookup
6. All tests pass, build succeeds
7. Foundation ready for future template-specific scene schemas
</success_criteria>

<output>
After completion, create `.planning/quick/004-refactor-to-template-specific-scene-sche/004-SUMMARY.md`
</output>
