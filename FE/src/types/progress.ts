import type { GameSession } from "./game";
import type { GameResult } from "./result";

export type GameSessionSummary = {
  gameSessionId: number;
  stageId: number;
  day: number;
  status: GameSession["status"];
  startedAt: string;
  completedAt: string | null;
};

// 제출 이력은 상세 결과 조회에 실패해도 목록에 남깁니다.
export type AttemptRecord = GameSessionSummary & { result: GameResult | null };
export type CompletedAttempt = GameSessionSummary & { result: GameResult };

export type PlayerProgress = {
  sessions: GameSessionSummary[] | null;
  attempts: AttemptRecord[];
  warning: string;
  syncFailed: boolean;
};
