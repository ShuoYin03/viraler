import {
  createAssetIndexContract,
  createProjectBriefContract,
  createStoryPlanContract,
  createTimelineEDLContract
} from "./contracts.mjs";
import { clamp, round } from "./number-utils.mjs";
import {
  cropFocusForSegment,
  renderSettingsForPlatform,
  transitionForRole
} from "./timeline-helpers.mjs";

export function compileTimeline(brief, storyPlan, assetIndex) {
  const normalizedBrief = createProjectBriefContract(brief, "brief");
  const normalizedStoryPlan = createStoryPlanContract(storyPlan, "storyPlan");
  const normalizedAssetIndex = createAssetIndexContract(assetIndex, "assetIndex");
  const renderSettings = renderSettingsForPlatform(normalizedBrief.platform);
  const segmentById = new Map(normalizedAssetIndex.segments.map((segment) => [segment.id, segment]));
  const targetPerChapter = normalizedBrief.targetDurationSec / Math.max(1, normalizedStoryPlan.chapters.length);
  const video = [];
  const captions = [];
  let cursor = 0;

  for (const chapter of normalizedStoryPlan.chapters) {
    for (const segmentId of chapter.segmentIds) {
      const segment = segmentById.get(segmentId);
      if (!segment) continue;

      const duration = clamp(
        Math.min(segment.durationSec, targetPerChapter * pacingMultiplier(chapter.role)),
        4,
        Math.max(4, segment.durationSec)
      );
      const timelineClip = {
        id: `tl-${String(video.length + 1).padStart(2, "0")}-${segment.id}`,
        chapterId: chapter.id,
        role: chapter.role,
        startSec: round(cursor),
        endSec: round(cursor + duration),
        source: {
          clipId: segment.clipId,
          segmentId: segment.id,
          inSec: round(segment.startSec),
          outSec: round(segment.startSec + duration)
        },
        crop: {
          mode: "smart-reframe",
          aspectRatio: renderSettings.aspectRatio,
          focus: cropFocusForSegment(segment),
          safeZone: "platform-ui-aware"
        },
        speed: 1,
        transition: transitionForRole(chapter.role),
        reason: `${chapter.role}: ${chapter.rationale}`
      };

      video.push(timelineClip);

      if (segment.transcript.text) {
        captions.push({
          id: `cap-${timelineClip.id}`,
          startSec: timelineClip.startSec,
          endSec: timelineClip.endSec,
          text: segment.transcript.text,
          language: normalizedBrief.language,
          style: "social-bold",
          sourceClipId: segment.clipId
        });
      }

      cursor += duration;
    }
  }

  return createTimelineEDLContract({
    version: "0.1.0",
    projectId: normalizedBrief.id,
    title: normalizedBrief.title,
    durationSec: round(cursor),
    renderSettings,
    tracks: {
      video,
      captions,
      audio: [
        {
          id: "music-bed-01",
          type: "music-bed",
          startSec: 0,
          endSec: round(cursor),
          mood: normalizedBrief.style,
          duckAgainstSpeech: true
        }
      ]
    },
    feedbackHistory: [],
    exportTargets: ["json-edl", "preview-proxy", "final-render"]
  });
}

function pacingMultiplier(role) {
  return {
    hook: 0.55,
    establish: 0.8,
    progress: 0.9,
    highlight: 1.15,
    resolution: 0.7
  }[role] ?? 0.8;
}
