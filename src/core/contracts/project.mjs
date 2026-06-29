import { createSourceClipContract } from "./media.mjs";
import {
  assertObject,
  fail,
  positiveNumber,
  requiredString,
  stringArray,
  stringOrDefault
} from "./validation.mjs";

const SUPPORTED_PLATFORMS = new Set(["reels", "tiktok", "shorts", "youtube", "square"]);

export function validateProjectInput(input, path = "project") {
  assertObject(input, path);

  const brief = createProjectBriefContract(input.brief, `${path}.brief`);
  if (!Array.isArray(input.clips) || input.clips.length === 0) {
    fail(`${path}.clips`, "must be a non-empty array");
  }

  return {
    ...input,
    brief,
    clips: input.clips.map((clip, index) => createSourceClipContract(clip, `${path}.clips[${index}]`, index)),
    feedbackCommands: Array.isArray(input.feedbackCommands) ? input.feedbackCommands : []
  };
}

export function createProjectBriefContract(brief, path = "brief") {
  assertObject(brief, path);

  const normalized = {
    ...brief,
    id: requiredString(brief.id, `${path}.id`),
    title: requiredString(brief.title, `${path}.title`),
    platform: stringOrDefault(brief.platform, "reels", `${path}.platform`),
    targetDurationSec: positiveNumber(brief.targetDurationSec, `${path}.targetDurationSec`),
    videoType: stringOrDefault(brief.videoType, "generic_vlog", `${path}.videoType`),
    language: stringOrDefault(brief.language, "en", `${path}.language`),
    style: stringOrDefault(brief.style, "documentary", `${path}.style`),
    theme: stringOrDefault(brief.theme, "", `${path}.theme`),
    mustIncludeClipIds: stringArray(brief.mustIncludeClipIds ?? [], `${path}.mustIncludeClipIds`),
    excludeClipIds: stringArray(brief.excludeClipIds ?? [], `${path}.excludeClipIds`)
  };

  if (!SUPPORTED_PLATFORMS.has(normalized.platform)) {
    fail(`${path}.platform`, `must be one of: ${Array.from(SUPPORTED_PLATFORMS).join(", ")}`);
  }

  return normalized;
}
