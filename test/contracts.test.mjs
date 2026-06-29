import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { test } from "node:test";

import {
  assertValidTimelineEDL,
  createAssetIndexContract,
  createMediaProbeContract,
  createProjectBriefContract,
  createQualityReportContract,
  createShotSegmentContract,
  createSourceClipContract,
  createStoryPlanContract,
  createTimelineEDLContract,
  createTranscriptSegmentContract,
  createVisualLabelSetContract,
  validateProjectInput
} from "../src/core/contracts.mjs";
import {
  compileTimeline,
  createAssetIndex,
  createStoryPlan
} from "../src/core/pipeline.mjs";

const validBrief = {
  id: "project-001",
  title: "Test vlog",
  platform: "reels",
  targetDurationSec: 60,
  videoType: "travel_vlog",
  language: "en",
  style: "warm documentary",
  theme: "A compact test story",
  mustIncludeClipIds: ["clip-001"],
  excludeClipIds: []
};

const validClip = {
  id: "clip-001",
  fileName: "clip-001.mp4",
  durationSec: 12,
  width: 1920,
  height: 1080,
  hasAudio: true,
  transcript: "A clear moment with useful narration.",
  tags: ["host", "highlight"],
  shotType: "talking",
  brightness: 0.7,
  stability: 0.8,
  faces: 1,
  motion: 0.3
};

test("contract factories normalize valid pipeline artifact shapes", () => {
  const brief = createProjectBriefContract(validBrief, "project.brief");
  const clip = createSourceClipContract(validClip, "project.clips[0]");
  const probe = createMediaProbeContract(
    {
      clipId: clip.id,
      durationSec: clip.durationSec,
      width: clip.width,
      height: clip.height,
      fps: 30,
      videoCodec: "h264",
      audioCodec: "aac",
      hasVideo: true,
      hasAudio: true,
      rotation: 0,
      byteSize: 1024
    },
    "probes[0]"
  );
  const transcript = createTranscriptSegmentContract(
    {
      clipId: clip.id,
      startSec: 0,
      endSec: 4,
      text: "A clear moment",
      confidence: 0.91
    },
    "transcripts[0]"
  );
  const visual = createVisualLabelSetContract(
    {
      clipId: clip.id,
      segmentId: "clip-001-shot-001",
      tags: ["host"],
      objects: ["person"],
      places: ["street"],
      action: "talking",
      peopleCount: 1,
      confidence: 0.88,
      sourceFrames: [{ timestampSec: 1.2, path: "frames/clip-001-001.jpg" }]
    },
    "visualLabels[0]"
  );
  const shot = createShotSegmentContract(
    {
      id: "clip-001-shot-001",
      clipId: clip.id,
      startSec: 0,
      endSec: 12,
      durationSec: 12,
      transcript: { text: transcript.text, confidence: transcript.confidence },
      visual: { tags: visual.tags, shotType: "talking", faces: 1, motion: 0.3, orientation: "horizontal" },
      audio: { hasSpeech: true, hasAudio: true },
      quality: { score: 0.79, brightness: 0.7, stability: 0.8 },
      embedding: [0.1, 0.2, 0.3],
      order: 0
    },
    "assetIndex.segments[0]"
  );
  const assetIndex = createAssetIndexContract(
    {
      version: "0.1.0",
      clips: [clip],
      segments: [shot],
      dictionary: { tags: ["host"], peopleLabels: ["host"], placeLabels: [], shotTypes: ["talking"] },
      createdAt: new Date(0).toISOString()
    },
    "assetIndex"
  );
  const storyPlan = createStoryPlanContract(
    {
      id: "project-001-story-plan",
      projectId: brief.id,
      template: "travel-recap",
      targetDurationSec: brief.targetDurationSec,
      chapters: [
        {
          id: "chapter-hook",
          role: "hook",
          title: "Opening hook",
          purpose: "Start strongly.",
          segmentIds: [shot.id],
          pacing: { maxSec: 8, energy: "medium" },
          rationale: "uses narration"
        }
      ],
      rationale: "editable rough cut"
    },
    "storyPlan"
  );
  const timeline = createTimelineEDLContract(
    {
      version: "0.1.0",
      projectId: brief.id,
      title: brief.title,
      durationSec: 6,
      renderSettings: { aspectRatio: "9:16", width: 1080, height: 1920, fps: 30 },
      tracks: {
        video: [
          {
            id: "tl-001",
            chapterId: "chapter-hook",
            role: "hook",
            startSec: 0,
            endSec: 6,
            source: { clipId: clip.id, segmentId: shot.id, inSec: 0, outSec: 6 },
            crop: { mode: "smart-reframe", aspectRatio: "9:16", focus: "face-center", safeZone: "platform-ui-aware" },
            speed: 1,
            transition: "hard-cut",
            reason: "hook"
          }
        ],
        captions: [
          {
            id: "cap-tl-001",
            startSec: 0,
            endSec: 6,
            text: "A clear moment",
            language: "en",
            style: "social-bold",
            sourceClipId: clip.id
          }
        ],
        audio: [{ id: "music-bed-01", type: "music-bed", startSec: 0, endSec: 6 }]
      },
      feedbackHistory: [],
      exportTargets: ["json-edl"]
    },
    "timeline"
  );
  const report = createQualityReportContract(
    {
      averageSelectedQuality: 0.79,
      selectedClipCount: 1,
      timelineDurationSec: timeline.durationSec,
      targetDurationSec: brief.targetDurationSec,
      warnings: []
    },
    "qualityReport"
  );

  assert.equal(probe.hasVideo, true);
  assert.equal(assetIndex.segments[0].id, shot.id);
  assert.equal(storyPlan.chapters[0].segmentIds[0], shot.id);
  assert.equal(timeline.tracks.video[0].source.clipId, clip.id);
  assert.equal(report.warnings.length, 0);
});

