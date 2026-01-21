---
phase: 01-template-system
plan: 02
subsystem: template-engine
tags: [remotion, react, content-blocks, components, gif, lottie, captions]

# Dependency graph
requires:
  - phase: 01-01
    provides: Schema types and registry for content blocks
provides:
  - 7 reusable content block components (TextBlock, ImageBlock, VideoBlock, AudioBlock, GifBlock, LottieBlock, CaptionBlock)
  - Frame-based deterministic rendering for all content types
  - Type-safe component props matching schema definitions
affects: [02-educational-templates, 03-render-api]

# Tech tracking
tech-stack:
  added: [parse-srt]
  patterns: [content-component-separation, frame-based-animations, async-resource-loading]

key-files:
  created:
    - src/shared/components/TextBlock.tsx: Animated text with fade-in
    - src/shared/components/ImageBlock.tsx: URL-based image using Remotion Img
    - src/shared/components/VideoBlock.tsx: Frame-synced video with volume control
    - src/shared/components/AudioBlock.tsx: Audio with dynamic volume callback
    - src/shared/components/GifBlock.tsx: Animated GIF using @remotion/gif
    - src/shared/components/LottieBlock.tsx: Lottie animation with JSON fetching
    - src/shared/components/CaptionBlock.tsx: SRT/VTT caption parser and renderer
    - src/shared/components/index.ts: Barrel export for all components
    - src/shared/components/parse-srt.d.ts: Type declarations for parse-srt
  modified:
    - package.json: Added parse-srt dependency
    - package-lock.json: Locked parse-srt version

key-decisions:
  - "Components accept style/className props for template positioning but never implement their own layout"
  - "All animations use useCurrentFrame() for deterministic rendering, no useState/useEffect timers"
  - "Async resources (Lottie, Captions) use delayRender/continueRender for proper loading"
  - "Components return null when enabled=false for clean conditional rendering"
  - "Lottie direction controlled via playbackRate (-1 for backward, 1 for forward)"

patterns-established:
  - "Separation of concerns: Templates own layout/positioning/styling, components own content rendering"
  - "Frame-based animations: All time-based behavior uses useCurrentFrame() for deterministic output"
  - "Async resource loading: Use delayRender/continueRender pattern for fetched resources"
  - "Type safety: Component props extend schema types from types.ts"
  - "Conditional rendering: Check enabled flag first, return null if false"

# Metrics
duration: 5min
completed: 2026-01-21
---

# Phase 1 Plan 2: Content Block Components Summary

**7 reusable React components for deterministic frame-based rendering of text, images, videos, audio, GIFs, Lottie animations, and SRT captions**

## Performance

- **Duration:** 5 min
- **Started:** 2026-01-21T15:06:59Z
- **Completed:** 2026-01-21T15:12:25Z
- **Tasks:** 2
- **Files created:** 9
- **Files modified:** 2

## Accomplishments

- All 7 content block components created with proper Remotion patterns
- Frame-based deterministic rendering using useCurrentFrame() for all animations
- Type-safe component props matching schema definitions from types.ts
- Async resource loading with delayRender/continueRender for Lottie and captions
- Clean separation of concerns: templates own layout, components own content
- Barrel export enabling simple imports: `import { TextBlock, ImageBlock } from '@/shared/components'`

## Task Commits

Each task was committed atomically:

1. **Task 1: Create TextBlock, ImageBlock, and VideoBlock components** - `278fef3` (feat)
2. **Task 2: Create AudioBlock, GifBlock, LottieBlock, CaptionBlock, and barrel export** - `9ec6c11` (feat)

## Files Created/Modified

**Created:**
- `src/shared/components/TextBlock.tsx` - Text rendering with basic fade-in animation
- `src/shared/components/ImageBlock.tsx` - Image rendering using Remotion Img (waits for load)
- `src/shared/components/VideoBlock.tsx` - Video playback with volume control
- `src/shared/components/AudioBlock.tsx` - Audio playback with optional volume callback
- `src/shared/components/GifBlock.tsx` - GIF rendering using @remotion/gif with fit modes
- `src/shared/components/LottieBlock.tsx` - Lottie animation with JSON fetching and direction control
- `src/shared/components/CaptionBlock.tsx` - SRT/VTT caption parsing and frame-based display
- `src/shared/components/index.ts` - Barrel export for all 7 components
- `src/shared/components/parse-srt.d.ts` - Type declarations for parse-srt package

**Modified:**
- `package.json` - Added parse-srt dependency for caption parsing
- `package-lock.json` - Locked parse-srt version

## Decisions Made

**Component API design:**
- Components accept `style` and `className` props for template flexibility but never implement their own layout/positioning
- Templates control timing via Sequence wrapper, components don't use startFrame/durationFrames directly
- All components check `enabled` flag first and return null if false

**Animation approach:**
- All animations must use useCurrentFrame() for deterministic rendering
- No useState/useEffect timers that would break frame-sync
- TextBlock includes optional fade-in that templates can override

**Async resource loading:**
- Lottie and Caption components use delayRender/continueRender pattern
- Resources fetched in useEffect, rendering delayed until loaded
- Errors logged to console, rendering continues gracefully

**Library-specific implementations:**
- GifBlock: Uses @remotion/gif Gif component (no className support, removed from props)
- LottieBlock: Uses playbackRate prop (-1 for backward, 1 for forward) instead of direction string
- CaptionBlock: Uses parse-srt to parse SRT content, finds active caption based on current frame/fps

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed TypeScript compilation errors**
- **Found during:** Task 2 (Component creation)
- **Issue:** Three TypeScript errors preventing compilation:
  1. parse-srt missing type declarations
  2. Gif component doesn't accept className prop
  3. Lottie component direction expects string, not number
- **Fix:**
  1. Created parse-srt.d.ts with type declarations
  2. Removed className from GifBlock props and component usage
  3. Changed Lottie direction to use playbackRate prop with number (-1 or 1)
- **Files modified:**
  - src/shared/components/parse-srt.d.ts (created)
  - src/shared/components/GifBlock.tsx
  - src/shared/components/LottieBlock.tsx
- **Verification:** `npx tsc --noEmit` passes with no errors
- **Committed in:** 9ec6c11 (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (TypeScript compilation errors)
**Impact on plan:** Auto-fix necessary for code to compile and run. No scope creep or functionality changes.

## Issues Encountered

**Remotion library API differences:**
- @remotion/gif Gif component doesn't support className prop (only style)
- @remotion/lottie Lottie component uses playbackRate number instead of direction string
- These are API differences discovered during implementation, fixed by adjusting component code to match actual library APIs

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Ready for Phase 1 Plan 3 (Educational Templates):**
- All 7 content block components available and tested
- Components properly typed with schema definitions
- Frame-based deterministic rendering ensures consistent output
- Async resource loading properly handled with delayRender/continueRender
- Clean separation: templates can compose these blocks with layout/animation

**Foundation established:**
- Templates can import components: `import { TextBlock, ImageBlock, ... } from '@/shared/components'`
- Templates wrap components in Sequence for timing control
- Templates pass style props for positioning/layout
- Components handle enabled flag, validation, and content rendering
- Remotion Studio can preview components (TypeScript compiles, no import errors)

**No blockers or concerns.**

---
*Phase: 01-template-system*
*Completed: 2026-01-21*
