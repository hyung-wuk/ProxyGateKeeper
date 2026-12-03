import { ApiError } from "./ApiError.ts";
import type { GameSessionSummary } from "../types/progress";

function isSummary(value: unknown): value is GameSessionSummary {
  if (!value || typeof value !== "object") return false;
  const item = value as GameSessionSummary;
  const positiveId = (id: number) => Number.isSafeInteger(id) && id > 0;
  const date = (time: unknown) => typeof time === "string" && Number.isFinite(Date.parse(time));
  return positiveId(item.gameSessionId) && positiveId(item.stageId) && positiveId(item.day)
    && ["IN_PROGRESS", "READY_TO_FINISH", "COMPLETED"].includes(item.status)
    && date(item.startedAt)
    && (item.status === "COMPLETED" ? date(item.completedAt) : item.completedAt === null);
}

export async function getGameHistory(): Promise<GameSessionSummary[]> {
  const response = await fetch("/api/game-sessions", {
    credentials: "same-origin",
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(result?.error?.message ?? "게임 이력을 불러오지 못했습니다.", response.status);
  }
  const sessions: unknown = result?.data?.gameSessions;
  if (!Array.isArray(sessions) || !sessions.every(isSummary)
    || new Set(sessions.map((item) => item.gameSessionId)).size !== sessions.length) {
    throw new Error("서버의 게임 이력을 확인할 수 없습니다.");
  }
  return sessions.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt) || b.gameSessionId - a.gameSessionId);
}
