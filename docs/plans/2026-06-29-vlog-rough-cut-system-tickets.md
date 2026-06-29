# Vlog Rough Cut System Tickets

> **For agents:** one agent owns exactly one ticket. Do not expand scope across ticket boundaries. Use TDD for production behavior. Keep outputs compatible with the shared contracts in Ticket 01.

**Goal:** turn real vlog/event source video files into a measurable, editable rough-cut `TimelineEDL`.

**Architecture:** the system is a staged media pipeline. Heavy media operations are isolated behind adapters, AI understanding is written into durable structured artifacts, and the planner only consumes normalized metadata. This keeps the core decision layer testable without rendering video.

**Tech Stack:** Node.js ESM, Node test runner, FFmpeg/ffprobe CLI, optional Python worker for PySceneDetect, optional ASR/multimodal provider adapters, JSON artifacts, deterministic fixtures.

---

## System Modules

### 1. Project And Artifact Contracts
Owns stable JSON shapes for project briefs, source clips, probes, shots, transcripts, visual labels, embeddings, quality reports, story plans, and `TimelineEDL`.

### 2. Media Ingest And Probe
Turns local video files into normalized `SourceClip` records using `ffprobe`, validates media, extracts duration/resolution/audio/video stream metadata, and records failure reasons.

### 3. Proxy, Audio, And Frame Extraction
Uses FFmpeg to create low-resolution proxy video, normalized audio, thumbnails, and sampled frames for downstream analysis.

### 4. Shot Detection
Splits each clip into shot/segment candidates using scene detection. The first implementation can use FFmpeg scene scores or PySceneDetect behind an adapter.

### 5. Speech And Audio Understanding
Runs ASR over extracted audio, aligns transcript chunks to clip time, and marks speech, silence, and music/noise regions.

### 6. Visual Understanding
Labels frames and shots with objects, locations, people count, action, composition, blur, brightness, motion, and candidate focal points.

### 7. Indexing And Retrieval
Combines probe, shots, transcript, visual labels, and embeddings into the `AssetIndex` consumed by the planner.

### 8. Quality And Dedupe
Scores shots for technical quality, semantic usefulness, redundancy, continuity value, and risk. Excludes broken or low-confidence segments.

### 9. Story Planning
Creates a story plan from `ProjectBrief + AssetIndex`, selecting beats and candidate segments with reasons.

### 10. Timeline Compilation
Compiles the story plan into a non-destructive `TimelineEDL` with tracks, source time ranges, captions, crop instructions, transitions, audio ducking, and render settings.

### 11. Feedback Replanning
Applies user commands such as lock, remove, shorten, extend, prefer person, reduce scenery, preserve chronology, and change style.

### 12. Rendering
Converts `TimelineEDL` to preview and final video via FFmpeg first. Remotion can be added later for advanced typography and motion graphics.

### 13. Evaluation Harness
Measures rough-cut quality with repeatable fixture projects: selected-shot quality, target-duration fit, required-clip inclusion, caption coverage, render success, and human review hooks.

### 14. CLI And Batch Runner
Runs the whole pipeline headlessly on local folders so quality can be tested without UI.

### 15. SaaS Runtime
Adds jobs, persistence, storage, auth, billing, and web UI after the local pipeline is reliable.

---

## Ticket Execution Rules

- Each ticket must add or update tests before implementation.
- Each ticket must preserve `npm test`.
- Each ticket must update docs only for behavior it changes.
- Each ticket must not call paid or network AI APIs unless that ticket explicitly owns the provider adapter.
- Each ticket must prefer fixture media and mocked provider outputs for automated tests.
- Each ticket must output structured artifacts that later tickets can consume.

---

## Tickets

### Ticket 01: Define Shared Pipeline Contracts

**Module:** Project And Artifact Contracts

**Goal:** create stable schema-like contract modules for all pipeline artifacts.

**Files:**
- Create: `src/core/contracts.mjs`
- Create: `test/contracts.test.mjs`
- Modify: `src/core/pipeline.mjs`
- Modify: `src/cli/run-rough-cut.mjs`

**Deliverables:**
- Export contract factory/validation helpers for `ProjectBrief`, `SourceClip`, `MediaProbe`, `ShotSegment`, `TranscriptSegment`, `VisualLabelSet`, `AssetIndex`, `StoryPlan`, `TimelineEDL`, and `QualityReport`.
- Replace ad hoc object assumptions in current core code with contract helpers.
- Validation errors must be actionable and include artifact path/name.

**Acceptance:**
- Invalid missing `brief.id` fails with a clear validation error.
- Invalid clip duration/resolution fails before planning.
- Existing example project still produces a valid `TimelineEDL`.

