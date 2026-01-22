---
phase: quick
plan: 007
subsystem: ui
tags: [remotion, captions, srt, animations, styling, subtitles]

# Dependency graph
requires:
  - phase: quick-005
    provides: LessonVideo16x9 template with scene-based architecture
provides:
  - globalCaptionSchema with customizable styling, animations, and positioning
  - Enhanced CaptionBlock component with entrance/exit animations
  - Schema-driven caption appearance (colors, fonts, backgrounds)
  - Support for both inline SRT content and URL fetching
affects: [templates, n8n-workflows, video-rendering]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Schema-driven visual styling for captions"
    - "Remotion interpolate() for deterministic animations"
    - "Union types for backward compatibility"

key-files:
  created: []
  modified:
    - src/shared/schemas.ts
    - src/shared/types.ts
    - src/shared/components/CaptionBlock.tsx
    - src/compositions/LessonVideo16x9/schema.ts
    - src/compositions/LessonVideo16x9/index.tsx

key-decisions:
  - "Caption styling controlled via schema (colors, fonts, padding, backgrounds)"
  - "Entrance/exit animations use interpolate() for deterministic rendering"
  - "Support both inline SRT content and URL fetching for flexibility"
  - "Position controlled by top/center/bottom with configurable yOffset"
  - "Backward compatible with existing captionBlockSchema"

patterns-established:
  - "Animation helpers using interpolate() with frame-based timing"
  - "Type unions for backward compatibility during API evolution"
  - "Schema-driven visual properties passed to components as structured data"

# Metrics
duration: 5min
completed: 2026-01-22
---

# Quick Task 007: Add Global Caption Support with Styling Summary

**Schema-driven caption styling with fadeIn/slideUp/scaleIn animations using Remotion interpolate(), supporting both inline SRT and URL fetching**

## Performance

- **Duration:** 5 min
- **Started:** 2026-01-22T08:08:33Z
- **Completed:** 2026-01-22T08:13:56Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments
- Created globalCaptionSchema with style, animation, and position options
- Enhanced CaptionBlock with entrance/exit animations (fadeIn, slideUp, slideDown, scaleIn, scaleOut)
- Updated LessonVideo16x9 template to use schema-driven caption styling
- Enabled n8n workflows to pass caption styling without template changes
- Maintained backward compatibility with existing captionBlockSchema

## Task Commits

Each task was committed atomically:

1. **Task 1: Create globalCaptionSchema with style and animation options** - `1b6bc039` (feat)
2. **Task 2: Enhance CaptionBlock with styling and animations** - `52bacb88` (feat)
3. **Task 3: Update LessonVideo16x9 to use global captions** - `66d92fe9` (feat)

## Files Created/Modified
- `src/shared/schemas.ts` - Added captionStyleSchema, captionAnimationSchema, captionPositionSchema, and globalCaptionSchema
- `src/shared/types.ts` - Exported GlobalCaption, CaptionStyle, CaptionAnimation, CaptionPosition types
- `src/shared/components/CaptionBlock.tsx` - Enhanced with animations, inline SRT support, and styling application
- `src/compositions/LessonVideo16x9/schema.ts` - Updated to use globalCaptionSchema instead of captionBlockSchema
- `src/compositions/LessonVideo16x9/index.tsx` - Applied schema-driven positioning and removed hardcoded styles

## Decisions Made

**Caption styling schema design:**
- Made all style properties optional with sensible defaults (white text, 80% black background, 32px font, bold weight)
- Padding and borderRadius configurable for branding consistency
- Animation duration in frames (default 10 frames at 30fps = ~333ms) for deterministic rendering

**Animation implementation:**
- Used interpolate() with frame-based timing (not time-based) for deterministic rendering
- Enter animations apply during first N frames of caption display
- Exit animations apply during last N frames before caption disappears
- Animations use extrapolateLeft/Right 'clamp' to prevent overshoot

**Positioning control:**
- Position enum: top/center/bottom for vertical anchor point
- yOffset in pixels from anchor (default 80px)
- xPadding for horizontal margins (default 80px)
- CaptionZone styles override based on position to support all three placements

**Backward compatibility:**
- Maintained old captionBlockSchema for existing usage
- CaptionBlock accepts both old props (srtUrl) and new props (content, url, style, animation)
- Type guards distinguish between old and new prop interfaces

**Inline content support:**
- Accept inline SRT content directly (no URL fetch needed)
- Schema refine() enforces either content OR url must be provided
- Useful for AI-generated captions from Google Speech-to-Text in n8n workflows

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Caption system now ready for n8n workflow integration:
- Workflows can pass Google Speech-to-Text transcripts as inline SRT
- Visual branding controlled via schema (colors, fonts, animations)
- Position can be set per-video (top for interview clips, bottom for lessons)

Future enhancements could include:
- Per-caption styling (not just per-video)
- Text outline/shadow for better readability on light backgrounds
- Multi-line caption wrapping with configurable max width

---
*Phase: quick*
*Completed: 2026-01-22*
