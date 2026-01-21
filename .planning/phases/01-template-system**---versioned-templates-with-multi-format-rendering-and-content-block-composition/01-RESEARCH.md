# Phase 1: Template System - Research

**Researched:** 2026-01-21
**Domain:** Remotion video composition with React
**Confidence:** HIGH

## Summary

Remotion is a React-based framework for programmatic video generation that operates on a simple principle: render React components frame-by-frame to create videos. The framework is production-ready (v4.0.406 as of Jan 2026), actively maintained, and provides official packages for GIF, Lottie, and caption support. The ecosystem uses Zod for runtime schema validation and enforces strict serialization requirements (props must be JSON-serializable).

For Phase 1's template system, the recommended architecture is:
- Use multiple `<Composition>` components for different aspect ratios (16:9 and 9:16 as separate compositions)
- Define props schemas with Zod for validation and Studio integration
- Leverage `calculateMetadata()` for dynamic video properties based on props
- Use official packages (`@remotion/gif`, `@remotion/lottie`, `@remotion/captions`) for media types
- Implement deterministic rendering (all animations driven by `useCurrentFrame()`)
- Store template versions in package.json and enforce through composition IDs

The strict template/runtime separation decided in CONTEXT.md aligns perfectly with Remotion's architecture: templates are React components that accept props, and all visual aspects (layout, animation, styling) are defined in component code, not passed as runtime parameters.

**Primary recommendation:** Structure templates as versioned NPM packages with separate compositions per aspect ratio, use Zod schemas for props validation, and leverage `interpolate()` and `spring()` for deterministic animations.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| remotion | 4.0.406 | Video rendering framework | Official framework, React-based, production-ready |
| @remotion/cli | 4.0.406 | Build and render commands | Required for local development and Studio |
| @remotion/renderer | 4.0.406 | Programmatic rendering API | Server-side rendering, required for automation |
| zod | 3.22.3+ | Runtime schema validation | Officially supported, enables Studio editing |
| @remotion/zod-types | Latest | Extended Zod types for Remotion | Color pickers, textareas, matrices in Studio |
| typescript | Latest | Type safety | Required by Remotion, enables props typing |
| react | 18.x | UI framework | Remotion builds on React |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @remotion/gif | 4.0.373+ | GIF playback sync | CONTENT-04: GIF blocks requirement |
| @remotion/lottie | 4.0.379+ | Lottie animations | CONTENT-06: Lottie animation blocks |
| @remotion/captions | 4.0.393+ | SRT/VTT subtitle rendering | CONTENT-07: Caption/subtitle blocks |
| @remotion/layout-utils | Latest | Text fitting utilities | Auto-resize text to fit containers |
| @remotion/google-fonts | Latest | Web font loading | If using Google Fonts in templates |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Zod schemas | TypeScript-only types | Zod provides runtime validation and Studio editing UI; TypeScript types compile away |
| Multiple compositions | `calculateMetadata()` for dimensions | Separate compositions allow optimized layouts per aspect ratio vs shared responsive layout |
| @remotion/layout-utils | Custom text measurement | Official package handles font loading validation and browser text measurement quirks |

**Installation:**
```bash
npm install remotion@4.0.406 @remotion/cli@4.0.406 @remotion/renderer@4.0.406
npm install zod@3.22.3 @remotion/zod-types
npm install @remotion/gif@4.0.373 @remotion/lottie@4.0.379 @remotion/captions@4.0.393
npm install @remotion/layout-utils
```

**Version alignment:** All `remotion` and `@remotion/*` packages must use the same version. Differing versions cause inter-package communication failures. Remove `^` from package.json to lock versions.

## Architecture Patterns

### Recommended Project Structure
```
templates/
├── src/
│   ├── Root.tsx                    # Composition registry
│   ├── compositions/
│   │   ├── Educational16x9/        # 16:9 template
│   │   │   ├── index.tsx           # Main composition
│   │   │   ├── schema.ts           # Zod props schema
│   │   │   ├── metadata.ts         # calculateMetadata function
│   │   │   └── components/         # Template-specific components
│   │   └── Educational9x16/        # 9:16 template
│   │       ├── index.tsx
│   │       ├── schema.ts
│   │       ├── metadata.ts
│   │       └── components/
│   ├── shared/                     # Shared utilities
│   │   ├── animations.ts           # Reusable interpolate/spring configs
│   │   ├── types.ts                # Common TypeScript types
│   │   └── utils.ts                # Helper functions
│   └── package.json                # Template version (semver)
```