**Tests:**
- Contract tests for valid and invalid artifacts.
- Regression test that `npm run rough-cut -- examples/lisbon-project.json` still succeeds.

**Dependencies:** none.

---

### Ticket 02: Add Fixture Media Strategy

**Module:** Evaluation Harness

**Goal:** establish where real/synthetic media fixtures live and how tests reference them without committing large files.

**Files:**
- Create: `fixtures/README.md`
- Create: `fixtures/projects/minimal-project.json`
- Create: `test/fixtures.test.mjs`
- Modify: `.gitignore`
- Modify: `README.md`

**Deliverables:**
- Define fixture directory conventions for tiny committed metadata fixtures and untracked local video fixtures.
- Add a minimal project fixture that does not require real video.
- Add docs explaining how to place local test videos.

**Acceptance:**
- Tests do not require large binary media files.
- Local fixture paths are ignored by Git.
- Docs show exact expected folder layout.

**Tests:**
- Verify fixture project JSON validates against contracts.
- Verify ignored local media folder is documented.

**Dependencies:** Ticket 01.

---

### Ticket 03: Implement FFprobe Media Probe Adapter

**Module:** Media Ingest And Probe

**Goal:** extract real video metadata using `ffprobe`.

**Files:**
- Create: `src/media/ffprobe.mjs`
- Create: `test/ffprobe.test.mjs`
- Modify: `src/cli/run-rough-cut.mjs`

**Deliverables:**
- `probeMedia(filePath)` returns duration, width, height, fps, codec, audio stream presence, video stream presence, rotation, and byte size.
- Gracefully fails when `ffprobe` is missing, file does not exist, or stream data is invalid.
- CLI can accept clips with `path` and fill missing metadata through probe.

**Acceptance:**
- Missing file produces a typed probe error, not a crash.
- Existing metadata-only JSON still works.
- If `ffprobe` is unavailable, tests skip only integration probe tests and keep unit tests active.

**Tests:**
- Unit test parser with captured `ffprobe` JSON.
- Integration test gated by fixture video availability.

**Dependencies:** Ticket 01, Ticket 02.

---

### Ticket 04: Folder Ingest To Project JSON

**Module:** Media Ingest And Probe

**Goal:** create a headless command that scans a folder of videos and creates an initial project JSON.

**Files:**
- Create: `src/cli/ingest-folder.mjs`
- Create: `src/media/ingest.mjs`
- Create: `test/ingest-folder.test.mjs`
- Modify: `package.json`
- Modify: `README.md`

**Deliverables:**
- `npm run ingest -- <folder> --out project.json`
- Supported extensions: `.mp4`, `.mov`, `.m4v`, `.webm`.
- Generated clips include stable IDs, file names, paths, probe metadata, and empty transcript/tags.

**Acceptance:**
- Empty folder fails with clear message.
- Non-video files are ignored.
- Output project can be passed to `npm run rough-cut`.

**Tests:**
- Unit tests for extension filtering and ID generation.
- CLI test using temporary fixture metadata or small generated files when available.

**Dependencies:** Ticket 03.

---

### Ticket 05: FFmpeg Proxy Video Generation

**Module:** Proxy, Audio, And Frame Extraction

**Goal:** generate lightweight proxy videos for analysis and preview.

**Files:**
- Create: `src/media/ffmpeg.mjs`
- Create: `src/media/proxy.mjs`
- Create: `test/proxy.test.mjs`
- Modify: `.gitignore`

**Deliverables:**
- `createProxy({ inputPath, outputPath, maxWidth, fps })`.
- Standard default: 720p max width, 24fps, H.264/AAC MP4.
- Records proxy artifact path in clip metadata.

**Acceptance:**
- Does not overwrite existing proxy unless `force: true`.
- Missing FFmpeg returns actionable error.
- Proxy output is placed under ignored artifact directory.

**Tests:**
- Unit test command construction.
- Integration test gated by fixture video and FFmpeg availability.

**Dependencies:** Ticket 03.

---

### Ticket 06: Audio Extraction And Normalization

**Module:** Proxy, Audio, And Frame Extraction

**Goal:** extract normalized mono audio for ASR and audio analysis.

**Files:**
- Create: `src/media/audio.mjs`
- Create: `test/audio-extraction.test.mjs`
- Modify: `src/media/ffmpeg.mjs`

**Deliverables:**
- `extractAudio({ inputPath, outputPath })` writes 16kHz mono WAV.
- Clips without audio produce a structured `no_audio` result.
- Audio artifact paths are added to clip analysis records.

**Acceptance:**
- No-audio videos do not fail the whole project.
- Audio extraction command is deterministic.