test("missing brief id fails with an actionable artifact path", () => {
  assert.throws(
    () => validateProjectInput({ brief: { ...validBrief, id: "" }, clips: [validClip] }),
    /project\.brief\.id is required/
  );
});

test("invalid clip duration and resolution fail before planning", () => {
  assert.throws(
    () => createSourceClipContract({ ...validClip, durationSec: 0 }, "project.clips[0]"),
    /project\.clips\[0\]\.durationSec must be greater than 0/
  );
  assert.throws(
    () => createSourceClipContract({ ...validClip, width: 0 }, "project.clips[0]"),
    /project\.clips\[0\]\.width must be greater than 0/
  );
  assert.throws(
    () => createSourceClipContract({ ...validClip, height: -1 }, "project.clips[0]"),
    /project\.clips\[0\]\.height must be greater than 0/
  );
});

test("existing example project produces a contract-valid TimelineEDL", () => {
  const rawProject = JSON.parse(readFileSync("examples/lisbon-project.json", "utf8"));
  const input = validateProjectInput(rawProject);
  const assetIndex = createAssetIndex(input.clips);
  const storyPlan = createStoryPlan(input.brief, assetIndex);
  const timeline = compileTimeline(input.brief, storyPlan, assetIndex);

  assertValidTimelineEDL(timeline, "timeline");
  assert.equal(timeline.projectId, rawProject.brief.id);
});

test("CLI rejects invalid project contracts before rough-cut planning", () => {
  mkdirSync("tmp-contracts", { recursive: true });
  const inputPath = "tmp-contracts/invalid-project.json";
  writeFileSync(
    inputPath,
    JSON.stringify({ brief: { ...validBrief, id: "" }, clips: [validClip] }, null, 2),
    "utf8"
  );

  const result = spawnSync(process.execPath, ["src/cli/run-rough-cut.mjs", inputPath], {
    encoding: "utf8"
  });

  rmSync("tmp-contracts", { recursive: true, force: true });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /project\.brief\.id is required/);
});
