import {
  assertObject,
  booleanOrDefault,
  finiteNumber,
  nonEmptyString,
  nonNegativeNumber,
  positiveNumber,
  requiredString,
  stringOrDefault,
  uniqueStringArray,
  unitNumber
} from "./validation.mjs";

export function createSourceClipContract(clip, path = "clip", index = 0) {
  assertObject(clip, path);

  return {
    ...clip,
    id: nonEmptyString(clip.id ?? `clip-${String(index + 1).padStart(3, "0")}`, `${path}.id`),
    fileName: nonEmptyString(clip.fileName ?? `asset-${index + 1}.mp4`, `${path}.fileName`),
    durationSec: positiveNumber(clip.durationSec, `${path}.durationSec`),
    width: positiveNumber(clip.width, `${path}.width`),
    height: positiveNumber(clip.height, `${path}.height`),
    hasAudio: booleanOrDefault(clip.hasAudio, false, `${path}.hasAudio`),
    transcript: stringOrDefault(clip.transcript, "", `${path}.transcript`),
    tags: uniqueStringArray(clip.tags ?? [], `${path}.tags`),
    shotType: stringOrDefault(clip.shotType, "detail", `${path}.shotType`),
    brightness: unitNumber(clip.brightness ?? 0.5, `${path}.brightness`),
    stability: unitNumber(clip.stability ?? 0.5, `${path}.stability`),
    faces: nonNegativeNumber(clip.faces ?? 0, `${path}.faces`),
    motion: unitNumber(clip.motion ?? 0.4, `${path}.motion`),
    order: Number.isFinite(clip.order) ? clip.order : index
  };
}

export function createMediaProbeContract(probe, path = "mediaProbe") {
  assertObject(probe, path);

  return {
    ...probe,
    clipId: requiredString(probe.clipId, `${path}.clipId`),
    durationSec: positiveNumber(probe.durationSec, `${path}.durationSec`),
    width: positiveNumber(probe.width, `${path}.width`),
    height: positiveNumber(probe.height, `${path}.height`),
    fps: positiveNumber(probe.fps, `${path}.fps`),
    videoCodec: stringOrDefault(probe.videoCodec, "unknown", `${path}.videoCodec`),
    audioCodec: stringOrDefault(probe.audioCodec, "unknown", `${path}.audioCodec`),
    hasVideo: booleanOrDefault(probe.hasVideo, true, `${path}.hasVideo`),
    hasAudio: booleanOrDefault(probe.hasAudio, false, `${path}.hasAudio`),
    rotation: finiteNumber(probe.rotation ?? 0, `${path}.rotation`),
    byteSize: nonNegativeNumber(probe.byteSize ?? 0, `${path}.byteSize`)
  };
}
