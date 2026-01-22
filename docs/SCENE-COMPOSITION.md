# Scene-Level Composition for Lesson Videos

## Overview

The **LessonVideo16x9** template introduces scene-level composition, enabling n8n workflows to build educational videos from reusable scene types. Unlike the flat block-based Educational16x9 template, LessonVideo16x9 organizes content into distinct scenes that can be dynamically added, removed, or reordered.

### Key Concepts

- **Scene**: A time-based container with its own background and content blocks
- **Video**: An ordered sequence of scenes rendered sequentially
- **n8n Control**: Workflows determine which scenes to include and in what order
- **Dynamic Duration**: Total video length calculated from sum of enabled scene durations

### Architecture

```
Video
├── Scene 1 (Intro)
│   ├── Background: color/image/video
│   └── Content blocks: text, images, animations, etc.
├── Scene 2 (Teaching)
│   ├── Background: color/image/video
│   └── Content blocks: text, images, animations, etc.
├── Scene 3 (Quiz)
│   └── ...
└── Global elements
    ├── Background audio (plays across all scenes)
    └── Captions (displayed across all scenes)
```

## Scene Types

| Scene Type | Purpose | Specific Fields | When to Use |
|------------|---------|----------------|-------------|
| `intro` | Lesson introduction | `title`, `subtitle` | Opening scene with lesson title |
| `teaching` | Main teaching content | `topic` | Explaining concepts, showing examples |
| `quiz` | Quiz questions | `question`, `options` | Testing knowledge with questions |
| `answer` | Answer reveals | `correctAnswer`, `explanation` | Revealing quiz answers with explanations |
| `outro` | Closing scene | `callToAction` | Ending with subscribe/follow CTA |
| `example` | Code/demo examples | `label` | Demonstrating practical examples |
| `transition` | Scene transitions | `transitionText` | Bridging between sections |

### Common Scene Properties

All scenes share these properties:

- `id` (string): Unique identifier for the scene
- `type` (enum): Scene type from the table above
- `enabled` (boolean): Enable/disable scene without removing it
- `durationFrames` (number): How long the scene lasts (at specified fps)
- `background` (object, optional): Scene-specific background (see below)
- Content block arrays: `textBlocks`, `imageBlocks`, `videoBlocks`, `audioBlocks`, `gifBlocks`, `lottieBlocks`

## Background Options

Each scene can have its own background. If not specified, uses default color `#1a1a2e`.

### Solid Color Background

```json
{
  "background": {
    "type": "color",
    "value": "#1a1a2e"
  }
}
```

- `value`: Hex color code (must be 6 digits)

### Image Background

```json
{
  "background": {
    "type": "image",
    "url": "https://example.com/background.jpg"
  }
}
```

- `url`: HTTPS URL to image file
- Image will cover entire scene (1920x1080)

### Video Background

```json
{
  "background": {
    "type": "video",
    "url": "https://example.com/background.mp4",
    "volume": 0.2
  }
}
```

- `url`: HTTPS URL to video file
- `volume` (optional): Audio volume 0-1 (default 0.5)
- Video will loop if scene is longer than video duration

## Example n8n Payloads

### Basic Lesson (Intro + Teaching + Outro)

