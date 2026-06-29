import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { createDemoProject } from "../src/core/demo-project.mjs";

test("demo project exposes brief, index, plan, and editable timeline artifacts", () => {
  const demo = createDemoProject();

  assert.equal(demo.brief.videoType, "travel_vlog");
  assert.ok(demo.assetIndex.segments.length >= 6);
  assert.equal(demo.storyPlan.chapters.length, 5);
  assert.ok(demo.timeline.tracks.video.length >= 5);
  assert.ok(demo.metrics.editabilityScore >= 0.7);
});

test("static SaaS workbench assets are present and wired together", () => {
  assert.ok(existsSync("public/index.html"));
  assert.ok(existsSync("public/app.mjs"));
  assert.ok(existsSync("public/styles.css"));
  assert.ok(existsSync("scripts/serve.mjs"));

  const html = readFileSync("public/index.html", "utf8");
  const app = readFileSync("public/app.mjs", "utf8");

  assert.match(html, /Vlog Rough Cut/);
  assert.match(html, /href="\/public\/styles\.css"/);
  assert.match(html, /src="\/public\/app\.mjs"/);
  assert.match(app, /createDemoProject/);
  assert.match(app, /applyFeedback/);
});

test("readme documents the rough-cut architecture and local commands", () => {
  assert.ok(existsSync("README.md"));

  const readme = readFileSync("README.md", "utf8");

  assert.match(readme, /AI rough-cut/);
  assert.match(readme, /AssetIndex/);
  assert.match(readme, /TimelineEDL/);
  assert.match(readme, /npm test/);
  assert.match(readme, /npm run serve/);
});
