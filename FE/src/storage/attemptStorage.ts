import type { AttemptReference } from "../types/progress";

const KEY = "proxy-gatekeeper.attempts.v1";

export function readAttemptIndex(): AttemptReference[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is AttemptReference =>
      item && Number.isInteger(item.gameSessionId) && item.gameSessionId > 0 &&
      Number.isInteger(item.stageId) && item.stageId > 0 &&
      Number.isInteger(item.day) && item.day >= 1 && item.day <= 4 &&
      typeof item.recordedAt === "string" && Number.isFinite(Date.parse(item.recordedAt)) &&
      (item.completedAt === null || (typeof item.completedAt === "string" && Number.isFinite(Date.parse(item.completedAt)))));
  } catch {
    return [];
  }
}

export function mergeAttemptReferences(...groups: AttemptReference[][]): AttemptReference[] {
  return [...new Map(groups.flat().map((item) => [item.gameSessionId, item])).values()];
}

export function writeAttemptIndex(references: AttemptReference[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(references));
    return true;
  } catch {
    return false;
  }
}
