---
phase: quick-006
plan: 006
subsystem: api
tags: [fastify, zod, validation, schema, scene-based-templates]

# Dependency graph
requires:
  - phase: quick-004
    provides: Template-specific schema registry for API validation
  - phase: quick-005
    provides: LessonVideo16x9 scene-based template with schema
provides:
  - Permissive route-level validation allowing template-specific fields
  - Fixed validation functions supporting both block and scene-based templates
  - Scene-based templates can now submit render requests via API
affects: [all future templates, api consumers]

# Tech tracking
tech-stack:
  added: []
  patterns: [permissive-route-validation, template-specific-validation]

key-files:
  created: []
  modified:
    - src/shared/schemas.ts
    - src/api/routes/render.ts
    - src/api/validation/extended-validation.ts

key-decisions:
  - "Route-level validation is permissive (templateId/version only), full validation delegated to validateRenderRequest()"
  - "Extended validation functions handle both block-based and scene-based templates with optional array checks"

patterns-established:
  - "Two-layer validation: permissive route schema + strict template-specific schema via registry"
  - "Validation functions check for property existence before iteration to support multiple template formats"

# Metrics
duration: 5min
completed: 2026-01-22
---

# Quick Task 006: Fix API Schema Validation to Accept LessonVideo16x9

**Permissive route-level validation delegates to template-specific schemas, fixing scene-based template rejection**

## Performance

- **Duration:** 5 min
- **Started:** 2026-01-22T07:20:09Z
- **Completed:** 2026-01-22T07:24:43Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Created permissive renderRequestSchema allowing template-specific fields through route validation
- Updated render route to use renderRequestSchema instead of strict unifiedEditingInstructionSchema
- Fixed extended validation functions to support both block-based and scene-based templates
- Verified scene-based LessonVideo16x9 requests are accepted and validated correctly

## Task Commits

Each task was committed atomically:

1. **Task 1: Create permissive route-level schema** - `ae0915bb` (feat)
2. **Task 2: Update render route to use permissive schema** - `4df441d3` (fix)

## Files Created/Modified
- `src/shared/schemas.ts` - Added renderRequestSchema with .passthrough() for permissive validation
- `src/api/routes/render.ts` - Changed route body schema from unifiedEditingInstructionSchema to renderRequestSchema
- `src/api/validation/extended-validation.ts` - Fixed validateDurationLimits and validateNoContradictions to handle optional block arrays

## Decisions Made
- Route-level validation is permissive (only checks templateId and version), delegating full validation to validateRenderRequest() which uses the schema registry
- Extended validation functions use optional chaining (`|| []`) to support templates without block arrays (scene-based templates)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed validation functions crashing on scene-based templates**
- **Found during:** Task 2 (Testing scene-based request)
- **Issue:** validateDurationLimits and validateNoContradictions assumed block arrays always exist, causing "not iterable" error for scene-based templates
- **Fix:** Added `|| []` safety checks for all block arrays and added scene-specific validation logic
- **Files modified:** src/api/validation/extended-validation.ts
- **Verification:** Scene-based request accepted with 202 response and job ID
- **Committed in:** 4df441d3 (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Bug fix necessary for scene-based templates to work. No scope creep.

## Issues Encountered
- Server caching required force restart to load updated validation code
- Tested with LessonVideo16x9 scene-based template successfully, backward compatibility maintained for block-based templates

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- API now fully supports both block-based and scene-based template formats
- Template-specific validation working correctly via schema registry
- Ready for additional scene-based templates to be registered

---
*Phase: quick-006*
*Completed: 2026-01-22*
