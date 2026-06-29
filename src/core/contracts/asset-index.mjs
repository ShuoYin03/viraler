import { createSourceClipContract } from "./media.mjs";
import { createShotSegmentContract } from "./signals.mjs";
import {
  assertObject,
  fail,
  nonEmptyString,
  uniqueStringArray
} from "./validation.mjs";

export function createAssetIndexContract(assetIndex, path = "assetIndex") {
  assertObject(assetIndex, path);
  if (!Array.isArray(assetIndex.clips)) fail(`${path}.clips`, "must be an array");
  if (!Array.isArray(assetIndex.segments)) fail(`${path}.segments`, "must be an array");

  return {
    ...assetIndex,
    version: nonEmptyString(assetIndex.version ?? "0.1.0", `${path}.version`),
    clips: assetIndex.clips.map((clip, index) => createSourceClipContract(clip, `${path}.clips[${index}]`, index)),
    segments: assetIndex.segments.map((segment, index) =>
      createShotSegmentContract(segment, `${path}.segments[${index}]`)
    ),
    dictionary: createDictionaryContract(assetIndex.dictionary ?? {}, `${path}.dictionary`),
    createdAt: nonEmptyString(assetIndex.createdAt ?? new Date(0).toISOString(), `${path}.createdAt`)
  };
}

function createDictionaryContract(dictionary, path) {
  assertObject(dictionary, path);
  return {
    ...dictionary,
    tags: uniqueStringArray(dictionary.tags ?? [], `${path}.tags`),
    peopleLabels: uniqueStringArray(dictionary.peopleLabels ?? [], `${path}.peopleLabels`),
    placeLabels: uniqueStringArray(dictionary.placeLabels ?? [], `${path}.placeLabels`),
    shotTypes: uniqueStringArray(dictionary.shotTypes ?? [], `${path}.shotTypes`)
  };
}
