import { createDemoProject } from "../src/core/demo-project.mjs";
import { applyFeedback } from "../src/core/pipeline.mjs";

let demo = createDemoProject();
let feedbackCommands = [];

const elements = {
  brief: document.querySelector("#brief"),
  assets: document.querySelector("#asset-list"),
  metrics: document.querySelector("#metrics"),
  chapters: document.querySelector("#chapters"),
  timeline: document.querySelector("#timeline"),
  json: document.querySelector("#json-output"),
  caption: document.querySelector("#preview-caption")
};

render();

document.querySelectorAll("[data-command]").forEach((button) => {
  button.addEventListener("click", () => {
    const command = button.dataset.command;
    if (command === "reset") {
      feedbackCommands = [];
      demo = createDemoProject();
      render();
      return;
    }

    const next = commandToFeedback(command, demo.timeline);
    if (!next.length) return;
    feedbackCommands = feedbackCommands.concat(next);
    demo = {
      ...demo,
      timeline: applyFeedback(demo.timeline, demo.assetIndex, next)
    };
    demo.metrics = createUiMetrics(demo.timeline, demo.assetIndex);
    render();
  });
});

document.querySelector("#export-json").addEventListener("click", async () => {
  const text = JSON.stringify(demo.timeline, null, 2);
  await navigator.clipboard?.writeText(text).catch(() => {});
  elements.json.textContent = text;
});

function render() {
  renderBrief();
  renderAssets();
  renderMetrics();
  renderChapters();
  renderTimeline();
  elements.json.textContent = JSON.stringify(demo.timeline, null, 2);
}

function renderBrief() {
  elements.brief.innerHTML = `
    <dl>
      <div><dt>Platform</dt><dd>${demo.brief.platform}</dd></div>
      <div><dt>Target</dt><dd>${demo.brief.targetDurationSec}s</dd></div>
      <div><dt>Style</dt><dd>${demo.brief.style}</dd></div>
      <div><dt>Theme</dt><dd>${demo.brief.theme}</dd></div>
    </dl>
  `;
}

function renderAssets() {
  elements.assets.innerHTML = demo.assetIndex.clips
    .map((clip) => {
      const segment = demo.assetIndex.segments.find((item) => item.clipId === clip.id);
      const used = demo.timeline.tracks.video.some((item) => item.source.clipId === clip.id);
      return `
        <article class="asset ${used ? "is-used" : ""}">
          <div class="thumb" data-shot="${clip.shotType}"></div>
          <div>
            <h3>${clip.fileName}</h3>
            <p>${clip.tags.slice(0, 4).join(" / ")}</p>
            <meter min="0" max="1" value="${segment.quality.score}"></meter>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderMetrics() {
  elements.metrics.innerHTML = `
    ${metric("Duration", `${demo.timeline.durationSec}s`)}
    ${metric("Segments", demo.metrics.indexedSegments)}
    ${metric("Used", demo.metrics.usedClips)}
    ${metric("Editable", `${Math.round(demo.metrics.editabilityScore * 100)}%`)}
  `;
}

function renderChapters() {
  elements.chapters.innerHTML = demo.storyPlan.chapters
    .map((chapter) => `
      <article class="chapter">
        <span>${chapter.role}</span>
        <h3>${chapter.title}</h3>
        <p>${chapter.rationale}</p>
      </article>
    `)
    .join("");
}

function renderTimeline() {
  const total = Math.max(1, demo.timeline.durationSec);
  const firstCaption = demo.timeline.tracks.captions[0]?.text ?? "Visual-only rough cut";
  elements.caption.textContent = firstCaption;
  elements.timeline.innerHTML = demo.timeline.tracks.video
    .map((clip) => {
      const width = Math.max(8, ((clip.endSec - clip.startSec) / total) * 100);
      return `
        <article class="timeline-clip" style="--clip-width:${width}%">
          <div>
            <strong>${clip.role}</strong>
            <span>${clip.source.clipId}</span>
          </div>
          <p>${clip.reason}</p>
          <small>${clip.startSec}s - ${clip.endSec}s ${clip.locked ? "locked" : ""}</small>
        </article>
      `;
    })
    .join("");
}

function commandToFeedback(command, timeline) {
  if (command === "shorten") return [{ type: "shorten", amountSec: 12 }];
  if (command === "lock-highlight") {
    const highlight = timeline.tracks.video.find((clip) => clip.role === "highlight");
    return highlight ? [{ type: "lock", targetId: highlight.id }] : [];
  }
  if (command === "remove-broll") {
    const broll = timeline.tracks.video.find((clip) => clip.source.clipId === "clip-market");
    return broll ? [{ type: "remove", targetId: broll.id }] : [];
  }
  return [];
}

function createUiMetrics(timeline, assetIndex) {
  const usedClipIds = new Set(timeline.tracks.video.map((clip) => clip.source.clipId));
  return {
    sourceClips: assetIndex.clips.length,
    indexedSegments: assetIndex.segments.length,
    usedClips: usedClipIds.size,
    plannedDurationSec: timeline.durationSec,
    captionedClips: timeline.tracks.captions.length,
    editabilityScore: Math.min(0.94, 0.72 + timeline.tracks.video.length * 0.02),
    renderReadiness: "proxy-ready"
  };
}

function metric(label, value) {
  return `<div><span>${label}</span><strong>${value}</strong></div>`;
}
