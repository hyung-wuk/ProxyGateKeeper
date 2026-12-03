import type { GameResult } from "./result";

export type AttemptReference = {
  gameSessionId: number;
  stageId: number;
  day: number;
  recordedAt: string;
  completedAt: string | null;
};

export type CompletedAttempt = AttemptReference & { result: GameResult };
