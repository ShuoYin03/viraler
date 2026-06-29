import {
  arrayOrEmpty,
  assertObject,
  nonNegativeNumber,
  positiveNumber,
  requiredString,
  stringArray,
  stringOrDefault,
  fail
} from "./validation.mjs";

export function createTimelineEDLContract(timeline, path = "timeline") {
  assertObject(timeline, path);
  assertObject(timeline.tracks, `${path}.tracks`);

  const tracks = {
    ...timeline.tracks,
    video: arrayOrEmpty(timeline.tracks.video, `${path}.tracks.video`).map((clip, index) =>
      createTimelineClipContract(clip, `${path}.tracks.video[${index}]`)
    ),
    captions: arrayOrEmpty(timeline.tracks.captions, `${path}.tracks.captions`).map((caption, index) =>
      createCaptionContract(caption, `${path}.tracks.captions[${index}]`)
    ),
    audio: arrayOrEmpty(timeline.tracks.audio, `${path}.tracks.audio`).map((audio, index) =>
      createAudioTrackContract(audio, `${path}.tracks.audio[${index}]`)
    )
  };

  return {
    ...timeline,
    version: requiredString(timeline.version ?? "0.1.0", `${path}.version`),
    projectId: requiredString(timeline.projectId, `${path}.projectId`),
    title: stringOrDefault(timeline.title, "", `${path}.title`),
    durationSec: nonNegativeNumber(timeline.durationSec, `${path}.durationSec`),
    renderSettings: createRenderSettingsContract(timeline.renderSettings ?? {}, `${path}.renderSettings`),
    tracks,
    feedbackHistory: Array.isArray(timeline.feedbackHistory) ? timeline.feedbackHistory : [],
    exportTargets: stringArray(timeline.exportTargets ?? [], `${path}.exportTargets`)
  };
}

export function assertValidTimelineEDL(timeline, path = "timeline") {
  createTimelineEDLContract(timeline, path);
}

function createRenderSettingsContract(settings, path) {
  assertObject(settings, path);
  return {
    ...settings,
    aspectRatio: requiredString(settings.aspectRatio, `${path}.aspectRatio`),
    width: positiveNumber(settings.width, `${path}.width`),
    height: positiveNumber(settings.height, `${path}.height`),
    fps: positiveNumber(settings.fps, `${path}.fps`)
  };
}

function createTimelineClipContract(clip, path) {
  assertObject(clip, path);
  const startSec = nonNegativeNumber(clip.startSec, `${path}.startSec`);
  const endSec = positiveNumber(clip.endSec, `${path}.endSec`);
  if (endSec <= startSec) fail(`${path}.endSec`, "must be greater than startSec");

  return {
    ...clip,
    id: requiredString(clip.id, `${path}.id`),
    chapterId: requiredString(clip.chapterId, `${path}.chapterId`),
    role: stringOrDefault(clip.role, "rough-cut", `${path}.role`),
    startSec,
    endSec,
    source: createTimelineSourceContract(clip.source ?? {}, `${path}.source`),
    crop: createCropContract(clip.crop ?? {}, `${path}.crop`),
    speed: positiveNumber(clip.speed ?? 1, `${path}.speed`),
    transition: stringOrDefault(clip.transition, "hard-cut", `${path}.transition`),
    reason: stringOrDefault(clip.reason, "", `${path}.reason`)
  };
}

function createTimelineSourceContract(source, path) {
  assertObject(source, path);
  const inSec = nonNegativeNumber(source.inSec, `${path}.inSec`);
  const outSec = positiveNumber(source.outSec, `${path}.outSec`);
  if (outSec <= inSec) fail(`${path}.outSec`, "must be greater than inSec");

  return {
    ...source,
    clipId: requiredString(source.clipId, `${path}.clipId`),
    segmentId: requiredString(source.segmentId, `${path}.segmentId`),
    inSec,
    outSec
  };
}

function createCropContract(crop, path) {
  assertObject(crop, path);
  return {
    ...crop,
    mode: stringOrDefault(crop.mode, "keep-original", `${path}.mode`),
    aspectRatio: stringOrDefault(crop.aspectRatio, "original", `${path}.aspectRatio`),
    focus: stringOrDefault(crop.focus, "composition-center", `${path}.focus`),
    safeZone: stringOrDefault(crop.safeZone, "none", `${path}.safeZone`)
  };
}

function createCaptionContract(caption, path) {
  assertObject(caption, path);
  const startSec = nonNegativeNumber(caption.startSec, `${path}.startSec`);
  const endSec = positiveNumber(caption.endSec, `${path}.endSec`);
  if (endSec <= startSec) fail(`${path}.endSec`, "must be greater than startSec");

  return {
    ...caption,
    id: requiredString(caption.id, `${path}.id`),
    startSec,
    endSec,
    text: requiredString(caption.text, `${path}.text`),
    language: stringOrDefault(caption.language, "en", `${path}.language`),
    style: stringOrDefault(caption.style, "default", `${path}.style`),
    sourceClipId: requiredString(caption.sourceClipId, `${path}.sourceClipId`)
  };
}

function createAudioTrackContract(track, path) {
  assertObject(track, path);
  return {
    ...track,
    id: requiredString(track.id, `${path}.id`),
    type: stringOrDefault(track.type, "audio", `${path}.type`),
    startSec: nonNegativeNumber(track.startSec, `${path}.startSec`),
    endSec: nonNegativeNumber(track.endSec, `${path}.endSec`)
  };
}