**Tests:**
- Unit test command construction.
- Integration test gated by fixture video.

**Dependencies:** Ticket 05.

---

### Ticket 07: Frame Sampling And Thumbnail Extraction

**Module:** Proxy, Audio, And Frame Extraction

**Goal:** extract representative frames for visual understanding.

**Files:**
- Create: `src/media/frames.mjs`
- Create: `test/frames.test.mjs`
- Modify: `src/media/ffmpeg.mjs`

**Deliverables:**
- `sampleFrames({ inputPath, outputDir, everySec, maxFrames })`.
- `createThumbnail({ inputPath, outputPath, atSec })`.
- Returns frame paths with source timestamps.

**Acceptance:**
- Frame timestamps are monotonic.
- Short clips still get at least one frame.
- Output paths are stable across runs.

**Tests:**
- Unit test frame schedule generation.
- Integration test gated by fixture video.

**Dependencies:** Ticket 05.

---

### Ticket 08: Shot Detection Adapter Interface

**Module:** Shot Detection

**Goal:** introduce a provider-neutral shot detection interface.

**Files:**
- Create: `src/analysis/shot-detector.mjs`
- Create: `test/shot-detector.test.mjs`
- Modify: `src/core/pipeline.mjs`

**Deliverables:**
- `detectShots(clip, adapter)` returns `ShotSegment[]`.
- Default adapter returns one full-clip segment for metadata-only tests.
- Pipeline consumes detected shots instead of always creating one segment per clip.

**Acceptance:**
- Existing tests still pass.
- Multi-shot fixture produces multiple segments with valid time ranges.

**Tests:**
- Unit tests for segment validation and fallback behavior.

**Dependencies:** Ticket 01.

---

### Ticket 09: FFmpeg Scene Score Shot Detection

**Module:** Shot Detection

**Goal:** implement a no-Python shot detection adapter using FFmpeg scene score.

**Files:**
- Create: `src/analysis/ffmpeg-scene-detector.mjs`
- Create: `test/ffmpeg-scene-detector.test.mjs`

**Deliverables:**
- Runs FFmpeg scene detection and parses timestamps.
- Configurable scene threshold.
- Falls back to full-clip shot when no cuts are found.

**Acceptance:**
- Detected segments cover the clip without invalid overlaps.
- Very short clips produce one segment.

**Tests:**
- Parser tests with captured FFmpeg output.
- Integration test gated by fixture video.

**Dependencies:** Ticket 08.

---

### Ticket 10: Optional PySceneDetect Adapter

**Module:** Shot Detection

**Goal:** support PySceneDetect as a higher-quality shot detector when installed.

**Files:**
- Create: `src/analysis/pyscenedetect-adapter.mjs`
- Create: `test/pyscenedetect-adapter.test.mjs`
- Modify: `README.md`

**Deliverables:**
- Adapter shells out to `scenedetect`.
- Parses CSV or JSON output into `ShotSegment[]`.
- Detects missing binary and reports setup instructions.

**Acceptance:**
- FFmpeg adapter remains default.
- PySceneDetect adapter can be selected through config.

**Tests:**
- Parser tests with sample output.
- Integration test skipped when `scenedetect` unavailable.

**Dependencies:** Ticket 08, Ticket 09.

---

### Ticket 11: ASR Provider Interface

**Module:** Speech And Audio Understanding

**Goal:** introduce provider-neutral transcription and timestamp contracts.

**Files:**
- Create: `src/analysis/asr-provider.mjs`
- Create: `test/asr-provider.test.mjs`
- Modify: `src/core/pipeline.mjs`

**Deliverables:**
- `transcribeAudio({ audioPath, provider })` returns normalized transcript segments.
- Default fake provider reads transcript from input metadata.
- Transcript segments include `startSec`, `endSec`, `text`, `confidence`, and optional `words`.

**Acceptance:**
- Metadata-only projects still work.
- Transcript segment times are clipped to source duration.

**Tests:**
- Unit tests for transcript normalization.
- Regression tests for captions in `TimelineEDL`.

**Dependencies:** Ticket 06, Ticket 01.

---

### Ticket 12: Local Whisper CLI Adapter

**Module:** Speech And Audio Understanding

**Goal:** add an offline ASR adapter for local testing.

**Files:**
- Create: `src/analysis/whisper-cli-adapter.mjs`
- Create: `test/whisper-cli-adapter.test.mjs`
- Modify: `README.md`

**Deliverables:**
- Adapter calls a configured `whisper` or `whisperx` command.
- Parses JSON/SRT/VTT into normalized transcript segments.
- Provides clear setup error if unavailable.

