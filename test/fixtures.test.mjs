import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { validateProjectInput } from "../src/core/contracts/project.mjs";

test("minimal project fixture validates against project contracts without real media", () => {
  const rawProject = JSON.parse(readFileSync("fixtures/projects/minimal-project.json", "utf8"));
  const input = validateProjectInput(rawProject, "fixtures.projects.minimalProject");

  assert.equal(input.brief.id, "fixture-minimal-project");
  assert.equal(input.clips.length, 1);
  assert.equal(input.clips[0].fileName, "synthetic/placeholder.mp4");
});

test("ignored local media fixture folder is documented", () => {
  const repositoryReadme = readFileSync("README.md", "utf8");
  const fixturesReadme = readFileSync("fixtures/README.md", "utf8");
  const gitignore = readFileSync(".gitignore", "utf8");

  for (const docs of [repositoryReadme, fixturesReadme]) {
    assert.match(docs, /fixtures\/projects\/minimal-project\.json/);
    assert.match(docs, /fixtures\/local-media\//);
  }

  assert.match(gitignore, /^fixtures\/local-media\/$/m);
});
