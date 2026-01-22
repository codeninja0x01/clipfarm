---
phase: quick
plan: 002
type: execute
wave: 1
depends_on: []
files_modified:
  - src/shared/schemas.ts
  - src/compositions/LessonVideo16x9/schema.ts
  - src/compositions/LessonVideo16x9/index.tsx
  - src/compositions/LessonVideo16x9/components/Layout.tsx
  - src/compositions/LessonVideo16x9/scenes/IntroScene.tsx
  - src/compositions/LessonVideo16x9/scenes/TeachingScene.tsx
  - src/compositions/LessonVideo16x9/scenes/QuizScene.tsx
  - src/compositions/LessonVideo16x9/scenes/AnswerScene.tsx
  - src/compositions/LessonVideo16x9/scenes/OutroScene.tsx
  - src/compositions/LessonVideo16x9/scenes/index.ts
  - src/shared/registry.ts
  - src/Root.tsx
  - docs/SCENE-COMPOSITION.md
autonomous: true
must_haves:
  truths:
    - "n8n can send a scenes array with dynamic scene types and ordering"
    - "Each scene can have its own background (image, video, or solid color)"
    - "Scenes can be enabled/disabled independently"
    - "Scene order in the array determines render order"
  artifacts:
    - path: "src/shared/schemas.ts"
      provides: "Scene-level schema definitions"
      contains: "sceneSchema"
    - path: "src/compositions/LessonVideo16x9/index.tsx"
      provides: "Scene-aware composition that renders scenes dynamically"
      exports: ["LessonVideo16x9"]
    - path: "docs/SCENE-COMPOSITION.md"
      provides: "Documentation explaining the scene-level architecture"
  key_links:
    - from: "src/compositions/LessonVideo16x9/index.tsx"
      to: "scenes array"
      via: "map over props.scenes to render Sequence per scene"
      pattern: "props\\.scenes\\.filter.*\\.map"
---

<objective>
Implement dynamic scene-level editing for educational lesson videos

Purpose: Enable n8n to compose videos from reusable scene types (intro, teaching, quiz, answer, outro) where each scene can have its own background and scenes can be dynamically added, removed, or reordered.

Output: New LessonVideo16x9 template with scene-based composition, supporting schemas, and documentation.
</objective>

