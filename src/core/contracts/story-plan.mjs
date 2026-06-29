import {
  assertObject,
  fail,
  positiveNumber,
  requiredString,
  stringArray,
  stringOrDefault
} from "./validation.mjs";

export function createStoryPlanContract(plan, path = "storyPlan") {
  assertObject(plan, path);
  if (!Array.isArray(plan.chapters)) fail(`${path}.chapters`, "must be an array");

  return {
    ...plan,
    id: requiredString(plan.id, `${path}.id`),
    projectId: requiredString(plan.projectId, `${path}.projectId`),
    template: stringOrDefault(plan.template, "story-rough-cut", `${path}.template`),
    targetDurationSec: positiveNumber(plan.targetDurationSec, `${path}.targetDurationSec`),
    chapters: plan.chapters.map((chapter, index) => createChapterContract(chapter, `${path}.chapters[${index}]`)),
    rationale: stringOrDefault(plan.rationale, "", `${path}.rationale`)
  };
}

function createChapterContract(chapter, path) {
  assertObject(chapter, path);
  return {
    ...chapter,
    id: requiredString(chapter.id, `${path}.id`),
    role: requiredString(chapter.role, `${path}.role`),
    title: stringOrDefault(chapter.title, "", `${path}.title`),
    purpose: stringOrDefault(chapter.purpose, "", `${path}.purpose`),
    segmentIds: stringArray(chapter.segmentIds ?? [], `${path}.segmentIds`),
    pacing: createPacingContract(chapter.pacing ?? {}, `${path}.pacing`),
    rationale: stringOrDefault(chapter.rationale, "", `${path}.rationale`)
  };
}

function createPacingContract(pacing, path) {
  assertObject(pacing, path);
  return {
    ...pacing,
    maxSec: positiveNumber(pacing.maxSec, `${path}.maxSec`),
    energy: stringOrDefault(pacing.energy, "medium", `${path}.energy`)
  };
}
