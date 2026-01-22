---
phase: quick-005
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/compositions/LessonVideo16x9/ (restored)
  - src/compositions/Educational16x9/ (deleted)
  - src/compositions/Educational9x16/ (deleted)
  - src/shared/registry.ts
  - src/shared/schema-registry.ts
  - src/Root.tsx
autonomous: true

must_haves:
  truths:
    - "LessonVideo16x9 template is available for rendering"
    - "Educational templates are fully removed from codebase"
    - "API can validate lesson-video-16x9 template requests"
  artifacts:
    - path: "src/compositions/LessonVideo16x9/index.tsx"
      provides: "LessonVideo16x9 composition component"
    - path: "src/compositions/LessonVideo16x9/schema.ts"
      provides: "lessonVideoSchema for validation"
    - path: "src/shared/registry.ts"
      provides: "lesson-video-16x9 in templateRegistry"
      contains: "lesson-video-16x9"
    - path: "src/shared/schema-registry.ts"
      provides: "lessonVideoSchema registration"
      contains: "lesson-video-16x9"
  key_links:
    - from: "src/Root.tsx"
      to: "src/compositions/LessonVideo16x9"
      via: "Composition registration with lessonVideoSchema"
    - from: "src/shared/schema-registry.ts"
      to: "src/compositions/LessonVideo16x9/schema.ts"
      via: "registerTemplateSchema('lesson-video-16x9', lessonVideoSchema)"
---

<objective>
Restore LessonVideo16x9 template and remove educational templates.

Purpose: Clean up template architecture by keeping only the scene-based LessonVideo16x9 template and removing the legacy block-based educational templates.

Output: Single working template (lesson-video-16x9) properly registered in all systems.
</objective>

<context>
Git restoration reference:
- LessonVideo16x9 deleted in: c656a0b (quick-004)
- Restore from: eb505ac (commit before deletion)
- Command: `git checkout eb505ac -- src/compositions/LessonVideo16x9/`

Current registry state (to update):
- `src/shared/registry.ts` - has educational-16x9, educational-9x16; needs lesson-video-16x9
- `src/shared/schema-registry.ts` - registers educational schemas; needs lessonVideoSchema
- `src/Root.tsx` - renders Educational16x9, Educational9x16; needs LessonVideo16x9
</context>

<tasks>

<task type="auto">
  <name>Task 1: Restore LessonVideo16x9 and delete Educational templates</name>
  <files>
    src/compositions/LessonVideo16x9/ (restore)
    src/compositions/Educational16x9/ (delete)
    src/compositions/Educational9x16/ (delete)
  </files>
  <action>
    1. Restore LessonVideo16x9 from git history:
       ```bash
       git checkout eb505ac -- src/compositions/LessonVideo16x9/
       ```

    2. Delete Educational template directories:
       ```bash
       rm -rf src/compositions/Educational16x9/
       rm -rf src/compositions/Educational9x16/
       ```

    3. Verify structure:
       - LessonVideo16x9/ should have: index.tsx, schema.ts, metadata.ts, components/, scenes/
       - Educational16x9/ and Educational9x16/ should be gone
  </action>
  <verify>
    ```bash
    ls src/compositions/
    # Should show only LessonVideo16x9
    ls src/compositions/LessonVideo16x9/
    # Should show: components, index.tsx, metadata.ts, scenes, schema.ts
    ```
  </verify>
  <done>LessonVideo16x9 restored, Educational templates deleted</done>
</task>