<execution_context>
@~/.claude/get-shit-done/workflows/execute-plan.md
@~/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/STATE.md
@src/shared/schemas.ts
@src/compositions/Educational16x9/index.tsx
@src/shared/registry.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create scene-level schemas and scene type definitions</name>
  <files>
    - src/shared/schemas.ts (extend)
    - src/compositions/LessonVideo16x9/schema.ts (new)
  </files>
  <action>
  Extend the shared schemas to support scene-level composition:

  1. In `src/shared/schemas.ts`, add new scene-related schemas AFTER the existing block schemas:

  ```typescript
  // SCENE TYPES for lesson video composition
  export const sceneTypeEnum = z.enum([
    'intro',
    'teaching',
    'quiz',
    'answer',
    'outro',
    'example',    // For code/demo examples
    'transition', // For scene transitions
  ]);

  // Background can be: solid color, image URL, or video URL
  export const backgroundSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('color'), value: z.string().regex(/^#[0-9a-fA-F]{6}$/) }).strict(),
    z.object({ type: z.literal('image'), url: z.string().url() }).strict(),
    z.object({ type: z.literal('video'), url: z.string().url(), volume: z.number().min(0).max(1).optional() }).strict(),
  ]);

  // Base scene schema - each scene type extends this
  export const baseSceneSchema = z.object({
    id: z.string().describe('Unique scene identifier'),
    type: sceneTypeEnum,
    enabled: z.boolean().default(true),
    durationFrames: z.number().int().positive().describe('Scene duration in frames'),
    background: backgroundSchema.optional().describe('Optional scene-specific background'),
    // Content blocks within this scene
    textBlocks: z.array(textBlockSchema).default([]),
    imageBlocks: z.array(imageBlockSchema).default([]),
    videoBlocks: z.array(videoBlockSchema).default([]),
    audioBlocks: z.array(audioBlockSchema).default([]),
    gifBlocks: z.array(gifBlockSchema).default([]),
    lottieBlocks: z.array(lottieBlockSchema).default([]),
  }).strict();

  // Scene-specific schemas with type discriminant
  export const introSceneSchema = baseSceneSchema.extend({
    type: z.literal('intro'),
    title: z.string().describe('Lesson title'),
    subtitle: z.string().optional().describe('Optional subtitle'),
  }).strict();

  export const teachingSceneSchema = baseSceneSchema.extend({
    type: z.literal('teaching'),
    topic: z.string().describe('Teaching topic/heading'),
  }).strict();

  export const quizSceneSchema = baseSceneSchema.extend({
    type: z.literal('quiz'),
    question: z.string().describe('Quiz question text'),
    options: z.array(z.string()).min(2).max(6).optional().describe('Multiple choice options'),
  }).strict();

  export const answerSceneSchema = baseSceneSchema.extend({
    type: z.literal('answer'),
    correctAnswer: z.string().describe('The correct answer'),
    explanation: z.string().optional().describe('Optional explanation'),
  }).strict();

  export const outroSceneSchema = baseSceneSchema.extend({
    type: z.literal('outro'),
    callToAction: z.string().optional().describe('CTA text like "Subscribe!"'),
  }).strict();

  export const exampleSceneSchema = baseSceneSchema.extend({
    type: z.literal('example'),
    label: z.string().optional().describe('Example label like "Example 1"'),
  }).strict();

  export const transitionSceneSchema = baseSceneSchema.extend({
    type: z.literal('transition'),
    transitionText: z.string().optional().describe('Text shown during transition'),
  }).strict();

  // Union of all scene types
  export const sceneSchema = z.discriminatedUnion('type', [
    introSceneSchema,
    teachingSceneSchema,
    quizSceneSchema,
    answerSceneSchema,
    outroSceneSchema,
    exampleSceneSchema,
    transitionSceneSchema,
  ]);
  ```

  2. Create `src/compositions/LessonVideo16x9/schema.ts`:

  ```typescript
  import { z } from 'zod';
  import { sceneSchema, captionBlockSchema } from '../../shared/schemas';

  export const lessonVideoSchema = z.object({
    templateId: z.literal('lesson-video-16x9'),
    version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Must be semver format'),
    fps: z.number().int().positive().default(30),
    // Dynamic scenes array - n8n controls order and inclusion
    scenes: z.array(sceneSchema).min(1).describe('Ordered array of scenes to render'),
    // Global audio (background music, main voiceover)
    globalAudioUrl: z.string().url().optional().describe('Background audio for entire video'),
    globalAudioVolume: z.number().min(0).max(1).default(0.3),
    // Global captions
    captionBlock: captionBlockSchema.optional(),
    // Webhook and metadata
    webhookUrl: z.string().url().optional(),
    metadata: z.record(z.unknown()).optional(),
  }).strict();

  export type LessonVideoProps = z.infer<typeof lessonVideoSchema>;
  export type Scene = z.infer<typeof sceneSchema>;
  ```

  IMPORTANT: All schemas use .strict() to enforce EDIT-04 (reject template-owned properties).
  </action>
  <verify>
  Run: `npx tsc --noEmit` to verify schemas compile without errors.
  </verify>
  <done>
  Scene-level schemas exist with discriminated union for type-safe scene handling. Schemas enforce .strict() for EDIT-04 compliance.
  </done>
</task>

