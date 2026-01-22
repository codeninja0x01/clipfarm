---
phase: quick
plan: 002
type: summary
subsystem: template-system
tags:
  - remotion
  - templates
  - scene-composition
  - educational-videos
  - dynamic-editing
requires: []
provides:
  - lesson-video-16x9 template v1.0.0
  - scene-level composition architecture
  - dynamic scene ordering capability
  - per-scene background support
affects:
  - n8n workflows (new template available)
  - template registry (new template registered)
tech-stack:
  added:
    - scene-based composition pattern
  patterns:
    - discriminated union for type-safe scene rendering
    - dynamic duration calculation from scene array
    - hierarchical content organization (scenes -> blocks)
key-files:
  created:
    - src/compositions/LessonVideo16x9/schema.ts
    - src/compositions/LessonVideo16x9/index.tsx
    - src/compositions/LessonVideo16x9/metadata.ts
    - src/compositions/LessonVideo16x9/components/Layout.tsx
    - src/compositions/LessonVideo16x9/scenes/IntroScene.tsx
    - src/compositions/LessonVideo16x9/scenes/TeachingScene.tsx
    - src/compositions/LessonVideo16x9/scenes/QuizScene.tsx
    - src/compositions/LessonVideo16x9/scenes/AnswerScene.tsx
    - src/compositions/LessonVideo16x9/scenes/OutroScene.tsx
    - src/compositions/LessonVideo16x9/scenes/index.ts
    - docs/SCENE-COMPOSITION.md
  modified:
    - src/shared/schemas.ts
    - src/shared/registry.ts
    - src/Root.tsx
decisions:
  - decision: "Use discriminated union for scene types"
    rationale: "Type-safe scene rendering with exhaustiveness checking"
    impact: "high"
  - decision: "Reuse TeachingScene for example and transition scene types"
    rationale: "DRY principle - example and transition scenes have similar layout needs"
    impact: "low"
  - decision: "Calculate total duration dynamically from scenes array"
    rationale: "Allows n8n to control video length by adding/removing scenes"
    impact: "high"
  - decision: "Support per-scene backgrounds (color, image, video)"
    rationale: "Enables visual variety and context-specific backgrounds"
    impact: "medium"
metrics:
  duration: 10
  completed: 2026-01-22
---

# Quick Task 002: Dynamic Scene-Level Editing for Lesson Videos

**One-liner**: Scene-based composition template enabling n8n to build educational videos from reusable scene types (intro, teaching, quiz, answer, outro) with dynamic ordering and per-scene backgrounds.

## What Was Built

Created the **LessonVideo16x9** template, a scene-based alternative to the flat block-based Educational16x9 template. This template organizes video content into distinct scenes that can be dynamically added, removed, or reordered by n8n workflows.

### Architecture

- **Scene-Level Schemas**: Extended shared schemas with scene type enum, background schema, and discriminated union for type-safe scene handling
- **Scene Components**: Individual React components for each scene type (intro, teaching, quiz, answer, outro)
- **Dynamic Rendering**: Main template component that renders scenes sequentially based on array order
- **Background Support**: Each scene can have its own background (solid color, image URL, or video URL)
- **Duration Calculation**: Total video duration calculated dynamically from sum of enabled scene durations

### Scene Types

1. **Intro**: Lesson title and subtitle with animated entrance
2. **Teaching**: Topic heading with educational content blocks
3. **Quiz**: Question display with optional multiple choice options
4. **Answer**: Correct answer reveal with optional explanation
5. **Outro**: Call-to-action with closing animation
6. **Example**: Code/demo examples (reuses teaching layout)
7. **Transition**: Scene transitions (reuses teaching layout)

### Key Features

- n8n controls which scenes to include and in what order
- Each scene has independent enable/disable flag
- Per-scene backgrounds (color, image, or video)
- Global audio and captions that play across all scenes
- Type-safe scene handling via discriminated union
- Follows existing template patterns (template-owned animations, strict schemas)

## Tasks Completed

### Task 1: Create scene-level schemas and scene type definitions

**Files**: `src/shared/schemas.ts`, `src/compositions/LessonVideo16x9/schema.ts`

- Added `sceneTypeEnum` with 7 scene types
- Created `backgroundSchema` discriminated union (color/image/video)
- Created `baseSceneSchema` with common scene properties
- Created scene-specific schemas with type discriminants (introSceneSchema, teachingSceneSchema, etc.)
- Created discriminated union `sceneSchema` for type-safe scene handling
- Created `lessonVideoSchema` for template with scenes array
- All schemas use `.strict()` for EDIT-04 compliance

**Verification**: TypeScript compilation successful

**Commit**: `ee68f02`

### Task 2: Create LessonVideo16x9 template with scene components

**Files**: Multiple scene components, Layout.tsx, index.tsx, metadata.ts, registry.ts, Root.tsx

- Created `Layout.tsx` with `SceneBackground` component that handles color/image/video backgrounds
- Created scene components: `IntroScene`, `TeachingScene`, `QuizScene`, `AnswerScene`, `OutroScene`
- Created main `LessonVideo16x9` component with `SceneRenderer` switch statement
- Created `calculateMetadata` function for dynamic duration calculation
- Updated template registry with lesson-video-16x9 v1.0.0
- Registered composition in Root.tsx with sample default props
- All components follow existing patterns (useCurrentFrame, delayRender/continueRender, template-owned animations)

**Verification**: TypeScript compilation successful, composition registered

**Commit**: `322a98a`

### Task 3: Create documentation and example payloads

**Files**: `docs/SCENE-COMPOSITION.md`

