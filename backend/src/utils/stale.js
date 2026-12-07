import { env } from "../config/env.js";

export function evaluateStaleness(lastUpdatedIso) {
  if (!lastUpdatedIso) {
    return {
      isStale: true,
      minutesSinceUpdate: null,
      indicator: "Never updated — confirm with hospital by phone",
    };
  }
  const ts = new Date(lastUpdatedIso).getTime();
  if (Number.isNaN(ts)) {
    return {
      isStale: true,
      minutesSinceUpdate: null,
      indicator: "Unknown update time — confirm with hospital",
    };
  }
  const minutesSinceUpdate = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  const isStale = minutesSinceUpdate > env.staleThresholdMinutes;
  return {
    isStale,
    minutesSinceUpdate,
    indicator: isStale
      ? `Stale data (updated ${minutesSinceUpdate} min ago) — call hospital to reconfirm`
      : `Updated ${minutesSinceUpdate} min ago`,
  };
}