**Acceptance:**
- Adapter is opt-in.
- No network or API keys required.

**Tests:**
- Parser tests with sample Whisper output.
- Integration skipped when command unavailable.

**Dependencies:** Ticket 11.

---

### Ticket 13: OpenAI Speech Adapter

**Module:** Speech And Audio Understanding

**Goal:** add a network ASR provider behind explicit configuration.

**Files:**
- Create: `src/analysis/openai-speech-adapter.mjs`
- Create: `test/openai-speech-adapter.test.mjs`
- Modify: `.env.example`
- Modify: `README.md`

**Deliverables:**
- Adapter uses `OPENAI_API_KEY` only when selected.
- Converts API response into normalized transcript segments.
- Automated tests use mocked HTTP responses only.

**Acceptance:**
- Missing key fails with setup guidance.
- No test calls the real network.

**Tests:**
- Unit tests with mocked response fixtures.
- Contract test that provider output validates.

**Dependencies:** Ticket 11.

---

### Ticket 14: Silence And Speech Region Detection

**Module:** Speech And Audio Understanding

**Goal:** detect silence and speech density to support trimming decisions.

**Files:**
- Create: `src/analysis/audio-regions.mjs`
- Create: `test/audio-regions.test.mjs`

**Deliverables:**
- Parse FFmpeg `silencedetect` output.
- Produce speech/silence regions per clip.
- Add speech density metrics to segments.

**Acceptance:**
- Silence-only audio does not crash.
- Speech regions align with transcript when transcript exists.

**Tests:**
- Parser tests with captured `silencedetect` output.

**Dependencies:** Ticket 06, Ticket 11.

---

### Ticket 15: Visual Label Provider Interface

**Module:** Visual Understanding

**Goal:** introduce provider-neutral visual labeling for sampled frames and shots.

**Files:**
- Create: `src/analysis/visual-provider.mjs`
- Create: `test/visual-provider.test.mjs`

**Deliverables:**
- `labelVisuals({ frames, provider })` returns shot-level tags, objects, places, action, people count, and confidence.
- Default fake provider maps existing clip tags to labels.
- Results can be merged into `AssetIndex`.

**Acceptance:**
- Existing metadata examples still work.
- Visual labels include confidence and source frame timestamps.

**Tests:**
- Normalization tests.
- Merge tests into `AssetIndex`.

**Dependencies:** Ticket 07, Ticket 01.

---

### Ticket 16: Local Computer Vision Heuristics

**Module:** Visual Understanding

**Goal:** add non-AI visual metrics from frames: brightness, blur, motion estimate, orientation, and composition hints.

**Files:**
- Create: `src/analysis/visual-heuristics.mjs`
- Create: `test/visual-heuristics.test.mjs`

**Deliverables:**
- Calculate brightness and blur from image metadata/pixels where feasible.
- Estimate motion from frame differences when multiple frames exist.
- Produce focal hints: face-center placeholder, composition-center fallback.

**Acceptance:**
- Works without network or API keys.
- If image processing library is unavailable, returns explicit unsupported result for integration path.

**Tests:**
- Unit tests for scoring formulas.
- Fixture tests with tiny generated image data if available.

**Dependencies:** Ticket 07, Ticket 15.

---

### Ticket 17: Multimodal Video Provider Adapter

**Module:** Visual Understanding

**Goal:** add an adapter boundary for Gemini/OpenAI-style video understanding.

**Files:**
- Create: `src/analysis/multimodal-provider.mjs`
- Create: `test/multimodal-provider.test.mjs`
- Modify: `.env.example`
- Modify: `README.md`

**Deliverables:**
- Provider interface accepts clip proxy or sampled frames.
- Returns structured labels and time-coded observations.
- Tests use static mocked provider outputs.

**Acceptance:**
- No production code depends on a specific vendor.
- Missing credentials produce setup guidance.

**Tests:**
- Mocked provider contract tests.
- Merge tests into visual labels.

**Dependencies:** Ticket 15.

---

### Ticket 18: Embedding Provider Interface

**Module:** Indexing And Retrieval

**Goal:** replace deterministic placeholder embeddings with provider-neutral embeddings.

**Files:**
- Create: `src/analysis/embedding-provider.mjs`
- Create: `test/embedding-provider.test.mjs`
- Modify: `src/core/pipeline.mjs`

**Deliverables:**
- Text and visual label embeddings use a common vector shape.
- Default deterministic provider remains for local tests.
- Embedding vectors are versioned.

**Acceptance:**
- Existing tests remain deterministic.
- Index records provider/version metadata.

**Tests:**
- Vector normalization tests.
- Backward-compatible deterministic fixture tests.