<task type="auto">
  <name>Task 2: Create LessonVideo16x9 template with scene components</name>
  <files>
    - src/compositions/LessonVideo16x9/components/Layout.tsx (new)
    - src/compositions/LessonVideo16x9/scenes/IntroScene.tsx (new)
    - src/compositions/LessonVideo16x9/scenes/TeachingScene.tsx (new)
    - src/compositions/LessonVideo16x9/scenes/QuizScene.tsx (new)
    - src/compositions/LessonVideo16x9/scenes/AnswerScene.tsx (new)
    - src/compositions/LessonVideo16x9/scenes/OutroScene.tsx (new)
    - src/compositions/LessonVideo16x9/scenes/index.ts (new)
    - src/compositions/LessonVideo16x9/index.tsx (new)
    - src/compositions/LessonVideo16x9/metadata.ts (new)
    - src/shared/registry.ts (update)
    - src/Root.tsx (update)
  </files>
  <action>
  Create the LessonVideo16x9 template that renders scenes dynamically:

  1. Create `src/compositions/LessonVideo16x9/components/Layout.tsx`:
     - Copy structure from Educational16x9 but add SceneBackground component
     - SceneBackground renders color/image/video based on background prop
     - Keep existing zone components (TitleZone, ContentZone, CaptionZone)

  2. Create scene components in `src/compositions/LessonVideo16x9/scenes/`:
     - Each scene component receives its scene data + fps
     - IntroScene: Large title, subtitle, intro animation
     - TeachingScene: Topic heading, content blocks
     - QuizScene: Question display, optional multiple choice options
     - AnswerScene: Correct answer reveal, explanation
     - OutroScene: Call to action, closing animation
     - Each scene renders its contained blocks using Sequence components
     - Use useCurrentFrame() for template-owned animations (no useState/useEffect)

  3. Create `src/compositions/LessonVideo16x9/scenes/index.ts`:
     ```typescript
     export { IntroScene } from './IntroScene';
     export { TeachingScene } from './TeachingScene';
     export { QuizScene } from './QuizScene';
     export { AnswerScene } from './AnswerScene';
     export { OutroScene } from './OutroScene';
     ```

  4. Create `src/compositions/LessonVideo16x9/index.tsx`:
     ```typescript
     // Key logic: map over enabled scenes, calculate cumulative startFrame
     let currentFrame = 0;
     const enabledScenes = props.scenes.filter(s => s.enabled !== false);

     return (
       <AbsoluteFill>
         {enabledScenes.map((scene) => {
           const startFrame = currentFrame;
           currentFrame += scene.durationFrames;

           return (
             <Sequence key={scene.id} from={startFrame} durationInFrames={scene.durationFrames}>
               <SceneRenderer scene={scene} fps={props.fps} />
             </Sequence>
           );
         })}
         {/* Global audio */}
         {props.globalAudioUrl && <Audio src={props.globalAudioUrl} volume={props.globalAudioVolume} />}
         {/* Global captions */}
         {props.captionBlock && <CaptionBlock {...props.captionBlock} />}
       </AbsoluteFill>
     );
     ```

  5. Create SceneRenderer component that switches on scene.type:
     ```typescript
     const SceneRenderer: React.FC<{scene: Scene; fps: number}> = ({scene, fps}) => {
       switch (scene.type) {
         case 'intro': return <IntroScene scene={scene} fps={fps} />;
         case 'teaching': return <TeachingScene scene={scene} fps={fps} />;
         case 'quiz': return <QuizScene scene={scene} fps={fps} />;
         case 'answer': return <AnswerScene scene={scene} fps={fps} />;
         case 'outro': return <OutroScene scene={scene} fps={fps} />;
         case 'example': return <TeachingScene scene={scene} fps={fps} />; // Reuse teaching layout
         case 'transition': return <TransitionScene scene={scene} fps={fps} />;
       }
     };
     ```

  6. Create `src/compositions/LessonVideo16x9/metadata.ts`:
     ```typescript
     import { CalculateMetadataFunction } from 'remotion';
     import { LessonVideoProps } from './schema';

     export const calculateMetadata: CalculateMetadataFunction<LessonVideoProps> = ({ props }) => {
       // Sum duration of all enabled scenes
       const totalFrames = props.scenes
         .filter(s => s.enabled !== false)
         .reduce((sum, scene) => sum + scene.durationFrames, 0);

       return {
         durationInFrames: totalFrames,
         fps: props.fps,
         width: 1920,
         height: 1080,
       };
     };
     ```

  7. Update `src/shared/registry.ts` to add lesson-video-16x9 template:
     ```typescript
     'lesson-video-16x9': {
       versions: ['1.0.0'],
       compositionId: 'lesson-video-16x9-v1-0-0',
       aspectRatios: ['16:9'],
     }
     ```

  8. Update `src/Root.tsx` to register the new composition:
     ```typescript
     import { LessonVideo16x9 } from './compositions/LessonVideo16x9';
     import { lessonVideoSchema } from './compositions/LessonVideo16x9/schema';
     import { calculateMetadata as lessonVideoMetadata } from './compositions/LessonVideo16x9/metadata';

     // Add Composition for lesson-video-16x9-v1-0-0
     ```

  Follow existing patterns:
  - Composition IDs use dashes: lesson-video-16x9-v1-0-0
  - Components accept style/className for positioning but don't implement own layout
  - Use delayRender/continueRender for async resources
  </action>
  <verify>
  Run: `npx remotion studio` and verify LessonVideo16x9 template appears in composition list.
  Run: `npx tsc --noEmit` for type checking.
  </verify>
  <done>
  LessonVideo16x9 template registered and visible in Remotion Studio. Scenes render sequentially based on array order.
  </done>
