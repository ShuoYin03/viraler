import { createAssetIndex } from "./asset-indexer.mjs";
import { applyFeedback } from "./feedback.mjs";
import { createStoryPlan } from "./story-planner.mjs";
import { compileTimeline } from "./timeline-compiler.mjs";

export function createDemoProject(feedbackCommands = []) {
  const brief = {
    id: "demo-lisbon-vlog",
    title: "Lisbon creator day",
    platform: "reels",
    targetDurationSec: 78,
    videoType: "travel_vlog",
    language: "en",
    style: "warm documentary",
    theme: "A creator explores Lisbon before a builder meetup",
    mustIncludeClipIds: ["clip-meetup"],
    excludeClipIds: ["clip-bad"]
  };

  const assetIndex = createAssetIndex(createDemoClips());
  const storyPlan = createStoryPlan(brief, assetIndex);
  const baseTimeline = compileTimeline(brief, storyPlan, assetIndex);
  const timeline = feedbackCommands.length
    ? applyFeedback(baseTimeline, assetIndex, feedbackCommands)
    : baseTimeline;

  return {
    brief,
    assetIndex,
    storyPlan,
    timeline,
    metrics: createMetrics(timeline, assetIndex)
  };
}

export function createDemoClips() {
  return [
    {
      id: "clip-tram",
      fileName: "01-tram-arrival.mp4",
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
      fileName: "02-host-walk.mp4",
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
      fileName: "03-market.mp4",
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
      id: "clip-cafe",
      fileName: "04-cafe-build.mp4",
      durationSec: 31,
      width: 1920,
      height: 1080,
      hasAudio: true,
      transcript: "I am putting the demo together in a tiny cafe before we head to the venue.",
      tags: ["host", "work", "setup", "anticipation"],
      shotType: "talking",
      brightness: 0.69,
      stability: 0.79,
      faces: 1,
      motion: 0.31
    },
    {
      id: "clip-meetup",
      fileName: "05-meetup.mp4",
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
      fileName: "06-sunset.mp4",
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
      fileName: "99-dark-shaky.mp4",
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
}

function createMetrics(timeline, assetIndex) {
  const usedClipIds = new Set(timeline.tracks.video.map((clip) => clip.source.clipId));
  const speechClips = timeline.tracks.captions.length;
  const averageQuality =
    timeline.tracks.video.reduce((total, clip) => {
      const segment = assetIndex.segments.find((item) => item.id === clip.source.segmentId);
      return total + (segment?.quality.score ?? 0);
    }, 0) / Math.max(1, timeline.tracks.video.length);

  return {
    sourceClips: assetIndex.clips.length,
    indexedSegments: assetIndex.segments.length,
    usedClips: usedClipIds.size,
    plannedDurationSec: timeline.durationSec,
    captionedClips: speechClips,
    editabilityScore: round(Math.min(0.95, 0.58 + averageQuality * 0.32 + speechClips * 0.02)),
    renderReadiness: timeline.tracks.video.length > 0 ? "proxy-ready" : "needs-assets"
  };
}

function round(value) {
  return Math.round(value * 100) / 100;
}
