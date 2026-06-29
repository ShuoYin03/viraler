# Vlog Rough Cut MVP

AI rough-cut workbench for turning complex vlog or event footage into a structured, editable first-pass timeline.

This repository is a dependency-light MVP prototype. It does not render real video yet. It implements the decision layer that a production SaaS would place between video analysis tools and final rendering:

1. Normalize uploaded clips into a multimodal asset index.
2. Pick story beats for a five-part vlog structure.
3. Compile a non-destructive JSON EDL.
4. Apply creator feedback commands to revise the timeline.
5. Show the resulting workflow in a browser-based SaaS workbench.

## Run

```bash
npm test
npm run rough-cut -- examples/lisbon-project.json
npm run rough-cut -- examples/lisbon-project.json --out rough-cut.json
npm run serve
```

Open `http://localhost:4173` after starting the server.

Use `npm run rough-cut` when you want to test the core planning quality without the UI. It reads a JSON project brief plus clip metadata, then outputs `AssetIndex`, `StoryPlan`, `TimelineEDL`, and a small quality report.

## Fixtures

Tiny metadata fixtures are committed under `fixtures/projects/`. Use
`fixtures/projects/minimal-project.json` when tests need a contract-valid project
without real video files.

Large or private videos belong in the ignored local media folder:

```text
fixtures/
  projects/
    minimal-project.json
  local-media/
    sample-a.mp4
    sample-b.mov
```

Tests must not require files from `fixtures/local-media/`; that folder is for
manual experiments and local evaluation only. See `fixtures/README.md` for the
fixture conventions.

## Core Interfaces

The core boundary is split by responsibility under `src/core/`. Contract helpers live in
`src/core/contracts/`, while `asset-indexer.mjs`, `story-planner.mjs`,
`timeline-compiler.mjs`, `feedback.mjs`, and `quality-report.mjs` own the pipeline stages.
`src/core/pipeline.mjs` remains as a compatibility export for existing callers.

- `ProjectBrief`: target platform, duration, video type, language, style, theme, required clips, and excluded clips.
- `AssetIndex`: normalized clips, shot-level segments, transcript signal, visual tags, audio flags, quality score, and deterministic embedding placeholder.
- `StoryPlan`: five story beats: hook, establish, progress, highlight, resolution.
- `TimelineEDL`: non-destructive edit decision list with video tracks, captions, crops, transitions, music bed, render settings, and feedback history.
- `FeedbackCommand`: local revision operations such as lock, remove, shorten, and extend.

## Current Scope

Implemented:

- Deterministic asset indexing for sample vlog clips.
- Quality scoring based on brightness, stability, resolution, speech, faces, and motion.
- Story beat selection that respects required and excluded clips.
- Editable EDL compilation for vertical social video.
- Feedback commands that preserve locked clips.
- Static browser workbench for inspecting the workflow and exporting JSON.

Not implemented yet:

- Real file upload and object storage.
- FFmpeg proxy generation, transcoding, crop rendering, and final export.
- PySceneDetect shot boundary detection.
- ASR and word-level timestamps.
- Gemini/OpenAI multimodal understanding over real video.
- Multi-user SaaS auth, billing, job queues, and persistence.

## Production Path

The MVP is designed so each mocked layer can be replaced without changing the planner contract:

- Replace `createDemoClips()` with upload metadata plus `ffprobe` output.
- Replace one-segment-per-clip indexing with PySceneDetect shot detection.
- Replace sample transcript fields with ASR output.
- Replace tags with multimodal labels, object/person detection, and embeddings.
- Keep `StoryPlan` and `TimelineEDL` as the planner and editor boundary.
- Feed `TimelineEDL` into FFmpeg or Remotion for preview and final rendering.

## Test Coverage

The tests cover the rough-cut decision layer:

- AssetIndex creation and quality signals.
- StoryPlan chapter selection with required/excluded clips.
- TimelineEDL compilation with crops, captions, reasons, and render settings.
- FeedbackCommand handling for lock, remove, and shorten.
- Demo project and static workbench wiring.
