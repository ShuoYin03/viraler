import { readFile, writeFile } from "node:fs/promises";

import { validateProjectInput } from "../core/contracts.mjs";
import { createAssetIndex } from "../core/asset-indexer.mjs";
import { applyFeedback } from "../core/feedback.mjs";
import { createQualityReport } from "../core/quality-report.mjs";
import { createStoryPlan } from "../core/story-planner.mjs";
import { compileTimeline } from "../core/timeline-compiler.mjs";

const args = parseArgs(process.argv.slice(2));

try {
  const rawInput = args.input
    ? JSON.parse(await readFile(args.input, "utf8"))
    : JSON.parse(await readFile("examples/lisbon-project.json", "utf8"));
  const input = validateProjectInput(rawInput);

  const assetIndex = createAssetIndex(input.clips);
  const storyPlan = createStoryPlan(input.brief, assetIndex);
  const baseTimeline = compileTimeline(input.brief, storyPlan, assetIndex);
  const timeline = input.feedbackCommands?.length
    ? applyFeedback(baseTimeline, assetIndex, input.feedbackCommands)
    : baseTimeline;
  const result = {
    brief: input.brief,
    assetIndex,
    storyPlan,
    timeline,
    qualityReport: createQualityReport(input.brief, assetIndex, timeline)
  };

  const json = JSON.stringify(result, null, 2);

  if (args.out) {
    await writeFile(args.out, `${json}\n`, "utf8");
    console.log(`Wrote rough-cut artifacts to ${args.out}`);
  } else {
    console.log(json);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

function parseArgs(argv) {
  const parsed = {};

  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (item === "--input") parsed.input = argv[(index += 1)];
    else if (item === "--out") parsed.out = argv[(index += 1)];
    else if (item === "--help") parsed.help = true;
    else if (!item.startsWith("--") && !parsed.input) parsed.input = item;
    else throw new Error(`Unknown argument: ${item}`);
  }

  if (parsed.help) {
    console.log("Usage: npm run rough-cut -- examples/lisbon-project.json --out rough-cut.json");
    process.exit(0);
  }

  return parsed;
}