<task type="auto">
  <name>Task 2: Update all registries</name>
  <files>
    src/shared/registry.ts
    src/shared/schema-registry.ts
  </files>
  <action>
    1. Update `src/shared/registry.ts`:
       - Remove educational-16x9 and educational-9x16 entries from templateRegistry
       - Add lesson-video-16x9 entry:
         ```typescript
         {
           templateId: 'lesson-video-16x9',
           version: '1.0.0',
           compositionId: 'lesson-video-16x9-v1-0-0',
         },
         ```

    2. Update `src/shared/schema-registry.ts`:
       - Remove educational schema registrations
       - Import lessonVideoSchema from LessonVideo16x9/schema.ts
       - Register lesson-video-16x9:
         ```typescript
         import { lessonVideoSchema } from '../compositions/LessonVideo16x9/schema';
         registerTemplateSchema('lesson-video-16x9', lessonVideoSchema);
         ```
       - Remove unused editingInstructionSchema import if no longer needed
  </action>
  <verify>
    ```bash
    grep -n "lesson-video-16x9" src/shared/registry.ts
    # Should find the registry entry
    grep -n "educational" src/shared/registry.ts
    # Should find nothing
    grep -n "lesson-video-16x9" src/shared/schema-registry.ts
    # Should find the schema registration
    ```
  </verify>
  <done>Registry entries updated: lesson-video-16x9 registered, educational removed</done>
</task>

<task type="auto">
  <name>Task 3: Update Root.tsx Remotion composition</name>
  <files>src/Root.tsx</files>
  <action>
    1. Remove Educational16x9 and Educational9x16 imports
    2. Import LessonVideo16x9 and its schema/metadata:
       ```typescript
       import { LessonVideo16x9 } from './compositions/LessonVideo16x9';
       import { lessonVideoSchema } from './compositions/LessonVideo16x9/schema';
       import { calculateMetadata } from './compositions/LessonVideo16x9/metadata';
       ```

    3. Remove both Educational Composition elements

    4. Add LessonVideo16x9 Composition:
       ```typescript
       <Composition
         id={`lesson-video-16x9-v${TEMPLATE_VERSION_ID}`}
         component={LessonVideo16x9}
         durationInFrames={300}
         fps={30}
         width={1920}
         height={1080}
         schema={lessonVideoSchema}
         calculateMetadata={calculateMetadata}
         defaultProps={{
           templateId: 'lesson-video-16x9',
           version: TEMPLATE_VERSION,
           fps: 30,
           scenes: [
             {
               id: 'intro',
               type: 'intro',
               durationInSeconds: 5,
               enabled: true,
             },
           ],
         }}
       />
       ```
       Note: defaultProps must satisfy lessonVideoSchema minimum requirements (at least 1 scene).

    5. Run TypeScript check to verify no import errors:
       ```bash
       npx tsc --noEmit
       ```
  </action>
  <verify>
    ```bash
    npx tsc --noEmit
    # No errors
    grep -n "LessonVideo16x9" src/Root.tsx
    # Should find import and usage
    grep -n "Educational" src/Root.tsx
    # Should find nothing
    ```
  </verify>
  <done>Root.tsx updated with LessonVideo16x9 composition, Educational removed</done>
</task>

</tasks>

<verification>
Final verification:
1. TypeScript compiles: `npx tsc --noEmit`
2. Only LessonVideo16x9 exists: `ls src/compositions/`
3. Registry has lesson-video-16x9: `grep "lesson-video-16x9" src/shared/registry.ts`
4. Schema registry has lesson-video-16x9: `grep "lesson-video-16x9" src/shared/schema-registry.ts`
5. No educational references remain: `grep -r "educational" src/`
</verification>

<success_criteria>
- LessonVideo16x9 template fully restored with all files (index.tsx, schema.ts, metadata.ts, components/, scenes/)
- Educational16x9 and Educational9x16 directories deleted
- registry.ts has only lesson-video-16x9 entry
- schema-registry.ts registers lessonVideoSchema for lesson-video-16x9
- Root.tsx renders only LessonVideo16x9 composition
- TypeScript compiles without errors
- No references to "educational" templates remain in src/
</success_criteria>

<output>
After completion, create `.planning/quick/005-restore-lessonvideo16x9-and-delete-educa/005-SUMMARY.md`
</output>