Simple three-scene lesson structure:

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
      "background": { "type": "color", "value": "#1a1a2e" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "teaching-1",
      "type": "teaching",
      "enabled": true,
      "durationFrames": 300,
      "topic": "What is a Variable?",
      "background": { "type": "image", "url": "https://example.com/code-bg.jpg" },
      "textBlocks": [
        {
          "id": "explanation",
          "text": "A variable is a container for storing data values.",
          "enabled": true,
          "startFrame": 30,
          "durationFrames": 240
        }
      ],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "outro-1",
      "type": "outro",
      "enabled": true,
      "durationFrames": 90,
      "callToAction": "Subscribe for more tutorials!",
      "background": { "type": "color", "value": "#1a1a2e" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    }
  ],
  "globalAudioUrl": "https://example.com/background-music.mp3",
  "globalAudioVolume": 0.3,
  "webhookUrl": "https://n8n.example.com/webhook/render-complete"
}
```

**Total duration**: 540 frames = 18 seconds at 30fps

### Lesson with Quiz

Interactive lesson with quiz section:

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
      "title": "Variables Quiz",
      "subtitle": "Test Your Knowledge",
      "background": { "type": "color", "value": "#1a1a2e" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "teaching-1",
      "type": "teaching",
      "enabled": true,
      "durationFrames": 240,
      "topic": "Quick Review",
      "background": { "type": "color", "value": "#2c3e50" },
      "textBlocks": [
        {
          "id": "review",
          "text": "Variables store data values that can be used later.",
          "enabled": true,
          "startFrame": 20,
          "durationFrames": 200
        }
      ],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "quiz-1",
      "type": "quiz",
      "enabled": true,
      "durationFrames": 180,
      "question": "What is used to store data in Python?",
      "options": ["Variable", "Function", "Loop", "Class"],
      "background": { "type": "color", "value": "#34495e" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "answer-1",
      "type": "answer",
      "enabled": true,
      "durationFrames": 150,
      "correctAnswer": "Variable",
      "explanation": "Variables are containers that store data values.",
      "background": { "type": "color", "value": "#27ae60" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "outro-1",
      "type": "outro",
      "enabled": true,
      "durationFrames": 90,
      "callToAction": "Subscribe for more quizzes!",
      "background": { "type": "color", "value": "#1a1a2e" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    }
  ],
  "globalAudioUrl": "https://example.com/quiz-music.mp3",
  "globalAudioVolume": 0.2
}
```

**Total duration**: 810 frames = 27 seconds at 30fps

### Advanced: Multiple Teaching Scenes with Examples

