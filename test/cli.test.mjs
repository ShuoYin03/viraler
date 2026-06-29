import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { test } from "node:test";

test("headless rough-cut CLI outputs core planning artifacts from an input JSON file", () => {
  assert.ok(existsSync("examples/lisbon-project.json"));

  const result = spawnSync(
    process.execPath,
    ["src/cli/run-rough-cut.mjs", "--input", "examples/lisbon-project.json"],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0, result.stderr);

  const output = JSON.parse(result.stdout);
  assert.equal(output.brief.id, "demo-lisbon-vlog");
  assert.ok(output.assetIndex.segments.length >= 6);
  assert.equal(output.storyPlan.chapters.length, 5);
  assert.ok(output.timeline.tracks.video.length >= 5);
  assert.ok(output.qualityReport.averageSelectedQuality >= 0.6);
  assert.ok(output.qualityReport.warnings.every((warning) => typeof warning === "string"));
});

test("headless rough-cut CLI accepts a project file as a positional argument", () => {
  const result = spawnSync(process.execPath, ["src/cli/run-rough-cut.mjs", "examples/lisbon-project.json"], {
    encoding: "utf8"
  });

  assert.equal(result.status, 0, result.stderr);

  const output = JSON.parse(result.stdout);
  assert.equal(output.timeline.projectId, "demo-lisbon-vlog");
});

test("headless rough-cut CLI can write timeline JSON to a requested output file", () => {
  const outPath = "tmp-cli-output.json";
  rmSync(outPath, { force: true });

  const result = spawnSync(
    process.execPath,
    ["src/cli/run-rough-cut.mjs", "--input", "examples/lisbon-project.json", "--out", outPath],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(outPath));

  const written = JSON.parse(readFileSync(outPath, "utf8"));
  assert.equal(written.timeline.projectId, "demo-lisbon-vlog");
  assert.match(result.stdout, /Wrote rough-cut artifacts/);

  rmSync(outPath, { force: true });
});
