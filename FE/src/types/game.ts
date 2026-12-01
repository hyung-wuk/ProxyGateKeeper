import type { BlockReason, RequestDecision } from "./answer";
import type { HttpRequest } from "./request";

export type GameRequest = HttpRequest & {
  sourceIp: string;
  receivedAt: string;
  role: string;
  decision: RequestDecision | null;
};

export type GameSession = {
  gameSessionId: number;
  stageId: number;
  day: number;
  status: "IN_PROGRESS" | "READY_TO_FINISH" | "COMPLETED";
  total: number;
  receivedCount: number;
  processedCount: number;
  nextPollAfterMs: number | null;
  policy: string[];
  reasons: BlockReason[];
  requests: GameRequest[];
};
