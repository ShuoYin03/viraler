import {
  createAssetIndexContract,
  createTimelineEDLContract
} from "./contracts.mjs";
import { round } from "./number-utils.mjs";
import { cropFocusForSegment } from "./timeline-helpers.mjs";

export function applyFeedback(timeline, assetIndex, commands) {
  let revised = createTimelineEDLContract(cloneTimeline(timeline), "timeline");
  const normalizedAssetIndex = createAssetIndexContract(assetIndex, "assetIndex");

  for (const command of commands) {
    if (command.type === "lock") {
      revised.tracks.video = revised.tracks.video.map((clip) =>
        clip.id === command.targetId ? { ...clip, locked: true } : clip
      );
    }

    if (command.type === "remove") {
      revised.tracks.video = revised.tracks.video.filter((clip) => clip.id !== command.targetId);
      revised.tracks.captions = revised.tracks.captions.filter(
        (caption) => caption.id !== `cap-${command.targetId}`
      );
    }

    if (command.type === "shorten") {
      revised = shortenTimeline(revised, command.amountSec ?? 10);
    }

    if (command.type === "extend") {
      revised = extendTimeline(revised, normalizedAssetIndex, command.amountSec ?? 10);
    }

    revised.feedbackHistory.push(command);
  }

  return createTimelineEDLContract(normalizeTimelineTiming(revised), "timeline");
}

function shortenTimeline(timeline, amountSec) {
  const revised = cloneTimeline(timeline);
  let remaining = amountSec;
  const clips = [...revised.tracks.video].reverse();

  for (const clip of clips) {
    if (remaining <= 0) break;
    if (clip.locked) continue;

    const currentDuration = clip.source.outSec - clip.source.inSec;
    const removable = Math.max(0, currentDuration - 4);
    const reduction = Math.min(removable, remaining);
    clip.source.outSec = round(clip.source.outSec - reduction);
    remaining -= reduction;
  }

  return normalizeTimelineTiming(revised);
}

function extendTimeline(timeline, assetIndex, amountSec) {
  const revised = cloneTimeline(timeline);
  const used = new Set(revised.tracks.video.map((clip) => clip.source.segmentId));
  const candidate = assetIndex.segments
    .filter((segment) => !used.has(segment.id))
    .sort((a, b) => b.quality.score - a.quality.score)[0];

  if (!candidate) return revised;

  const duration = Math.min(amountSec, candidate.durationSec);
  revised.tracks.video.push({
    id: `tl-${String(revised.tracks.video.length + 1).padStart(2, "0")}-${candidate.id}`,
    chapterId: "chapter-feedback-extend",
    role: "feedback-extension",
    startSec: revised.durationSec,
    endSec: revised.durationSec + duration,
    source: {
      clipId: candidate.clipId,
      segmentId: candidate.id,
      inSec: candidate.startSec,
      outSec: candidate.startSec + duration
    },
    crop: {
      mode: "smart-reframe",
      aspectRatio: revised.renderSettings.aspectRatio,
      focus: cropFocusForSegment(candidate),
      safeZone: "platform-ui-aware"
    },
    speed: 1,
    transition: "match-cut",
    reason: "feedback-extension: added the next strongest unused segment"
  });

  return normalizeTimelineTiming(revised);
}

function normalizeTimelineTiming(timeline) {
  let cursor = 0;
  const captionsBySource = new Map(timeline.tracks.captions.map((caption) => [caption.sourceClipId, caption]));

  timeline.tracks.video = timeline.tracks.video.map((clip) => {
    const duration = round(Math.max(0, clip.source.outSec - clip.source.inSec));
    const next = {
      ...clip,
      startSec: round(cursor),
      endSec: round(cursor + duration)
    };
    const caption = captionsBySource.get(clip.source.clipId);
    if (caption) {
      caption.startSec = next.startSec;
      caption.endSec = next.endSec;
    }
    cursor += duration;
    return next;
  });

  timeline.durationSec = round(cursor);
  timeline.tracks.audio = timeline.tracks.audio.map((track) => ({
    ...track,
    startSec: 0,
    endSec: timeline.durationSec
  }));

  return timeline;
}

function cloneTimeline(timeline) {
  return structuredClone(timeline);
}
