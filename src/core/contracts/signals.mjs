import {
  assertObject,
  booleanOrDefault,
  nonEmptyString,
  nonNegativeNumber,
  numberArray,
  positiveNumber,
  requiredString,
  stringOrDefault,
  uniqueStringArray,
  unitNumber,
  fail,
  finiteNumber
} from "./validation.mjs";

export function createTranscriptSegmentContract(segment, path = "transcriptSegment") {
  assertObject(segment, path);
  const startSec = nonNegativeNumber(segment.startSec, `${path}.startSec`);
  const endSec = positiveNumber(segment.endSec, `${path}.endSec`);
  if (endSec <= startSec) fail(`${path}.endSec`, "must be greater than startSec");

  return {
    ...segment,
    clipId: requiredString(segment.clipId, `${path}.clipId`),
    startSec,
    endSec,
    text: stringOrDefault(segment.text, "", `${path}.text`),
    confidence: unitNumber(segment.confidence ?? 0, `${path}.confidence`),
    words: Array.isArray(segment.words) ? segment.words : []
  };
}

export function createVisualLabelSetContract(labels, path = "visualLabelSet") {
  assertObject(labels, path);

  return {
    ...labels,
    clipId: requiredString(labels.clipId, `${path}.clipId`),
    segmentId: labels.segmentId ? nonEmptyString(labels.segmentId, `${path}.segmentId`) : undefined,
    tags: uniqueStringArray(labels.tags ?? [], `${path}.tags`),
    objects: uniqueStringArray(labels.objects ?? [], `${path}.objects`),
    places: uniqueStringArray(labels.places ?? [], `${path}.places`),
    action: stringOrDefault(labels.action, "", `${path}.action`),
    peopleCount: nonNegativeNumber(labels.peopleCount ?? 0, `${path}.peopleCount`),
    confidence: unitNumber(labels.confidence ?? 0, `${path}.confidence`),
    sourceFrames: Array.isArray(labels.sourceFrames)
      ? labels.sourceFrames.map((frame, index) => createSourceFrameContract(frame, `${path}.sourceFrames[${index}]`))
      : []
  };
}

export function createShotSegmentContract(segment, path = "shotSegment") {
  assertObject(segment, path);

  const startSec = nonNegativeNumber(segment.startSec, `${path}.startSec`);
  const endSec = positiveNumber(segment.endSec, `${path}.endSec`);
  if (endSec <= startSec) fail(`${path}.endSec`, "must be greater than startSec");
  const durationSec = positiveNumber(segment.durationSec ?? endSec - startSec, `${path}.durationSec`);

  return {
    ...segment,
    id: requiredString(segment.id, `${path}.id`),
    clipId: requiredString(segment.clipId, `${path}.clipId`),
    startSec,
    endSec,
    durationSec,
    transcript: createInlineTranscriptContract(segment.transcript ?? {}, `${path}.transcript`),
    visual: createInlineVisualContract(segment.visual ?? {}, `${path}.visual`),
    audio: createInlineAudioContract(segment.audio ?? {}, `${path}.audio`),
    quality: createInlineQualityContract(segment.quality ?? {}, `${path}.quality`),
    embedding: numberArray(segment.embedding ?? [], `${path}.embedding`),
    order: finiteNumber(segment.order ?? 0, `${path}.order`)
  };
}

function createSourceFrameContract(frame, path) {
  assertObject(frame, path);
  return {
    ...frame,
    timestampSec: nonNegativeNumber(frame.timestampSec, `${path}.timestampSec`),
    path: requiredString(frame.path, `${path}.path`)
  };
}

function createInlineTranscriptContract(transcript, path) {
  assertObject(transcript, path);
  return {
    ...transcript,
    text: stringOrDefault(transcript.text, "", `${path}.text`),
    confidence: unitNumber(transcript.confidence ?? 0, `${path}.confidence`)
  };
}

function createInlineVisualContract(visual, path) {
  assertObject(visual, path);
  return {
    ...visual,
    tags: uniqueStringArray(visual.tags ?? [], `${path}.tags`),
    shotType: stringOrDefault(visual.shotType, "detail", `${path}.shotType`),
    faces: nonNegativeNumber(visual.faces ?? 0, `${path}.faces`),
    motion: unitNumber(visual.motion ?? 0, `${path}.motion`),
    orientation: stringOrDefault(visual.orientation, "horizontal", `${path}.orientation`)
  };
}

function createInlineAudioContract(audio, path) {
  assertObject(audio, path);
  return {
    ...audio,
    hasSpeech: booleanOrDefault(audio.hasSpeech, false, `${path}.hasSpeech`),
    hasAudio: booleanOrDefault(audio.hasAudio, false, `${path}.hasAudio`)
  };
}

function createInlineQualityContract(quality, path) {
  assertObject(quality, path);
  return {
    ...quality,
    score: unitNumber(quality.score ?? 0, `${path}.score`),
    brightness: unitNumber(quality.brightness ?? 0, `${path}.brightness`),
    stability: unitNumber(quality.stability ?? 0, `${path}.stability`)
  };
}
