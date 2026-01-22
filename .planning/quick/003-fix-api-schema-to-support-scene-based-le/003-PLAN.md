---
phase: quick-003
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/shared/schemas.ts
autonomous: true

must_haves:
  truths:
    - "Scene-based templates (lesson-video-16x9) pass API validation"
    - "Block-based templates (educational-16x9, educational-9x16) continue to work"
    - "Validation rejects invalid scene structures with clear errors"
  artifacts:
    - path: "src/shared/schemas.ts"
      provides: "Unified editing instruction schema supporting both formats"
      contains: "sceneBasedEditingInstructionSchema"
  key_links:
    - from: "src/shared/schemas.ts"
      to: "sceneSchema"
      via: "scenes array in scene-based schema"
      pattern: "z\\.array\\(sceneSchema\\)"
---

<objective>
Fix API schema validation to support scene-based templates like LessonVideo16x9.

Purpose: The current editingInstructionSchema rejects scene-based payloads with "Unrecognized key(s) in object: 'aspectRatio', 'scenes'" because it only supports block-based formats.

Output: A unified schema that validates both legacy block-based and new scene-based editing instructions.
</objective>

<execution_context>
@~/.claude/get-shit-done/workflows/execute-plan.md
@~/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/STATE.md
@src/shared/schemas.ts
@src/shared/registry.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add scene-based editing instruction schema</name>
  <files>src/shared/schemas.ts</files>
  <action>
After the existing scene schemas (around line 337), add a new schema for scene-based editing instructions:

1. Create `sceneBasedEditingInstructionSchema` with:
   - templateId: string (required)
   - version: semver string (required)
   - aspectRatio: enum ['16:9', '9:16'] (required for scene-based)
   - fps: number with default 30
   - scenes: z.array(sceneSchema).min(1) (required, at least one scene)
   - audioBlocks: z.array(audioBlockSchema).default([]) - for global audio like background music
   - captionBlock: captionBlockSchema.optional() - for global captions
   - metadata: z.record(z.unknown()).optional()
   - webhookUrl: z.string().url().optional()
   - Use .strict() to maintain EDIT-04 enforcement

2. Create `unifiedEditingInstructionSchema` as a discriminated union OR use z.union with refinement:
   - Option A (simpler): Use z.union([editingInstructionSchema, sceneBasedEditingInstructionSchema])
   - The union will try block-based first, then scene-based
   - Both schemas are .strict() so invalid payloads fail clearly

3. Update `validateEditingInstruction` function to use the unified schema instead of just editingInstructionSchema.

4. Export the new schemas alongside existing ones.
  </action>
  <verify>
Run TypeScript compilation: `npx tsc --noEmit`
  </verify>
  <done>
- sceneBasedEditingInstructionSchema exists and accepts aspectRatio + scenes
- unifiedEditingInstructionSchema combines both formats
- validateEditingInstruction uses the unified schema
- TypeScript compiles without errors
  </done>
</task>

<task type="auto">
  <name>Task 2: Add schema tests for both formats</name>
  <files>src/shared/schemas.test.ts</files>
  <action>
Add test cases to verify both schema formats work:

1. Test scene-based payload validation:
```typescript
const sceneBasedPayload = {
  templateId: 'lesson-video-16x9',
  version: '1.0.0',
  aspectRatio: '16:9',
  fps: 30,
  scenes: [
    {
      id: 'intro-1',
      type: 'intro',
      enabled: true,
      durationFrames: 150,
      title: 'Test Lesson',
      textBlocks: [],
      imageBlocks: [],
      videoBlocks: [],
      audioBlocks: [],
      gifBlocks: [],
      lottieBlocks: [],
    }
  ],
};
```

2. Test that block-based payloads still work (existing educational templates)

3. Test that mixed/invalid payloads are rejected:
   - Payload with both `scenes` and top-level `textBlocks` should fail
   - Payload with `scenes` but missing `aspectRatio` should fail
   - Block-based payload with extra `aspectRatio` field should fail

Note: If schemas.test.ts doesn't exist, create it with proper test setup using vitest.
  </action>
  <verify>
Run tests: `npm test -- src/shared/schemas.test.ts`
  </verify>
  <done>
- Scene-based payloads pass validation
- Block-based payloads continue to pass
- Invalid/mixed payloads are properly rejected
- All tests pass
  </done>
</task>

</tasks>

<verification>
- `npx tsc --noEmit` passes (no type errors)
- `npm test -- src/shared/schemas.test.ts` passes
- Manual test: Import validateEditingInstruction and test with scene-based payload in REPL or scratch file
</verification>

<success_criteria>
- LessonVideo16x9 template payloads with `aspectRatio` and `scenes` pass API validation
- Educational-16x9 and educational-9x16 templates continue to work unchanged
- Clear error messages for invalid payloads
- TypeScript types correctly infer the payload shape
</success_criteria>

<output>
After completion, create `.planning/quick/003-fix-api-schema-to-support-scene-based-le/003-SUMMARY.md`
</output>