**Dependencies:** Ticket 01.

---

### Ticket 19: Asset Index Builder V2

**Module:** Indexing And Retrieval

**Goal:** build `AssetIndex` from real probe, shots, transcripts, visual labels, audio regions, and embeddings.

**Files:**
- Create: `src/core/asset-index-builder.mjs`
- Create: `test/asset-index-builder.test.mjs`
- Modify: `src/core/pipeline.mjs`

**Deliverables:**
- `buildAssetIndex({ clips, probes, shots, transcripts, visualLabels, audioRegions, embeddings })`.
- Preserves current `createAssetIndex(clips)` as compatibility wrapper.
- Each segment records provenance for all signals.

**Acceptance:**
- Incomplete signals produce degraded but valid index.
- Segment IDs are stable across runs.

**Tests:**
- Full fixture index build.
- Missing transcript/visual/probe partial builds.

**Dependencies:** Ticket 08, Ticket 11, Ticket 14, Ticket 15, Ticket 18.

---

### Ticket 20: Quality Scoring V2

**Module:** Quality And Dedupe

**Goal:** improve technical and editorial quality scoring for vlog shots.

**Files:**
- Create: `src/core/quality-scoring.mjs`
- Create: `test/quality-scoring.test.mjs`
- Modify: `src/core/asset-index-builder.mjs`

**Deliverables:**
- Separate scores: technical, semantic, continuity, novelty, risk, overall.
- Penalize blur, darkness, instability, too-short shots, duplicate visual tags, excluded clips.
- Boost speech, faces, clear event/highlight signals, required clips.

**Acceptance:**
- Bad shaky/dark sample scores low.
- Required clip can be selected but still records risk if quality is poor.

**Tests:**
- Table-driven score tests.
- Regression against current Lisbon fixture.

**Dependencies:** Ticket 19.

---

### Ticket 21: Duplicate And Near-Duplicate Detection

**Module:** Quality And Dedupe

**Goal:** detect redundant shots before story planning.

**Files:**
- Create: `src/core/dedupe.mjs`
- Create: `test/dedupe.test.mjs`
- Modify: `src/core/asset-index-builder.mjs`

**Deliverables:**
- Group duplicate/near-duplicate segments using embeddings, timestamps, labels, and file names.
- Mark primary segment per group.
- Planner avoids non-primary duplicates unless explicitly required.

**Acceptance:**
- Duplicate group is visible in `AssetIndex`.
- Planner does not select multiple duplicate shots for different beats.

**Tests:**
- Duplicate grouping tests.
- Planner regression with duplicate clips.

**Dependencies:** Ticket 18, Ticket 20.

---

### Ticket 22: Story Planner V2 With Templates

**Module:** Story Planning

**Goal:** upgrade planner to explicit configurable story templates.

**Files:**
- Create: `src/core/story-templates.mjs`
- Create: `src/core/story-planner.mjs`
- Create: `test/story-planner-v2.test.mjs`
- Modify: `src/core/pipeline.mjs`

**Deliverables:**
- Templates: travel recap, event recap, daily vlog, brand BTS, generic montage.
- Each template defines beats, target duration ranges, required signal preferences, and fallback strategy.
- Planner returns candidate alternatives per beat, not just one selected segment.

**Acceptance:**
- Travel template prefers place/context/progression/closing.
- Event template prefers venue/crowd/speaker/reaction/highlight.
- Required clips are preserved.

**Tests:**
- Template-specific planner fixtures.
- Required/excluded clip tests.

**Dependencies:** Ticket 20, Ticket 21.

---

### Ticket 23: Chronology And Continuity Rules

**Module:** Story Planning

**Goal:** prevent incoherent shot ordering in vlog rough cuts.

**Files:**
- Create: `src/core/continuity.mjs`
- Create: `test/continuity.test.mjs`
- Modify: `src/core/story-planner.mjs`

**Deliverables:**
- Add rules for chronological order, location changes, repeated people shots, speech continuity, and visual jump avoidance.
- Planner can choose `preserveChronology: true/false`.

**Acceptance:**
- Chronological mode does not place late closing shots before middle beats unless used as hook intentionally.
- Non-chronological mode allows highlight-first hook.

**Tests:**
- Ordered fixture tests.
- Hook exception tests.

**Dependencies:** Ticket 22.

---

### Ticket 24: Timeline Compiler V2

**Module:** Timeline Compilation

**Goal:** compile richer plans into a render-ready non-destructive EDL.

**Files:**
- Create: `src/core/timeline-compiler.mjs`
- Create: `test/timeline-compiler-v2.test.mjs`
- Modify: `src/core/pipeline.mjs`