Complex lesson with multiple teaching sections:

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
      "durationFrames": 120,
      "title": "Python Variables Deep Dive",
      "subtitle": "Advanced Tutorial",
      "background": { "type": "color", "value": "#0f0f1e" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "teaching-1",
      "type": "teaching",
      "enabled": true,
      "durationFrames": 200,
      "topic": "Variable Declaration",
      "background": { "type": "image", "url": "https://example.com/bg1.jpg" },
      "textBlocks": [],
      "imageBlocks": [
        {
          "id": "code-snippet",
          "url": "https://example.com/variable-declaration.png",
          "enabled": true,
          "startFrame": 30,
          "durationFrames": 150
        }
      ],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "example-1",
      "type": "example",
      "enabled": true,
      "durationFrames": 180,
      "label": "Example 1: Simple Assignment",
      "background": { "type": "color", "value": "#1e3a5f" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [
        {
          "id": "example-video",
          "url": "https://example.com/example1.mp4",
          "enabled": true,
          "startFrame": 0,
          "durationFrames": 180,
          "volume": 0.8
        }
      ],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "transition-1",
      "type": "transition",
      "enabled": true,
      "durationFrames": 60,
      "transitionText": "Next: Variable Types",
      "background": { "type": "color", "value": "#000000" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "teaching-2",
      "type": "teaching",
      "enabled": true,
      "durationFrames": 220,
      "topic": "Variable Types",
      "background": { "type": "image", "url": "https://example.com/bg2.jpg" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    },
    {
      "id": "outro-1",
      "type": "outro",
      "enabled": true,
      "durationFrames": 90,
      "callToAction": "Watch the next tutorial!",
      "background": { "type": "color", "value": "#0f0f1e" },
      "textBlocks": [],
      "imageBlocks": [],
      "videoBlocks": [],
      "audioBlocks": [],
      "gifBlocks": [],
      "lottieBlocks": []
    }
  ],
  "captionBlock": {
    "id": "main-captions",
    "srtUrl": "https://example.com/captions.srt",
    "enabled": true,
    "startFrame": 0
  },
  "globalAudioUrl": "https://example.com/voiceover.mp3",
  "globalAudioVolume": 0.5,
  "webhookUrl": "https://n8n.example.com/webhook/render-complete"
}
```

**Total duration**: 870 frames = 29 seconds at 30fps

## Dynamic Scene Manipulation in n8n

### Conditionally Include Scenes

Use n8n expressions to filter scenes based on workflow logic:

```javascript
// In n8n Code node
const baseScenes = [
  { id: "intro-1", type: "intro", ... },
  { id: "teaching-1", type: "teaching", ... },
];

// Add quiz only if user skill level is "beginner"
if ($json.userSkillLevel === "beginner") {
  baseScenes.push(
    { id: "quiz-1", type: "quiz", ... },
    { id: "answer-1", type: "answer", ... }
  );
}

// Always add outro
baseScenes.push({ id: "outro-1", type: "outro", ... });

return { scenes: baseScenes };
```

### Reorder Scenes

```javascript
// In n8n Code node
const scenes = [
  { id: "intro-1", type: "intro", ... },
  { id: "teaching-1", type: "teaching", ... },
  { id: "teaching-2", type: "teaching", ... },
  { id: "outro-1", type: "outro", ... },
];

// Shuffle teaching scenes for variety
const [intro, ...middle] = scenes.slice(0, -1);
const outro = scenes[scenes.length - 1];

// Random reorder (or use custom logic)
const shuffledMiddle = middle.sort(() => Math.random() - 0.5);

return { scenes: [intro, ...shuffledMiddle, outro] };
```

### Disable Scenes Without Removing

```javascript
// In n8n Code node
const scenes = [
  { id: "intro-1", type: "intro", enabled: true, ... },
  { id: "teaching-1", type: "teaching", enabled: true, ... },
  { id: "quiz-1", type: "quiz", enabled: false, ... }, // Skip quiz
  { id: "answer-1", type: "answer", enabled: false, ... }, // Skip answer
  { id: "outro-1", type: "outro", enabled: true, ... },
];

// Disabled scenes won't render but remain in payload structure
return { scenes };
```

### Adjust Scene Duration Dynamically

```javascript
// In n8n Code node
const contentLength = $json.textContent.length;

// Calculate duration based on reading speed (chars per second)
const readingSpeed = 15; // characters per second
const durationSeconds = contentLength / readingSpeed;
const durationFrames = Math.ceil(durationSeconds * 30); // at 30 fps

return {
  scenes: [
    {
      id: "teaching-1",
      type: "teaching",
      durationFrames: durationFrames,
      topic: $json.topic,
      textBlocks: [
        {
          id: "content",
          text: $json.textContent,
          startFrame: 30,
          durationFrames: durationFrames - 60 // Leave padding
        }
      ]
    }
  ]
};
```

## Migration from Block-Based Templates

### When to Use Each Template

| Template | Best For | Structure |
|----------|----------|-----------|
| **Educational16x9** | Simple single-topic videos | Flat list of content blocks |
| **LessonVideo16x9** | Multi-section educational content | Hierarchical scenes with blocks |

### Educational16x9 (Block-Based)

- Single background for entire video
- All content blocks at root level
- Good for: Short explainers, single-concept tutorials
- Duration: Managed by `targetDurationFrames` or explicit block timing

### LessonVideo16x9 (Scene-Based)

- Multiple backgrounds (one per scene)
- Content blocks organized within scenes
- Good for: Full lessons, quizzes, multi-part tutorials
- Duration: Sum of scene durations

### Converting Educational16x9 to LessonVideo16x9

```javascript
// Educational16x9 payload
{
  "templateId": "educational-16x9",
  "textBlocks": [
    { "id": "title", "text": "Intro", ... },
    { "id": "content", "text": "Main content", ... }
  ]
}

// Equivalent LessonVideo16x9 payload
{
  "templateId": "lesson-video-16x9",
  "scenes": [
    {
      "id": "intro",
      "type": "intro",
      "title": "Intro",
      "durationFrames": 150
    },
    {
      "id": "teaching",
      "type": "teaching",
      "topic": "Main Topic",
      "durationFrames": 300,
      "textBlocks": [
        { "id": "content", "text": "Main content", ... }
      ]
    }
  ]
}
```

## Schema Reference

See the full schema definition at:
- `src/shared/schemas.ts` for scene type schemas
- `src/compositions/LessonVideo16x9/schema.ts` for template schema

All schemas use `.strict()` enforcement - attempts to pass template-owned properties (layout, styling) will be rejected with clear error messages.
