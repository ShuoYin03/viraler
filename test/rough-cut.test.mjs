import assert from "node:assert/strict";
import { test } from "node:test";

import {
  applyFeedback,
  compileTimeline,
  createAssetIndex,
  createStoryPlan
} from "../src/core/pipeline.mjs";

const brief = {
  id: "project-travel-recap",
  title: "Lisbon creator day",
  platform: "reels",
  targetDurationSec: 72,
  videoType: "travel_vlog",
  language: "en",
  style: "warm documentary",
  theme: "A creator explores Lisbon before a meetup",
  mustIncludeClipIds: ["clip-meetup"],
  excludeClipIds: ["clip-bad"]
};

const clips = [
  {
    id: "clip-tram",
    fileName: "tram-arrival.mp4",
    durationSec: 18,
    width: 3840,
    height: 2160,
    hasAudio: true,
    transcript: "We just arrived in Lisbon and the old tram is coming around the corner.",
    tags: ["city", "arrival", "tram", "movement"],
    shotType: "establishing",
    brightness: 0.72,
    stability: 0.82,
    faces: 0,
    motion: 0.58
  },
  {
    id: "clip-host",
    fileName: "host-walk.mp4",
    durationSec: 28,
    width: 1920,
    height: 1080,
    hasAudio: true,
    transcript: "I only have one day here, so I want to find the small details before the event starts.",
    tags: ["host", "walking", "anticipation", "street"],
    shotType: "talking",
    brightness: 0.64,
    stability: 0.74,
    faces: 1,
    motion: 0.42
  },
  {
    id: "clip-market",
    fileName: "market.mp4",
    durationSec: 24,
    width: 1080,
    height: 1920,
    hasAudio: false,
    transcript: "",
    tags: ["market", "food", "texture", "broll"],
    shotType: "detail",
    brightness: 0.78,
    stability: 0.88,
    faces: 0,
    motion: 0.35
  },
  {
    id: "clip-meetup",
    fileName: "meetup.mp4",
    durationSec: 36,
    width: 1920,
    height: 1080,
    hasAudio: true,
    transcript: "The meetup is full, everyone is sharing what they built, and the room finally feels alive.",
    tags: ["meetup", "people", "reaction", "highlight"],
    shotType: "event",
    brightness: 0.68,
    stability: 0.76,
    faces: 4,
    motion: 0.52
  },
  {
    id: "clip-sunset",
    fileName: "sunset.mp4",
    durationSec: 22,
    width: 3840,
    height: 2160,
    hasAudio: false,
    transcript: "",
    tags: ["sunset", "closing", "city", "emotion"],
    shotType: "closing",
    brightness: 0.81,
    stability: 0.9,
    faces: 0,
    motion: 0.22
  },
  {
    id: "clip-bad",
    fileName: "dark-shaky.mp4",
    durationSec: 14,
    width: 1920,
    height: 1080,
    hasAudio: true,
    transcript: "This clip should not be used.",
    tags: ["duplicate", "bad"],
    shotType: "detail",
    brightness: 0.16,
    stability: 0.2,
    faces: 0,
    motion: 0.9
  }
];

test("creates a multimodal asset index with stable segments and quality signals", () => {
  const index = createAssetIndex(clips);

  assert.equal(index.clips.length, clips.length);
  assert.ok(index.segments.length >= clips.length);
  assert.ok(index.segments.every((segment) => segment.id.includes("shot")));
  assert.ok(index.segments.every((segment) => segment.quality.score >= 0 && segment.quality.score <= 1));

  const badSegment = index.segments.find((segment) => segment.clipId === "clip-bad");
  assert.ok(badSegment.quality.score < 0.45);
  assert.deepEqual(index.dictionary.peopleLabels, ["host", "people"]);
});

test("plans a five-beat vlog story while respecting required and excluded clips", () => {
  const index = createAssetIndex(clips);
  const plan = createStoryPlan(brief, index);

  assert.deepEqual(
    plan.chapters.map((chapter) => chapter.role),
    ["hook", "establish", "progress", "highlight", "resolution"]
  );
  assert.ok(plan.chapters.some((chapter) => chapter.segmentIds.some((id) => id.startsWith("clip-meetup"))));
  assert.ok(plan.chapters.every((chapter) => chapter.segmentIds.every((id) => !id.startsWith("clip-bad"))));
  assert.ok(plan.rationale.includes("70%-80% editable rough cut"));
});

test("compiles a non-destructive editable timeline EDL with captions, crops, and reasons", () => {
  const index = createAssetIndex(clips);
  const plan = createStoryPlan(brief, index);
  const timeline = compileTimeline(brief, plan, index);

  assert.equal(timeline.projectId, brief.id);
  assert.equal(timeline.renderSettings.aspectRatio, "9:16");
  assert.ok(timeline.tracks.video.length >= 5);
  assert.ok(timeline.tracks.video.every((clip) => clip.source.clipId && clip.source.inSec < clip.source.outSec));
  assert.ok(timeline.tracks.video.every((clip) => clip.crop.mode === "smart-reframe"));
  assert.ok(timeline.tracks.captions.some((caption) => caption.text.includes("Lisbon")));
  assert.ok(timeline.tracks.video.some((clip) => clip.reason.includes("highlight")));
});

test("applies feedback commands without mutating locked clips", () => {
  const index = createAssetIndex(clips);
  const plan = createStoryPlan(brief, index);
  const timeline = compileTimeline(brief, plan, index);
  const lockedId = timeline.tracks.video.find((clip) => clip.source.clipId === "clip-meetup").id;
  const removedId = timeline.tracks.video.find((clip) => clip.source.clipId === "clip-market").id;

  const revised = applyFeedback(timeline, index, [
    { type: "lock", targetId: lockedId },
    { type: "remove", targetId: removedId },
    { type: "shorten", amountSec: 18 }
  ]);

  assert.equal(revised.feedbackHistory.length, 3);
  assert.ok(revised.tracks.video.find((clip) => clip.id === lockedId).locked);
  assert.ok(!revised.tracks.video.some((clip) => clip.id === removedId));
  assert.ok(revised.durationSec < timeline.durationSec);
  assert.ok(revised.tracks.video.find((clip) => clip.id === lockedId).source.outSec > 0);
});