- Documented scene-level architecture and concepts
- Created scene type reference table with use cases
- Documented background options with JSON examples
- Provided 3 example n8n payloads: basic lesson, lesson with quiz, advanced multi-section
- Included dynamic scene manipulation patterns (conditional inclusion, reordering, disabling)
- Added migration guide from Educational16x9 to LessonVideo16x9
- Validated example payloads against schema

**Verification**: Example payload validation successful

**Commit**: `4f2731b`

## Decisions Made

| Decision | Rationale | Impact |
|----------|-----------|--------|
| Use discriminated union for scene types | Enables type-safe scene rendering with TypeScript exhaustiveness checking | High - enforces correct scene handling at compile time |
| Reuse TeachingScene for example and transition types | DRY principle - these scene types have similar layout needs | Low - simplifies maintenance |
| Calculate total duration dynamically from scenes array | Allows n8n to control video length by adding/removing scenes | High - core feature enabling dynamic composition |
| Support per-scene backgrounds | Enables visual variety and context-specific backgrounds for different lesson sections | Medium - enhances visual appeal and clarity |
| Use template-owned animations per scene | Consistent with template/runtime separation philosophy | High - maintains architectural consistency |

## Technical Details

### Scene Schema Structure

```typescript
// Base scene with common properties
baseSceneSchema = {
  id: string,
  type: sceneTypeEnum,
  enabled: boolean (default: true),
  durationFrames: number,
  background?: color | image | video,
  textBlocks: [...],
  imageBlocks: [...],
  // ... other block arrays
}

// Scene-specific schemas extend base
introSceneSchema = baseSceneSchema + {
  type: 'intro',
  title: string,
  subtitle?: string
}
```

### Dynamic Duration Calculation

```typescript
// metadata.ts
const totalFrames = props.scenes
  .filter(scene => scene.enabled !== false)
  .reduce((sum, scene) => sum + scene.durationFrames, 0);
```

### Scene Rendering Flow

```typescript
// index.tsx
const enabledScenes = props.scenes.filter(s => s.enabled !== false);
let currentFrame = 0;

enabledScenes.map(scene => {
  const startFrame = currentFrame;
  currentFrame += scene.durationFrames;
  return <Sequence from={startFrame} durationInFrames={scene.durationFrames}>
    <SceneRenderer scene={scene} fps={props.fps} />
  </Sequence>;
});
```

## Deviations from Plan

None - plan executed exactly as written.

## Testing

### Manual Verification

- TypeScript compilation: PASSED
- Schema validation of example payloads: PASSED (verified basic lesson payload)
- Template registered in Root.tsx: VERIFIED
- Registry contains lesson-video-16x9 v1.0.0: VERIFIED

### Not Tested

- Remotion Studio preview (would require running studio)
- Full render workflow (would require API server and worker)
- Integration with n8n (future validation)

## Next Steps

### Recommended Follow-ups

1. **Create 9:16 vertical version** (LessonVideo9x16) for mobile-first content
2. **Add more scene types** based on content needs (summary, callout, comparison)
3. **Create n8n workflow templates** that use scene composition
4. **Add example renders** to documentation once rendering infrastructure is deployed
5. **Consider scene transitions** between scenes (fade, slide, etc.)

### n8n Integration

Workflows can now:
- Build lesson videos from reusable scene templates
- Conditionally include quiz/answer scenes based on user skill level
- Reorder scenes based on content flow
- Adjust scene durations dynamically based on content length
- Apply per-scene backgrounds for visual variety

## Impact Assessment

### Benefits

- **Flexibility**: n8n can compose videos from reusable scene types
- **Maintainability**: Scene components are isolated and testable
- **Type Safety**: Discriminated union prevents invalid scene configurations
- **User Experience**: Per-scene backgrounds enhance visual clarity
- **Scalability**: Easy to add new scene types without changing core template

### Risks

- **Complexity**: More complex than flat block-based templates (acceptable tradeoff)
- **Learning Curve**: n8n workflows need to understand scene structure (documented)

## Files Changed

**Created (13 files)**:
- src/compositions/LessonVideo16x9/schema.ts
- src/compositions/LessonVideo16x9/index.tsx
- src/compositions/LessonVideo16x9/metadata.ts
- src/compositions/LessonVideo16x9/components/Layout.tsx
- src/compositions/LessonVideo16x9/scenes/IntroScene.tsx
- src/compositions/LessonVideo16x9/scenes/TeachingScene.tsx
- src/compositions/LessonVideo16x9/scenes/QuizScene.tsx
- src/compositions/LessonVideo16x9/scenes/AnswerScene.tsx
- src/compositions/LessonVideo16x9/scenes/OutroScene.tsx
- src/compositions/LessonVideo16x9/scenes/index.ts
- docs/SCENE-COMPOSITION.md

**Modified (3 files)**:
- src/shared/schemas.ts (added scene schemas)
- src/shared/registry.ts (registered lesson-video-16x9)
- src/Root.tsx (registered composition)

## Commits

| Commit | Message | Files |
|--------|---------|-------|
| ee68f02 | feat(quick-002): add scene-level schemas and types | 2 files |
| 322a98a | feat(quick-002): create LessonVideo16x9 template with scene components | 11 files |
| 4f2731b | docs(quick-002): add scene composition documentation | 1 file |

**Total**: 3 commits, 14 files changed

## Success Criteria

All success criteria met:

- [x] LessonVideo16x9 template exists and is registered
- [x] Scene-level schemas with discriminated union for type safety
- [x] Each scene type has its own component with template-owned styling
- [x] Scenes can have independent backgrounds (color, image, video)
- [x] n8n can add/remove/reorder scenes by modifying the scenes array
- [x] Documentation explains the architecture and provides working examples