### Pattern 1: Multi-Aspect Ratio with Separate Compositions
**What:** Register multiple `<Composition>` components with different dimensions but shared props schema.
**When to use:** When layout needs optimization per aspect ratio (TEMPLATE-04 requirement).
**Example:**
```tsx
// Source: https://www.remotion.dev/docs/the-fundamentals
import {Composition} from 'remotion';
import {Educational16x9} from './compositions/Educational16x9';
import {Educational9x16} from './compositions/Educational9x16';
import {educationalSchema} from './compositions/schema';

export const Root = () => {
  return (
    <>
      <Composition
        id="educational-16x9-v1.0.0"
        component={Educational16x9}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        schema={educationalSchema}
        defaultProps={{...}}
      />
      <Composition
        id="educational-9x16-v1.0.0"
        component={Educational9x16}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        schema={educationalSchema}
        defaultProps={{...}}
      />
    </>
  );
};
```

### Pattern 2: Zod Schema for Props Validation
**What:** Define props schema with Zod, infer TypeScript type, attach to Composition.
**When to use:** Always - enables Studio editing and runtime validation (VALID-01).
**Example:**
```tsx
// Source: https://www.remotion.dev/docs/schemas
import {z} from 'zod';

export const educationalSchema = z.object({
  title: z.string(),
  narrationAudio: z.string().url(),
  backgroundMusic: z.string().url().optional(),
  images: z.array(z.object({
    url: z.string().url(),
    startFrame: z.number(),
    durationFrames: z.number(),
  })),
  captions: z.object({
    enabled: z.boolean(),
    srtUrl: z.string().url().optional(),
  }),
});

export type EducationalProps = z.infer<typeof educationalSchema>;
```

### Pattern 3: Dynamic Metadata with calculateMetadata
**What:** Calculate duration, dimensions, fps based on props at runtime.
**When to use:** When video duration varies by content (EDIT-03 requirement).
**Example:**
```tsx
// Source: https://www.remotion.dev/docs/dynamic-metadata
export const calculateMetadata = ({props}: {props: EducationalProps}) => {
  // Calculate duration from narration audio length + buffer
  const estimatedDuration = Math.ceil(props.narrationDuration * 30) + 60; // 30 fps + 2s buffer

  return {
    durationInFrames: estimatedDuration,
    // width, height, fps can also be returned
  };
};
```

### Pattern 4: Deterministic Frame-Based Animations
**What:** All animations driven by `useCurrentFrame()`, no external state or timing.
**When to use:** Always - prevents flickering during parallel rendering.
**Example:**
```tsx
// Source: https://www.remotion.dev/docs/animating-properties
import {useCurrentFrame, interpolate, spring} from 'remotion';

export const AnimatedTitle: React.FC<{text: string}> = ({text}) => {
  const frame = useCurrentFrame();

  // Interpolate-based fade in
  const opacity = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });

  // Spring-based slide in
  const springValue = spring({
    frame,
    fps: 30,
    config: {stiffness: 100, damping: 10},
  });
  const translateY = interpolate(springValue, [0, 1], [50, 0]);

  return (
    <div style={{opacity, transform: `translateY(${translateY}px)`}}>
      {text}
    </div>
  );
};
```

### Pattern 5: Conditional Content Blocks
**What:** Use props to enable/disable sections, render null when disabled.
**When to use:** EDIT-02 requirement - conditional block instructions.
**Example:**
```tsx
export const EducationalTemplate: React.FC<EducationalProps> = (props) => {
  return (
    <>
      <Sequence from={0} durationInFrames={60}>
        <Title text={props.title} />
      </Sequence>

      {props.captions.enabled && props.captions.srtUrl && (
        <CaptionLayer srtUrl={props.captions.srtUrl} />
      )}

      {props.backgroundMusic && (
        <Audio src={props.backgroundMusic} volume={0.3} />
      )}
    </>
  );
};
```

