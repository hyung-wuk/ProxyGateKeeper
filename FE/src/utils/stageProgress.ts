import type { CompletedAttempt } from "../types/progress";
import type { Stage } from "../types/stage";

export function canPlayStage(stage: Stage, attempts: CompletedAttempt[]): boolean {
  return stage.available && (stage.day === 1 || attempts.some((attempt) => attempt.day === stage.day - 1));
}

export function getAttemptNumber(attempt: CompletedAttempt, attempts: CompletedAttempt[]): number {
  return attempts.filter((item) => item.day === attempt.day && item.gameSessionId <= attempt.gameSessionId).length;
}

export function formatRecordTime(value: string | null): string {
  return value ? new Intl.DateTimeFormat("ko-KR", {month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"}).format(new Date(value)) : "기록 시각 없음";
}

export const formatDay = (day: number) => `DAY ${String(day).padStart(2, "0")}`;
export const formatPercent = (value: number | null) => value === null ? "집계 대상 없음" : `${value}%`;