**Deliverables:**
- Timeline tracks: video, captions, source audio, music bed, voiceover placeholder.
- Clip-level fields: source in/out, timeline in/out, crop, speed, transition, reason, quality warnings.
- Caption timings from transcript segments.

**Acceptance:**
- Timeline has no overlaps unless explicitly crossfaded.
- Source time ranges stay within source segments.
- Render settings match target platform.

**Tests:**
- EDL invariants.
- Caption alignment tests.
- Platform aspect ratio tests.

**Dependencies:** Ticket 22, Ticket 23.

---

### Ticket 25: Smart Reframe Crop Planner

**Module:** Timeline Compilation

**Goal:** generate crop instructions for horizontal-to-vertical social video.

**Files:**
- Create: `src/core/crop-planner.mjs`
- Create: `test/crop-planner.test.mjs`
- Modify: `src/core/timeline-compiler.mjs`

**Deliverables:**
- Crop modes: `center`, `face-center`, `action-center`, `manual`, `keep-original`.
- Uses visual labels/focal hints when available.
- Emits safe-zone metadata for captions and platform UI.

**Acceptance:**
- Horizontal clips get valid 9:16 crop windows.
- Vertical clips avoid unnecessary cropping.
- Missing focal data falls back to center crop.

**Tests:**
- Crop geometry tests.
- Orientation tests.

**Dependencies:** Ticket 16, Ticket 24.

---

### Ticket 26: Caption Planner

**Module:** Timeline Compilation

**Goal:** turn transcript segments into readable social captions.

**Files:**
- Create: `src/core/caption-planner.mjs`
- Create: `test/caption-planner.test.mjs`
- Modify: `src/core/timeline-compiler.mjs`

**Deliverables:**
- Caption line breaking.
- Max characters per line.
- Word/time clipping to selected source ranges.
- Style metadata, not burned-in rendering.

**Acceptance:**
- Captions do not include text outside selected source range.
- Empty transcript produces no captions but no failure.

**Tests:**
- Line-break tests.
- Source range clipping tests.

**Dependencies:** Ticket 11, Ticket 24.

---

### Ticket 27: Feedback Command V2

**Module:** Feedback Replanning

**Goal:** expand feedback operations for iterative quality testing.

**Files:**
- Create: `src/core/feedback.mjs`
- Create: `test/feedback-v2.test.mjs`
- Modify: `src/core/pipeline.mjs`

**Deliverables:**
- Commands: lock, remove, shorten, extend, preferPerson, reduceScenery, preserveChronology, changeStyle, includeClip, excludeClip.
- Commands produce a new plan/timeline and preserve history.
- Locked clips remain untouched.

**Acceptance:**
- Removing a clip backfills a reasonable alternative when available.
- Preserve chronology changes ordering but keeps required clips.

**Tests:**
- Command-specific tests.
- Regression for locked clip immutability.

**Dependencies:** Ticket 22, Ticket 24.

---

### Ticket 28: FFmpeg Preview Renderer

**Module:** Rendering

**Goal:** render a low-resolution preview MP4 from `TimelineEDL`.

**Files:**
- Create: `src/render/ffmpeg-preview-renderer.mjs`
- Create: `test/ffmpeg-preview-renderer.test.mjs`
- Modify: `package.json`
- Modify: `README.md`

**Deliverables:**
- `npm run render-preview -- timeline.json --out preview.mp4`.
- Applies clip trimming and concatenation.
- Uses crop instructions where feasible.

**Acceptance:**
- Metadata-only projects fail with clear missing-source error.
- Real fixture project renders preview when FFmpeg and media files exist.

**Tests:**
- Command generation unit tests.
- Integration gated by fixture media.

**Dependencies:** Ticket 24, Ticket 25.

---

### Ticket 29: Caption Burn-In Renderer

**Module:** Rendering

**Goal:** burn captions into preview/final video using FFmpeg.

**Files:**
- Create: `src/render/caption-renderer.mjs`
- Create: `test/caption-renderer.test.mjs`
- Modify: `src/render/ffmpeg-preview-renderer.mjs`

**Deliverables:**
- Generate temporary ASS/SRT caption files from `TimelineEDL`.
- Apply caption safe-zone placement.
- Preserve caption style metadata.

**Acceptance:**
- Captions align with selected timeline timestamps.
- No-caption timeline renders without caption filter.

**Tests:**
- ASS/SRT generation tests.
- FFmpeg command tests.

**Dependencies:** Ticket 26, Ticket 28.

---

### Ticket 30: Final Render Export

**Module:** Rendering

**Goal:** render full-resolution export from `TimelineEDL`.