### Pattern 6: Template Versioning with Composition IDs
**What:** Encode version in composition ID, maintain registry in database.
**When to use:** TEMPLATE-02, TEMPLATE-03, TEMPLATE-05 requirements.
**Example:**
```tsx
// Composition IDs include version
<Composition
  id="educational-16x9-v1.0.0"
  // ...
/>

// API validates version exists before rendering
const composition = await selectComposition({
  serveUrl,
  id: `educational-16x9-v${requestedVersion}`,
  inputProps: validatedProps,
});
```

### Anti-Patterns to Avoid
- **Random values without `random()` function:** Use Remotion's `random()` with seed, not `Math.random()` - causes flickering
- **State-based animations:** Using `useState` or external timing breaks deterministic rendering
- **Background images via CSS:** Renderer doesn't wait for CSS background images to load - use `<Img>` component
- **Frame order dependencies:** Each frame must render independently - no "accumulating" state across frames
- **Mixed Remotion package versions:** Causes cryptic errors - all `@remotion/*` must match version
- **Inline base64 assets:** Props must be JSON-serializable - use URLs for all assets

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Text measurement for fitting | Canvas measureText loops | `@remotion/layout-utils` `fitText()` | Handles font loading validation, browser quirks, multiple line support |
| GIF frame sync | Manual frame extraction | `@remotion/gif` `<Gif>` component | Syncs GIF playback with `useCurrentFrame()` automatically |
| Subtitle parsing | Custom SRT parser | `@remotion/captions` with `parse-srt` | Handles SRT/VTT formats, timing edge cases, encoding issues |
| Easing functions | Custom curves | Remotion's `Easing` module | Standard easing curves (ease-in, ease-out, bezier) pre-implemented |
| Audio data analysis | Web Audio API manually | `useAudioData()` hook | Provides audio waveform data synchronized with frame rendering |
| Font loading detection | setTimeout polls | `@remotion/google-fonts` `waitUntilDone()` | Promise-based font loading with proper validation |
| Video seeking | `<video>` tag directly | `<Video>` component | Frame-accurate seeking, audio mixing, render optimization |
| Schema validation | Manual JSON checks | Zod schemas on compositions | Runtime validation, Studio UI generation, type inference |

**Key insight:** Remotion's deterministic rendering model (parallel tabs, frame-by-frame) has non-obvious gotchas. Official components/hooks handle these complexities correctly; custom implementations often break under parallel rendering.

## Common Pitfalls

### Pitfall 1: Non-Deterministic Rendering Causes Flickering
**What goes wrong:** Video flickers or shows inconsistent frames when rendered.
**Why it happens:**
- Remotion renders frames in parallel across multiple browser tabs (default concurrency)
- Tabs don't share state - animations based on external state/timing break
- Renderer captures frames immediately without waiting for async operations

**How to avoid:**
- All animations must derive from `useCurrentFrame()` only
- No `useState`, `useEffect` with timers, or external state
- No `Math.random()` - use `random()` with seed
- Use `delayRender()` for async data loading
- Use official components (`<Img>`, `<Video>`, `<Audio>`) that wait for assets

**Warning signs:**
- Different frames on each render
- Frames appear in wrong order
- Assets missing in some frames
- Animations don't match preview