</task>

<task type="auto">
  <name>Task 3: Create documentation and example payloads</name>
  <files>
    - docs/SCENE-COMPOSITION.md (new)
  </files>
  <action>
  Create `docs/SCENE-COMPOSITION.md` with:

  1. **Architecture Overview**
     - Explain the scene-level abstraction
     - Scene = container with background + blocks
     - Video = ordered sequence of scenes
     - n8n controls scene inclusion and order

  2. **Scene Types Reference**
     - Table of all scene types with their specific fields
     - When to use each scene type

  3. **Background Options**
     - Solid color: `{ type: 'color', value: '#1a1a2e' }`
     - Image: `{ type: 'image', url: 'https://...' }`
     - Video: `{ type: 'video', url: 'https://...', volume: 0.2 }`

  4. **Example n8n Payloads**

     Basic lesson (intro + teaching + outro):
     ```json
     {
       "templateId": "lesson-video-16x9",
       "version": "1.0.0",
       "fps": 30,
       "scenes": [
         {
           "id": "intro-1",
           "type": "intro",
           "enabled": true,
           "durationFrames": 150,
           "title": "Introduction to Variables",
           "subtitle": "Python Basics Series",
           "background": { "type": "color", "value": "#1a1a2e" }
         },
         {
           "id": "teaching-1",
           "type": "teaching",
           "enabled": true,
           "durationFrames": 300,
           "topic": "What is a Variable?",
           "background": { "type": "image", "url": "https://example.com/code-bg.jpg" },
           "textBlocks": [
             { "id": "explanation", "text": "A variable is a container for storing data..." }
           ]
         },
         {
           "id": "outro-1",
           "type": "outro",
           "enabled": true,
           "durationFrames": 90,
           "callToAction": "Subscribe for more tutorials!",
           "background": { "type": "color", "value": "#1a1a2e" }
         }
       ]
     }
     ```

     Lesson with quiz (dynamically added by n8n):
     ```json
     {
       "templateId": "lesson-video-16x9",
       "version": "1.0.0",
       "fps": 30,
       "scenes": [
         { "id": "intro-1", "type": "intro", "durationFrames": 150, "title": "Variables Quiz" },
         { "id": "teaching-1", "type": "teaching", "durationFrames": 300, "topic": "Review" },
         { "id": "quiz-1", "type": "quiz", "durationFrames": 180, "question": "What stores data in Python?", "options": ["Variable", "Function", "Loop", "Class"] },
         { "id": "answer-1", "type": "answer", "durationFrames": 150, "correctAnswer": "Variable", "explanation": "Variables are containers that store data values." },
         { "id": "outro-1", "type": "outro", "durationFrames": 90, "callToAction": "Subscribe!" }
       ]
     }
     ```

  5. **Dynamic Scene Manipulation in n8n**
     - How to conditionally include scenes based on workflow logic
     - How to reorder scenes
     - How to disable scenes without removing them
     - Example n8n expressions for scene array manipulation

  6. **Migration from Block-Based Templates**
     - When to use flat blocks (Educational16x9) vs scenes (LessonVideo16x9)
     - Flat: Simple single-section videos
     - Scenes: Multi-section educational content with distinct segments
  </action>
  <verify>
  Review document renders correctly in markdown viewer.
  Verify example JSON payloads validate against schema: `npx tsx -e "import { lessonVideoSchema } from './src/compositions/LessonVideo16x9/schema'; console.log(lessonVideoSchema.safeParse(/* paste example */).success)"`
  </verify>
  <done>
  Documentation exists at docs/SCENE-COMPOSITION.md with architecture explanation, scene type reference, and working example payloads.
  </done>
</task>

</tasks>

<verification>
1. TypeScript compiles without errors: `npx tsc --noEmit`
2. Remotion Studio loads and shows LessonVideo16x9 composition
3. Example payloads from documentation validate against schema
4. Scenes render in correct order based on array position
</verification>

<success_criteria>
- LessonVideo16x9 template exists and is registered
- Scene-level schemas with discriminated union for type safety
- Each scene type has its own component with template-owned styling
- Scenes can have independent backgrounds (color, image, video)
- n8n can add/remove/reorder scenes by modifying the scenes array
- Documentation explains the architecture and provides working examples
</success_criteria>

<output>
After completion, create `.planning/quick/002-implement-dynamic-scene-level-editing-fo/002-SUMMARY.md`
</output>
