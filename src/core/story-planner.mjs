import {
  createAssetIndexContract,
  createProjectBriefContract,
  createStoryPlanContract
} from "./contracts.mjs";

const STORY_ROLES = [
  {
    role: "hook",
    title: "Opening hook",
    purpose: "Start with a human or emotionally legible moment."
  },
  {
    role: "establish",
    title: "Place and context",
    purpose: "Show where the story happens and why it matters."
  },
  {
    role: "progress",
    title: "Forward motion",
    purpose: "Move through the day with useful texture and B-roll."
  },
  {
    role: "highlight",
    title: "Peak moment",
    purpose: "Hold the event, reaction, or strongest proof point."
  },
  {
    role: "resolution",
    title: "Closing beat",
    purpose: "Land the mood with a recap or visual ending."
  }
];

export function createStoryPlan(brief, assetIndex) {
  const normalizedBrief = createProjectBriefContract(brief, "brief");
  const normalizedAssetIndex = createAssetIndexContract(assetIndex, "assetIndex");
  const excluded = new Set(normalizedBrief.excludeClipIds ?? []);
  const required = new Set(normalizedBrief.mustIncludeClipIds ?? []);
  const available = normalizedAssetIndex.segments.filter((segment) => {
    if (excluded.has(segment.clipId)) return false;
    return required.has(segment.clipId) || segment.quality.score >= 0.42;
  });
  const assigned = new Set();

  const chapters = STORY_ROLES.map((template) => {
    const segment = selectSegmentForRole(template.role, available, assigned, required);
    if (segment) assigned.add(segment.id);

    return {
      id: `chapter-${template.role}`,
      role: template.role,
      title: template.title,
      purpose: template.purpose,
      segmentIds: segment ? [segment.id] : [],
      pacing: pacingForRole(template.role, normalizedBrief.targetDurationSec),
      rationale: segment
        ? explainSelection(template.role, segment)
        : `No confident ${template.role} candidate was available.`
    };
  });

  return createStoryPlanContract({
    id: `${normalizedBrief.id}-story-plan`,
    projectId: normalizedBrief.id,
    template: templateForVideoType(normalizedBrief.videoType),
    targetDurationSec: normalizedBrief.targetDurationSec,
    chapters,
    rationale:
      "Designed as a 70%-80% editable rough cut: the system selects and orders material, while the creator keeps final taste decisions."
  });
}

function selectSegmentForRole(role, segments, assigned, required) {
  const unassigned = segments.filter((segment) => !assigned.has(segment.id));
  const candidates = unassigned.length ? unassigned : segments;
  const requiredCandidates = candidates.filter((segment) => required.has(segment.clipId));

  if (role === "highlight" && requiredCandidates.length) {
    return bestBy(requiredCandidates, (segment) => roleScore(role, segment) + 2);
  }

  return bestBy(candidates, (segment) => roleScore(role, segment));
}

function roleScore(role, segment) {
  const tags = new Set(segment.visual.tags);
  const base = segment.quality.score;
  const roleSignals = {
    hook: Number(segment.transcript.text.length > 0) + Number(segment.visual.faces > 0) + Number(tags.has("arrival")),
    establish: Number(tags.has("city")) + Number(tags.has("arrival")) + Number(segment.visual.shotType === "establishing"),
    progress: Number(tags.has("walking")) + Number(tags.has("broll")) + Number(tags.has("market")),
    highlight: Number(tags.has("highlight")) + Number(tags.has("reaction")) + Number(tags.has("people")),
    resolution: Number(tags.has("closing")) + Number(tags.has("sunset")) + Number(tags.has("emotion"))
  };

  return base + (roleSignals[role] ?? 0) * 0.7 + (1 / (segment.order + 2)) * 0.05;
}

function bestBy(items, scorer) {
  return [...items].sort((a, b) => scorer(b) - scorer(a) || a.order - b.order)[0];
}

function pacingForRole(role, targetDurationSec) {
  const maxByRole = {
    hook: 8,
    establish: 12,
    progress: 18,
    highlight: 22,
    resolution: 10
  };

  return {
    maxSec: Math.min(maxByRole[role] ?? 12, Math.max(6, targetDurationSec / 3)),
    energy: role === "highlight" ? "high" : role === "resolution" ? "calm" : "medium"
  };
}

function explainSelection(role, segment) {
  const labels = segment.visual.tags.slice(0, 3).join(", ");
  const speech = segment.transcript.text ? "speech-backed" : "visual-only";
  return `selected ${segment.clipId} as a ${speech} ${role} beat with ${labels || "usable visual"} signals`;
}

function templateForVideoType(videoType) {
  return {
    travel_vlog: "travel-recap",
    event_recap: "event-recap",
    daily_vlog: "day-in-the-life",
    brand_bts: "brand-behind-the-scenes"
  }[videoType] ?? "story-rough-cut";
}
