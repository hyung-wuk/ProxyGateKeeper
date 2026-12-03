import type { GameSession } from "../types/game";
import type { DecisionMap, SubmittedAnswer } from "../types/answer";

export function decisionsFromGame(game: GameSession): DecisionMap {
  return Object.fromEntries(game.requests.filter((request) => request.decision !== null).map((request) => [request.id, request.decision!]));
}

export function applySavedAnswer(game: GameSession, saved: SubmittedAnswer): GameSession {
  if (game.status === "COMPLETED") return game;
  return {
    ...game,
    processedCount: Math.max(game.processedCount, saved.processedCount),
    status: saved.canFinish || game.status === "READY_TO_FINISH" ? "READY_TO_FINISH" : "IN_PROGRESS",
    requests: game.requests.map((request) => request.id === saved.requestId ? { ...request, decision: saved.decision } : request),
  };
}

// 같은 판의 수신·처리는 되돌릴 수 없으므로 늦게 온 응답의 null로 덮어쓰지 않습니다.
export function mergeGameSnapshot(current: GameSession, incoming: GameSession): GameSession {
  if (current.gameSessionId !== incoming.gameSessionId) return incoming;
  const requests = new Map(current.requests.map((request) => [request.id, request]));
  for (const request of incoming.requests) {
    requests.set(request.id, { ...request, decision: request.decision ?? requests.get(request.id)?.decision ?? null });
  }
  const merged = [...requests.values()].sort((a, b) => a.sequenceNo - b.sequenceNo);
  return {
    ...incoming,
    requests: merged,
    receivedCount: merged.length,
    processedCount: Math.max(current.processedCount, incoming.processedCount),
    status: current.status === "COMPLETED" ? "COMPLETED" : incoming.status === "IN_PROGRESS" && current.status === "READY_TO_FINISH" ? "READY_TO_FINISH" : incoming.status,
    nextPollAfterMs: merged.length >= incoming.total ? null : incoming.nextPollAfterMs,
  };
}
