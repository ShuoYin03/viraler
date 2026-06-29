import {
  createAssetIndexContract,
  createProjectBriefContract,
  createQualityReportContract,
  createTimelineEDLContract
} from "./contracts.mjs";
import { round } from "./number-utils.mjs";

export function createQualityReport(brief, assetIndex, timeline) {
  const normalizedBrief = createProjectBriefContract(brief, "brief");
  const normalizedAssetIndex = createAssetIndexContract(assetIndex, "assetIndex");
  const normalizedTimeline = createTimelineEDLContract(timeline, "timeline");
  const selectedSegments = normalizedTimeline.tracks.video
    .map((clip) => normalizedAssetIndex.segments.find((segment) => segment.id === clip.source.segmentId))
    .filter(Boolean);
  const averageSelectedQuality = round(
    selectedSegments.reduce((sum, segment) => sum + segment.quality.score, 0) /
      Math.max(1, selectedSegments.length)
  );
  const selectedClipIds = new Set(normalizedTimeline.tracks.video.map((clip) => clip.source.clipId));
  const warnings = [];

  for (const requiredClipId of normalizedBrief.mustIncludeClipIds ?? []) {
    if (!selectedClipIds.has(requiredClipId)) warnings.push(`Required clip not selected: ${requiredClipId}`);
  }

  if (normalizedTimeline.durationSec > normalizedBrief.targetDurationSec * 1.15) {
    warnings.push(
      `Timeline is longer than target: ${normalizedTimeline.durationSec}s vs ${normalizedBrief.targetDurationSec}s`
    );
  }

  if (normalizedTimeline.tracks.captions.length === 0) {
    warnings.push("No captions were generated from transcript-bearing clips.");
  }

  return createQualityReportContract({
    averageSelectedQuality,
    selectedClipCount: selectedClipIds.size,
    timelineDurationSec: normalizedTimeline.durationSec,
    targetDurationSec: normalizedBrief.targetDurationSec,
    warnings
  });
}