**Files:**
- Create: `src/render/final-renderer.mjs`
- Create: `test/final-renderer.test.mjs`
- Modify: `package.json`

**Deliverables:**
- `npm run render-final -- timeline.json --out final.mp4`.
- Platform presets for reels/tiktok/shorts/youtube/square.
- Reports render duration, output size, and FFmpeg logs.

**Acceptance:**
- Final render uses platform render settings.
- Output failure includes command and stderr excerpt.

**Tests:**
- Preset tests.
- Command generation tests.
- Integration gated by fixture media.

**Dependencies:** Ticket 28, Ticket 29.

---

### Ticket 31: End-To-End Local Pipeline CLI

**Module:** CLI And Batch Runner

**Goal:** run real video folder through ingest, analysis, planning, and optional preview render.

**Files:**
- Create: `src/cli/run-local-pipeline.mjs`
- Create: `test/run-local-pipeline.test.mjs`
- Modify: `package.json`
- Modify: `README.md`

**Deliverables:**
- `npm run pipeline -- <folder> --out artifacts/project`.
- Stages can be skipped/resumed.
- Writes all artifacts: project JSON, probes, shots, transcripts, visual labels, asset index, story plan, timeline, quality report.

**Acceptance:**
- Metadata-only dry run works without FFmpeg.
- Real-media run uses available adapters and reports missing optional tools.

**Tests:**
- Dry-run E2E test.
- Integration gated by fixture media and tools.

**Dependencies:** Ticket 04, Ticket 19, Ticket 24, Ticket 28.

---

### Ticket 32: Quality Evaluation Report

**Module:** Evaluation Harness

**Goal:** generate objective metrics for rough-cut quality.

**Files:**
- Create: `src/eval/quality-report.mjs`
- Create: `test/quality-report.test.mjs`
- Modify: `src/cli/run-rough-cut.mjs`

**Deliverables:**
- Metrics: selected average quality, target duration fit, required clip inclusion, excluded clip avoidance, caption coverage, duplicate penalty, continuity score, render readiness.
- Human-readable warnings and JSON metrics.

**Acceptance:**
- Low-quality selected clip triggers warning.
- Missing required clip triggers warning.
- Good Lisbon fixture stays warning-free.

**Tests:**
- Table-driven warning tests.
- CLI output tests.

**Dependencies:** Ticket 20, Ticket 21, Ticket 24.

---

### Ticket 33: Human Review Dataset Format

**Module:** Evaluation Harness

**Goal:** define a repeatable way to compare rough-cut versions with human ratings.

**Files:**
- Create: `src/eval/review-dataset.mjs`
- Create: `test/review-dataset.test.mjs`
- Create: `docs/review-dataset-format.md`

**Deliverables:**
- JSON format for project ID, source set, timeline version, reviewer ratings, comments, and edit decisions.
- CLI helper to initialize a review file from a timeline.

**Acceptance:**
- Review files validate.
- Ratings can be aggregated by project/template.

**Tests:**
- Validation tests.
- Aggregation tests.

**Dependencies:** Ticket 32.

---

### Ticket 34: Golden Fixture Regression Suite

**Module:** Evaluation Harness

**Goal:** prevent planner quality regressions with fixture expectations.

**Files:**
- Create: `fixtures/golden/lisbon.expected.json`
- Create: `test/golden-regression.test.mjs`
- Modify: `README.md`

**Deliverables:**
- Store expected selected clips, chapter roles, duration range, warning count.
- Test current planner against golden expectations.
- Include update command/documentation for intentional changes.

**Acceptance:**
- Accidental planner output changes fail tests.
- Intentional updates are documented.

**Tests:**
- Golden regression tests.

**Dependencies:** Ticket 32.

---

### Ticket 35: Adapter Configuration System

**Module:** CLI And Batch Runner

**Goal:** centralize provider/tool configuration.

**Files:**
- Create: `src/config/config.mjs`
- Create: `test/config.test.mjs`
- Create: `.env.example`
- Modify: `README.md`

**Deliverables:**
- Config sources: defaults, config JSON, environment variables, CLI flags.
- Select adapters: shot detector, ASR provider, visual provider, embedding provider, renderer.
- Validate config before pipeline run.

**Acceptance:**
- Missing required provider key is caught before work starts.
- Defaults support local no-network mode.

**Tests:**
- Precedence tests.
- Validation tests.

**Dependencies:** Ticket 03, Ticket 08, Ticket 11, Ticket 15, Ticket 18.

---

### Ticket 36: Artifact Store

**Module:** CLI And Batch Runner

**Goal:** manage local artifacts consistently across pipeline stages.

