---
type: quick
id: quick-004
subsystem: api
tags: [zod, validation, schema-registry, refactoring]

# Dependency graph
requires:
  - quick-003: Scene-based API schema support (now removed)
provides:
  - Template-specific schema registry system
  - Clean shared schemas with only block-based definitions
  - Foundation for future template-specific validation
affects: [future-templates, api-validation, template-system]

# Tech tracking
tech-stack:
  added: []
  patterns: [schema-registry-pattern, template-specific-validation]

key-files:
  created:
    - src/shared/schema-registry.ts
  modified:
    - src/shared/schemas.ts
    - src/shared/types.ts
    - src/api/validation/extended-validation.ts
    - src/Root.tsx
    - src/shared/registry.ts
    - src/shared/schemas.test.ts
  deleted:
    - src/compositions/LessonVideo16x9/ (entire directory)
    - docs/SCENE-COMPOSITION.md

key-decisions:
  - "Template schemas owned by templates, registered in schema-registry.ts for API validation lookup"
  - "Separation: registry.ts for Remotion routing (templateId+version→compositionId), schema-registry.ts for API validation (templateId→schema)"
  - "LessonVideo16x9 deleted - scene-based composition deferred to future templates with proper architecture"

patterns-established:
  - "Schema Registry Pattern: Templates register their validation schemas via registerTemplateSchema()"
  - "Template-specific validation: API looks up schema by templateId before validation"
  - "Clean separation: shared schemas contain only reusable content blocks, not template-specific structures"

# Metrics
duration: 13min
completed: 2026-01-22
---

# Quick Task 004: Refactor to Template-Specific Scene Schemas

**Schema registry system enables future templates to define custom scene types without polluting shared schemas**

## Performance

- **Duration:** 13 min
- **Started:** 2026-01-22T06:34:33Z
- **Completed:** 2026-01-22T06:47:43Z
- **Tasks:** 3 (executed as one atomic unit)
- **Files modified:** 18

## Accomplishments
- Deleted LessonVideo16x9 template and all scene-related code (~3200 lines removed)
- Created schema-registry.ts with template registration system
- Refactored API validation to use schema registry lookup instead of global union schemas
- Clean shared/schemas.ts now contains only reusable content block definitions
- Foundation ready for future templates (music videos, interviews) to register their own scene-based schemas

## Task Commits

All three tasks were executed as one atomic unit since they're interdependent:

1. **Task 1: Delete LessonVideo16x9 Template and Scene Schemas** - `c656a0b`
2. **Task 2: Create Template Schema Registry** - `c656a0b`
3. **Task 3: Update API Validation to Use Schema Registry** - `c656a0b`

**Combined commit:** `c656a0b` (refactor)

_Note: Tasks 1-3 were committed together because removing scene code without the registry replacement would break compilation._

## Files Created/Modified

### Created
- `src/shared/schema-registry.ts` - Template schema registration and lookup system

### Modified
- `src/shared/schemas.ts` - Removed all scene types, kept only content block schemas
- `src/shared/types.ts` - Removed Scene, SceneBasedEditingInstruction, isSceneBasedInstruction
- `src/api/validation/extended-validation.ts` - Uses schema registry, removed scene-based validation logic
- `src/Root.tsx` - Removed LessonVideo16x9 composition registration
- `src/shared/registry.ts` - Removed lesson-video-16x9 entry
- `src/shared/schemas.test.ts` - Removed scene-based tests, kept block-based tests

### Deleted
- `src/compositions/LessonVideo16x9/` - Entire directory including Layout, scenes, metadata, schema
- `docs/SCENE-COMPOSITION.md` - Scene composition documentation

## Decisions Made

**1. Schema Registry Pattern**
- Created `schema-registry.ts` to map templateId → Zod schema
- Templates register their schemas via `registerTemplateSchema(templateId, schema)`
- API validation uses `getTemplateSchema(templateId)` for template-specific validation
- Enables future templates to define custom scene types without polluting shared code

**2. Separation of Concerns**
- `registry.ts`: templateId + version → compositionId (for Remotion routing)
- `schema-registry.ts`: templateId → validation schema (for API validation)
- Clear separation between Remotion composition lookup and API validation

**3. LessonVideo16x9 Deletion Rationale**
- Scene-based composition was implemented before template-specific architecture was designed
- Keeping it would prevent clean schema registry implementation
- Future scene-based templates (music videos, interviews) will use registry pattern from the start
- Educational templates remain with block-based schemas (simpler, sufficient for current needs)

## Deviations from Plan

None - plan executed exactly as written. All three tasks completed successfully as one atomic unit.

## Issues Encountered

None. TypeScript compilation passed after changes, tests passed, API server started successfully.

## User Setup Required

None - no external service configuration required.

## Next Steps

**For future scene-based templates:**
1. Define template-specific scene types in template directory (e.g., `src/compositions/MusicVideo/schema.ts`)
2. Register schema in `schema-registry.ts`: `registerTemplateSchema('music-video-16x9', musicVideoSchema)`
3. API validation will automatically use template-specific schema
4. Keeps shared/schemas.ts clean with only reusable content blocks

**Foundation ready for:**
- Music video templates (verse, chorus, bridge scenes)
- Job interview templates (greeting, question, answer scenes)
- Tutorial templates (intro, step, demo, outro scenes)

---
*Type: quick*
*Completed: 2026-01-22*
