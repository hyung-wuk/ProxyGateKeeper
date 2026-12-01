import { getCsrfToken } from "./guest";
import type { GameSession } from "../types/game";
import type { RequestDecision, SubmittedAnswer } from "../types/answer";

type GameSessionResponse = {
  data?: GameSession;
  error?: {
    message: string;
  };
};

export async function startGameSession(stageId: number): Promise<GameSession> {
  const response = await fetch("/api/game-sessions", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": getCsrfToken(),
    },
    body: JSON.stringify({ stageId }),
  });

  const result: GameSessionResponse | null = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new Error(result?.error?.message ?? "업무를 시작하지 못했습니다.");
  }

  const game = result?.data;

  if (
    !game ||
    !Number.isInteger(game.gameSessionId) ||
    game.gameSessionId <= 0
  ) {
    throw new Error("서버의 게임 정보를 확인할 수 없습니다.");
  }

  return game;
}

export async function getGameSession(
  gameSessionId: number,
  signal?: AbortSignal,
): Promise<GameSession> {
  const response = await fetch(`/api/game-sessions/${gameSessionId}`, {
    credentials: "same-origin",
    signal,
  });

  const result: GameSessionResponse | null = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.error?.message ?? "요청 목록을 불러오지 못했습니다.",
    );
  }

  const game = result?.data;

  if (
    !game ||
    game.gameSessionId !== gameSessionId ||
    !Array.isArray(game.requests)
  ) {
    throw new Error("서버의 게임 정보를 확인할 수 없습니다.");
  }

  return game;
}

type AnswerResponse = {
  data?: SubmittedAnswer;
  error?: {
    message: string;
  };
};

export async function submitAnswer(
  gameSessionId: number,
  requestId: string,
  decision: RequestDecision,
): Promise<SubmittedAnswer> {
  const response = await fetch(`/api/game-sessions/${gameSessionId}/answers`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": getCsrfToken(),
    },
    body: JSON.stringify({
      requestId,
      ...decision,
    }),
  });

  const result: AnswerResponse | null = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(result?.error?.message ?? "판단을 저장하지 못했습니다.");
  }

  const saved = result?.data;

  if (!saved?.accepted || saved.requestId !== requestId) {
    throw new Error("서버의 저장 결과를 확인할 수 없습니다.");
  }

  return saved;
}