**Files:**
- Create: `src/storage/artifact-store.mjs`
- Create: `test/artifact-store.test.mjs`
- Modify: `src/cli/run-local-pipeline.mjs`

**Deliverables:**
- Read/write JSON artifacts by stage.
- Store media artifacts under ignored project output directory.
- Include manifest with stage status and timestamps.

**Acceptance:**
- Pipeline can resume from existing artifacts.
- Corrupt artifact produces clear error.

**Tests:**
- Read/write/resume tests.
- Corrupt JSON test.

**Dependencies:** Ticket 31, Ticket 35.

---

### Ticket 37: Job Runner Abstraction

**Module:** SaaS Runtime

**Goal:** define background job interfaces before introducing a real queue.

**Files:**
- Create: `src/jobs/job-runner.mjs`
- Create: `test/job-runner.test.mjs`

**Deliverables:**
- Local in-process job runner with job status.
- Stages: ingest, analyze, plan, render.
- Progress events and failure payloads.

**Acceptance:**
- Failed stage records error and stops dependent stages.
- Completed stage artifacts are discoverable.

**Tests:**
- Success/failure job tests.
- Progress event tests.

**Dependencies:** Ticket 36.

---

### Ticket 38: Minimal Persistence Model

**Module:** SaaS Runtime

**Goal:** define persistent project/job/artifact records without choosing a hosted database yet.

**Files:**
- Create: `src/storage/project-store.mjs`
- Create: `test/project-store.test.mjs`
- Create: `docs/persistence-model.md`

**Deliverables:**
- File-backed store for local development.
- Records: project, clip, artifact, job, timeline version, feedback command.
- Interfaces are database-portable.

**Acceptance:**
- Store can load project and latest timeline.
- Store can append feedback command and timeline version.

**Tests:**
- CRUD tests.
- Versioning tests.

**Dependencies:** Ticket 36, Ticket 37.

---

### Ticket 39: API Boundary For Future Web App

**Module:** SaaS Runtime

**Goal:** define API handlers without committing to a full framework.

**Files:**
- Create: `src/api/handlers.mjs`
- Create: `test/api-handlers.test.mjs`

**Deliverables:**
- Handler functions: create project, upload registered clip metadata, start analysis job, get job status, get artifacts, apply feedback.
- No HTTP server required yet; pure functions over stores/jobs.

**Acceptance:**
- Handlers validate inputs and return stable response shapes.
- Feedback handler creates a new timeline version.

**Tests:**
- Handler unit tests with in-memory stores.

**Dependencies:** Ticket 37, Ticket 38.

---

### Ticket 40: Documentation For Agent Handoff

**Module:** Cross-Cutting

**Goal:** make the backlog executable by future agents without re-discovery.

**Files:**
- Create: `docs/agent-handoff.md`
- Modify: `README.md`
- Modify: `docs/plans/2026-06-29-vlog-rough-cut-system-tickets.md`

**Deliverables:**
- Explain current state, architecture, test commands, ticket rules, and how to pick the next ticket.
- Include a dependency graph summary.
- Include definition of done.

**Acceptance:**
- A new agent can start Ticket 01 from docs alone.
- Docs state that one agent owns one ticket only.

**Tests:**
- Documentation link/path check if a docs test exists; otherwise `npm test`.

**Dependencies:** none, but best done after initial tickets are accepted.

---

## Recommended Execution Order

### Phase 1: Contracts And Local Real-Media Ingest
Ticket 01 -> Ticket 02 -> Ticket 03 -> Ticket 04

### Phase 2: Media Artifacts
Ticket 05 -> Ticket 06 -> Ticket 07

### Phase 3: Analysis Signals
Ticket 08 -> Ticket 09 -> Ticket 11 -> Ticket 14 -> Ticket 15 -> Ticket 16 -> Ticket 18

Optional provider tickets can run after interfaces are stable:
Ticket 10, Ticket 12, Ticket 13, Ticket 17

### Phase 4: Better Planning
Ticket 19 -> Ticket 20 -> Ticket 21 -> Ticket 22 -> Ticket 23 -> Ticket 24 -> Ticket 25 -> Ticket 26 -> Ticket 27

### Phase 5: Render And Evaluation
Ticket 28 -> Ticket 29 -> Ticket 30 -> Ticket 31 -> Ticket 32 -> Ticket 33 -> Ticket 34

### Phase 6: Runtime And SaaS Boundary
Ticket 35 -> Ticket 36 -> Ticket 37 -> Ticket 38 -> Ticket 39 -> Ticket 40

---

## First Ticket To Assign

Start with **Ticket 01: Define Shared Pipeline Contracts**. It is the contract foundation for every future agent and prevents each later ticket from inventing incompatible JSON shapes.