**Source:** [Remotion Flickering Documentation](https://www.remotion.dev/docs/flickering)

### Pitfall 2: GPU Effects Slow on Serverless/Cloud
**What goes wrong:** Renders are extremely slow (10x+ slower than expected).
**Why it happens:** GPU-accelerated CSS (box-shadow, text-shadow, filter: blur) requires GPU. AWS Lambda, many cloud instances, and headless Chrome default to CPU rendering.

**How to avoid:**
- Avoid GPU-accelerated CSS properties in templates
- Pre-render effects as images if possible
- Use `--gl=angle` flag for software rendering awareness
- Test render performance on target infrastructure early

**Warning signs:**
- Renders fast locally, slow in production
- Verbose logs show frames taking 10+ seconds
- CPU usage at 100%, GPU idle

**Source:** [Remotion Performance Tips](https://www.remotion.dev/docs/performance)

### Pitfall 3: Font Measurement Before Loading
**What goes wrong:** `fitText()` returns incorrect sizes, text overflows containers.
**Why it happens:** Font measurement runs before webfonts load, measures fallback font instead.

**How to avoid:**
- Call `waitUntilDone()` for `@remotion/google-fonts` before measuring
- Pass `validateFontIsLoaded: true` to measurement functions
- Use font loading detection before calling layout utils

**Warning signs:**
- Text overflow despite using `fitText()`
- Font size varies between renders
- Different results in Studio vs rendered output

**Source:** [Layout Utils Best Practices](https://www.remotion.dev/docs/layout-utils/best-practices)

### Pitfall 4: Props Not JSON-Serializable
**What goes wrong:** Render fails with cryptic serialization errors.
**Why it happens:** Remotion serializes props to pass between rendering contexts. Functions, class instances, Symbols, and circular references can't serialize.

**How to avoid:**
- Props must be pure JSON: strings, numbers, booleans, arrays, objects only
- Pass URLs for assets, not File/Blob objects
- No functions in props - derive behavior from data
- Validate with Zod schemas that enforce serializable types

**Warning signs:**
- "Converting circular structure to JSON" errors
- Props work in Studio, fail during render
- Undefined values where data expected

**Source:** [Passing Props Documentation](https://www.remotion.dev/docs/passing-props)

### Pitfall 5: Mixed Remotion Package Versions
**What goes wrong:** Build failures, runtime errors, features not working.
**Why it happens:** `@remotion/*` packages communicate via internal APIs that change between versions. Mismatched versions break inter-package communication.

**How to avoid:**
- All `remotion` and `@remotion/*` packages must match exactly
- Remove `^` from package.json versions to lock
- Use `npm list remotion` to audit installed versions
- Update all packages together: `npm update remotion @remotion/cli @remotion/renderer`

**Warning signs:**
- "Version mismatch detected" warnings
- Features present in one package, missing in another
- Studio works, rendering fails (or vice versa)

**Source:** [Version Mismatch Documentation](https://www.remotion.dev/docs/version-mismatch)

### Pitfall 6: Concurrency Too High or Too Low
**What goes wrong:** Renders slower than expected despite good hardware.
**Why it happens:** Remotion parallelizes rendering across browser tabs. Too many tabs thrash memory/CPU, too few underutilize hardware.

**How to avoid:**
- Run `npx remotion benchmark` to find optimal concurrency
- Default is CPU core count / 2
- Reduce for memory-intensive templates
- Increase for I/O-bound operations (many network assets)

**Warning signs:**
- High memory usage, system slowdown
- CPU cores not fully utilized
- Inconsistent render times

**Source:** [Performance Tips - Concurrency](https://www.remotion.dev/docs/performance)

## Code Examples

Verified patterns from official sources:

### Composition Registration with Schema
```tsx
// Source: https://www.remotion.dev/docs/schemas
import {Composition} from 'remotion';
import {z} from 'zod';

const schema = z.object({
  titleText: z.string(),
  titleColor: z.string().regex(/^#[0-9a-f]{6}$/i),
});

export const Root = () => {
  return (
    <Composition
      id="MyVideo"
      component={MyComponent}
      durationInFrames={150}
      fps={30}
      width={1920}
      height={1080}
      schema={schema}
      defaultProps={{
        titleText: 'Welcome',
        titleColor: '#ff0000',
      }}
    />
  );
};
```

### Interpolate for Fade In/Out
```tsx
// Source: https://www.remotion.dev/docs/interpolate
import {useCurrentFrame, interpolate} from 'remotion';

const frame = useCurrentFrame();
const opacity = interpolate(
  frame,
  [0, 30, 270, 300],
  [0, 1, 1, 0],
  {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
);
```

### Spring Animation with Interpolation
```tsx
// Source: https://www.remotion.dev/docs/spring
import {spring, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

const frame = useCurrentFrame();
const {fps} = useVideoConfig();

const springValue = spring({
  frame,
  fps,
  config: {stiffness: 100, damping: 10},
});

const translateX = interpolate(springValue, [0, 1], [0, 200]);
```

### Text Fitting with Font Validation
```tsx
// Source: https://www.remotion.dev/docs/layout-utils/fit-text
import {fitText} from '@remotion/layout-utils';
import {getFont} from '@remotion/google-fonts/Inter';

const {fontFamily} = getFont();
await fontFamily.load(); // Wait for font

const fontSize = fitText({
  text: 'Hello World',
  withinWidth: 800,
  fontFamily,
  fontWeight: '700',
  validateFontIsLoaded: true,
});
```

### Audio with Volume Control
```tsx
// Source: https://www.remotion.dev/docs/using-audio
import {Audio, useCurrentFrame, interpolate} from 'remotion';

export const AudioDucking = ({voiceUrl, musicUrl}) => {
  const frame = useCurrentFrame();

  // Duck music when voice active (frames 60-240)
  const musicVolume = interpolate(
    frame,
    [60, 70, 230, 240],
    [1, 0.2, 0.2, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
  );

  return (
    <>
      <Audio src={voiceUrl} />
      <Audio src={musicUrl} volume={musicVolume} />
    </>
  );
};
```

### Caption Rendering (SRT)
```tsx
// Source: https://www.remotion.dev/docs/captions/serialize-srt
import {parseSrt} from 'parse-srt';

// Fetch SRT file
const srtContent = await fetch(props.captionUrl).then(r => r.text());
const captions = parseSrt(srtContent);

// Render active caption for current frame
const frame = useCurrentFrame();
const fps = 30;
const timeInSeconds = frame / fps;

const activeCaption = captions.find(
  cap => timeInSeconds >= cap.start && timeInSeconds <= cap.end
);

return activeCaption ? <div>{activeCaption.text}</div> : null;
```

### Programmatic Rendering with Props
```tsx
// Source: https://www.remotion.dev/docs/renderer/render-media
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';

// 1. Bundle
const bundled = await bundle({
  entryPoint: './src/index.ts',
  webpackOverride: (config) => config,
});

// 2. Select composition with props
const composition = await selectComposition({
  serveUrl: bundled,
  id: 'educational-16x9-v1.0.0',
  inputProps: {
    title: 'Introduction to React',
    narrationAudio: 'https://...',
    images: [{url: 'https://...', startFrame: 60, durationFrames: 120}],
  },
});

// 3. Render
await renderMedia({
  composition,
  serveUrl: bundled,
  codec: 'h264',
  outputLocation: './out/video.mp4',
  inputProps: composition.props,
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `<Html5Video>` and `<OffthreadVideo>` | `<Video>` component | v2.x → v3.x | New component is optimized for frame-accurate seeking and render performance |
| TypeScript types only | Zod schemas with types | v3.0+ | Enables runtime validation and Studio visual editing UI |
| Manual dimensions per composition | `calculateMetadata()` callback | v2.6.7+ | Dynamic video properties based on props, including width/height/fps |
| Single output resolution | `--scale` and output scaling | v2.6.7+ | Multiple resolutions from same composition (quality tiers) |
| Custom caption parsing | `@remotion/captions` package | v4.0+ | Official caption support with SRT/VTT parsing |
| Lottie via third-party | `@remotion/lottie` official | v3.3+ | First-class Lottie support with direction control |
| Text measurement workarounds | `@remotion/layout-utils` | v4.0+ | Official text fitting with font loading validation |

**Deprecated/outdated:**
- `<Html5Video>`: Not optimized - use `<Video>`
- `<OffthreadVideo>`: Not optimized - use `<Video>`
- Manual SRT parsing: Use `@remotion/captions` with `parse-srt`
- TypeScript-only props: Add Zod schemas for validation and Studio

**Current version:** Remotion 4.0.406 (January 2026)

## Open Questions

### 1. Template Version Registry Location
**What we know:**
- TEMPLATE-01 requires registry of templates with versions
- Composition IDs can encode version (e.g., `template-v1.0.0`)
- `selectComposition()` validates composition ID exists

**What's unclear:**
- Should registry be database-only or also in Remotion code?
- How to validate version compatibility (breaking vs non-breaking changes)?
- How to deprecate versions (reject at API vs warning)?

**Recommendation:** Implement two-tier system:
- Remotion code: Register all versions as compositions (enables rendering)
- Database: Track published versions, deprecation status, semver metadata (enables API validation)

### 2. Audio Ducking Implementation
**What we know:**
- Remotion provides frame-by-frame `volume` prop on `<Audio>`
- No built-in automatic ducking based on voiceover
- Can use `interpolate()` to manually duck music when voice active

**What's unclear:**
- Should ducking be template logic or runtime instruction?
- How to detect voice activity boundaries from props?
- Static ducking (frame ranges in props) vs dynamic (audio analysis)?

**Recommendation:** Start with static ducking in props (voiceover start/end frames), template applies interpolation. Future enhancement: Use `useAudioData()` for dynamic ducking based on amplitude.

### 3. Nested Block Support
**What we know:**
- CONTEXT.md marks as "Claude's Discretion"
- Flat structure is simpler for validation
- Nested structure is more expressive for complex layouts

**What's unclear:**
- Does nested structure provide meaningful benefit for educational videos?
- How deep should nesting go (single level vs arbitrary)?

**Recommendation:** Start with flat structure (simpler validation, sufficient for Phase 1). Revisit if complex compositions need hierarchical content organization.

### 4. Caption Word Timing Format
**What we know:**
- Google Speech-to-Text provides word-level timestamps in JSON
- `@remotion/captions` works with SRT/VTT files
- User wants to consume Google STT output directly

**What's unclear:**
- Convert Google JSON to SRT/VTT in n8n or in template?
- Store both formats or just JSON with runtime conversion?

**Recommendation:** Accept SRT/VTT in props (standard format), n8n converts Google JSON to SRT before sending to ClipFarm. Keeps template simple, leverages existing `@remotion/captions` support.

## Sources

### Primary (HIGH confidence)
- [Remotion Fundamentals](https://www.remotion.dev/docs/the-fundamentals) - Core concepts
- [Defining Schemas](https://www.remotion.dev/docs/schemas) - Zod schema usage
- [Dynamic Metadata](https://www.remotion.dev/docs/dynamic-metadata) - calculateMetadata
- [Interpolate Function](https://www.remotion.dev/docs/interpolate) - Animation interpolation
- [Spring Function](https://www.remotion.dev/docs/spring) - Physics-based animations
- [Performance Tips](https://www.remotion.dev/docs/performance) - Optimization techniques
- [Flickering Guide](https://www.remotion.dev/docs/flickering) - Deterministic rendering
- [Layout Utils - fitText](https://www.remotion.dev/docs/layout-utils/fit-text) - Text fitting
- [Layout Utils Best Practices](https://www.remotion.dev/docs/layout-utils/best-practices) - Font validation
- [Using Audio](https://www.remotion.dev/docs/using-audio) - Audio components
- [renderMedia API](https://www.remotion.dev/docs/renderer/render-media) - Programmatic rendering
- [Version Mismatch](https://www.remotion.dev/docs/version-mismatch) - Package version alignment
- [Upgrading Remotion](https://www.remotion.dev/docs/upgrading) - Version management

### Secondary (MEDIUM confidence)
- [Google Speech-to-Text Caption Support](https://docs.cloud.google.com/speech-to-text/v2/docs/caption-support) - SRT/VTT generation
- [Google Speech-to-Text Word Timestamps](https://docs.cloud.google.com/speech-to-text/docs/async-time-offsets) - Word-level timing JSON
- [Remotion GitHub Discussions - Captions](https://github.com/orgs/remotion-dev/discussions/356) - Community caption approaches
- [@remotion/gif NPM](https://www.npmjs.com/package/@remotion/gif) - GIF package versions
- [@remotion/lottie NPM](https://www.npmjs.com/package/@remotion/lottie) - Lottie package versions
- [@remotion/captions NPM](https://www.npmjs.com/package/@remotion/captions) - Caption package versions

### Tertiary (LOW confidence - for context only)
- [Remotion Templates](https://www.remotion.dev/templates/) - Starter template examples
- [RemotionTemplates.dev](https://remotiontemplates.dev/) - Community template structure examples
- Various WebSearch results on audio ducking techniques (general video editing, not Remotion-specific)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official documentation and package registry verify all versions and capabilities
- Architecture: HIGH - Patterns sourced from official docs and tested by community
- Pitfalls: HIGH - Documented in official troubleshooting guides with explanations

**Research date:** 2026-01-21
**Valid until:** 2026-02-21 (30 days - Remotion is stable, monthly patches don't change architecture)
**Remotion version researched:** 4.0.406 (current as of Jan 21, 2026)

---

*Ready for planning. All Phase 1 requirements mappable to Remotion capabilities.*
