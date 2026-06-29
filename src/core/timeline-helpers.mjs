export const PLATFORM_SETTINGS = {
  reels: { aspectRatio: "9:16", width: 1080, height: 1920, fps: 30 },
  tiktok: { aspectRatio: "9:16", width: 1080, height: 1920, fps: 30 },
  shorts: { aspectRatio: "9:16", width: 1080, height: 1920, fps: 30 },
  youtube: { aspectRatio: "16:9", width: 1920, height: 1080, fps: 30 },
  square: { aspectRatio: "1:1", width: 1080, height: 1080, fps: 30 }
};

export function renderSettingsForPlatform(platform) {
  return PLATFORM_SETTINGS[platform] ?? PLATFORM_SETTINGS.reels;
}

export function cropFocusForSegment(segment) {
  if (segment.visual.faces > 0) return "face-center";
  if (segment.visual.motion > 0.5) return "action-center";
  return "composition-center";
}

export function transitionForRole(role) {
  if (role === "hook") return "hard-cut";
  if (role === "resolution") return "soft-dissolve";
  return "match-cut";
}
