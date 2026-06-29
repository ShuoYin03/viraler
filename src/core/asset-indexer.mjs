import {
  createAssetIndexContract,
  createSourceClipContract
} from "./contracts.mjs";
import { clamp, round } from "./number-utils.mjs";

export function createAssetIndex(clips) {
  const normalizedClips = clips.map((clip, index) => normalizeClip(clip, index));
  const segments = normalizedClips.flatMap((clip) => createSegmentsForClip(clip));

  return createAssetIndexContract({
    version: "0.1.0",
    clips: normalizedClips,
    segments,
    dictionary: buildDictionary(normalizedClips),
    createdAt: new Date(0).toISOString()
  });
}

function normalizeClip(clip, index) {
  const normalized = createSourceClipContract(clip, `clips[${index}]`, index);
  return {
    ...normalized,
    durationSec: round(normalized.durationSec),
    order: index
  };
}

function createSegmentsForClip(clip) {
  const startSec = 0;
  const durationSec = clip.durationSec;

  return [
    {
      id: `${clip.id}-shot-001`,
      clipId: clip.id,
      startSec,
      endSec: durationSec,
      durationSec,
      transcript: {
        text: clip.transcript,
        confidence: clip.transcript ? 0.86 : 0
      },
      visual: {
        tags: clip.tags,
        shotType: clip.shotType,
        faces: clip.faces,
        motion: clip.motion,
        orientation: clip.height >= clip.width ? "vertical" : "horizontal"
      },
      audio: {
        hasSpeech: Boolean(clip.transcript),
        hasAudio: clip.hasAudio
      },
      quality: {
        score: scoreQuality(clip),
        brightness: clip.brightness,
        stability: clip.stability
      },
      embedding: stableEmbedding(`${clip.id} ${clip.transcript} ${clip.tags.join(" ")}`),
      order: clip.order
    }
  ];
}

function scoreQuality(clip) {
  const resolutionScore = clip.width * clip.height >= 1080 * 1920 ? 0.9 : 0.7;
  const contentSignal = clip.transcript || clip.faces > 0 || clip.tags.length > 0 ? 0.78 : 0.45;
  const motionPenalty = clip.motion > 0.82 && clip.stability < 0.45 ? -0.18 : 0;
  return round(
    clamp(
      clip.brightness * 0.26 +
        clip.stability * 0.32 +
        resolutionScore * 0.16 +
        contentSignal * 0.18 +
        (clip.hasAudio ? 0.08 : 0.04) +
        motionPenalty,
      0,
      1
    )
  );
}

function buildDictionary(clips) {
  const tags = Array.from(new Set(clips.flatMap((clip) => clip.tags))).sort();
  const peopleLabels = tags.filter((tag) => ["host", "people", "speaker", "guest"].includes(tag));
  const places = tags.filter((tag) => ["city", "street", "market", "event", "beach", "mountain"].includes(tag));

  return {
    tags,
    peopleLabels,
    placeLabels: places,
    shotTypes: Array.from(new Set(clips.map((clip) => clip.shotType))).sort()
  };
}

function stableEmbedding(text) {
  const values = [0, 0, 0, 0, 0, 0];
  for (let index = 0; index < text.length; index += 1) {
    values[index % values.length] += text.charCodeAt(index);
  }
  const max = Math.max(...values, 1);
  return values.map((value) => round(value / max));
}
