# Phase 1: Template System - Context

**Gathered:** 2026-01-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Build a versioned template system that accepts declarative editing instructions and composes multi-format videos from content blocks. Templates control all layout, animation, and styling while accepting content data (text, images, video, audio, captions) from runtime. System must support rendering in multiple aspect ratios (16:9 and 9:16) and enforce strict version boundaries to prevent breaking changes.

</domain>

<decisions>
## Implementation Decisions

### Editing instruction format
- **Format:** Pure JSON (no JSON5/JSONC)
- **Block identification:** Type-based semantic names (e.g., 'title', 'narrator', 'background_music')
- **Conditionals:** Boolean flags per block (`enabled: true/false`)
- **Validation:** Strict mode - reject unknown fields to catch errors early
- **Multiple blocks:** Arrays in schema for same type (e.g., `images: [{...}, {...}]`)
- **Required fields:** All blocks optional with defaults - templates handle missing blocks gracefully
- **Metadata:** Include request metadata in instruction payload (requester ID, timestamp, etc.)
- **Asset references:** URLs only - no base64 inline or separate upload system
- **Duration:** Instructions specify target video duration - content-driven approach
- **Version specification:** Explicit version required in every request - no defaulting to latest

### Content block composition
- **Layering:** Template defines all z-index - consistent, predictable stacking
- **Timing:** Instructions specify start time and duration per block - maximum control from runtime
- **Transitions:** Template defines all transitions (fade/slide/cut styles) - consistent brand feel
- **Positioning:** Template owns all positioning and layout - enforces design system
- **Text overflow:** Auto-resize font to fit available space - preserves all content
- **Captions:** Instructions include word-level timing from Google Speech-to-Text output - leverages existing transcription data

### Aspect ratio handling
- **Multi-format approach:** Separate templates per aspect ratio - optimized layouts for 16:9 vs 9:16
- **Ratio specification:** Template ID/name includes format (e.g., `template_16x9`, `template_9x16`)
- **Content consistency:** Format-specific overrides allowed - base instructions with optional format-specific adjustments
- **Asset variants:** Same assets for all formats - templates crop/scale appropriately

### Template versioning workflow
- **Versioning scheme:** Standard semantic versioning (major.minor.patch)
- **Immutability:** Patch updates allowed for bug fixes - balance of stability and maintenance
- **Version discovery:** Both API endpoint and documentation - programmatic and human-readable discovery

### Claude's Discretion
- Nested block support (flat vs hierarchical structure)
- Type coercion for input values (strict types vs lenient conversion)
- Audio mixing levels and ducking behavior
- Deprecation policy (keep forever vs removal after grace period)

</decisions>

<specifics>
## Specific Ideas

- Using Google Speech-to-Text for caption timing - system should expect and consume STT word-level timestamp format
- Template/runtime boundary is strict - templates control visual design, runtime provides content only

</specifics>

<deferred>
## Deferred Ideas

None - discussion stayed within phase scope

</deferred>

---

*Phase: 01-template-system*
*Context gathered: 2026-01-21*
