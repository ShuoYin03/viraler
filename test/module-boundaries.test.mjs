import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { createAssetIndexContract } from "../src/core/contracts/asset-index.mjs";
import {
  createMediaProbeContract,
  createSourceClipContract
} from "../src/core/contracts/media.mjs";
import {
  createProjectBriefContract,
  validateProjectInput
} from "../src/core/contracts/project.mjs";
import { createQualityReportContract } from "../src/core/contracts/quality.mjs";
import {
  createShotSegmentContract,
  createTranscriptSegmentContract,
  createVisualLabelSetContract
} from "../src/core/contracts/signals.mjs";
import {
  assertValidTimelineEDL,
  createTimelineEDLContract
} from "../src/core/contracts/timeline.mjs";
import { createStoryPlanContract } from "../src/core/contracts/story-plan.mjs";
import { createAssetIndex } from "../src/core/asset-indexer.mjs";
import { createQualityReport } from "../src/core/quality-report.mjs";
import { createStoryPlan } from "../src/core/story-planner.mjs";
import { compileTimeline } from "../src/core/timeline-compiler.mjs";

test("ticket 01 exposes focused contract modules with explicit public factories", () => {
  assert.equal(typeof validateProjectInput, "function");
  assert.equal(typeof createProjectBriefContract, "function");
  assert.equal(typeof createSourceClipContract, "function");
  assert.equal(typeof createMediaProbeContract, "function");
  assert.equal(typeof createTranscriptSegmentContract, "function");
  assert.equal(typeof createVisualLabelSetContract, "function");
  assert.equal(typeof createShotSegmentContract, "function");
  assert.equal(typeof createAssetIndexContract, "function");
  assert.equal(typeof createStoryPlanContract, "function");
  assert.equal(typeof createTimelineEDLContract, "function");
  assert.equal(typeof createQualityReportContract, "function");
});

test("focused core modules produce a contract-valid TimelineEDL for the example project", () => {
  const rawProject = JSON.parse(readFileSync("examples/lisbon-project.json", "utf8"));
  const input = validateProjectInput(rawProject);
  const assetIndex = createAssetIndex(input.clips);
  const storyPlan = createStoryPlan(input.brief, assetIndex);
  const timeline = compileTimeline(input.brief, storyPlan, assetIndex);
  const qualityReport = createQualityReport(input.brief, assetIndex, timeline);

  assertValidTimelineEDL(timeline, "timeline");
  assert.equal(timeline.projectId, rawProject.brief.id);
  assert.equal(qualityReport.targetDurationSec, rawProject.brief.targetDurationSec);
  assert.ok(qualityReport.averageSelectedQuality >= 0);
});
