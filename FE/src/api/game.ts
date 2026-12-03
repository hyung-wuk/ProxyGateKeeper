import { ApiError } from "./ApiError.ts";
import type { GameResult } from "../types/result";
import { getCsrfToken } from "./guest.ts";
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
    signal: AbortSignal.timeout(15000),
  });

  const result: GameSessionResponse | null = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new ApiError(result?.error?.message ?? "업무를 시작하지 못했습니다.", response.status);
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
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
  });

  const result: GameSessionResponse | null = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      result?.error?.message ?? "요청 목록을 불러오지 못했습니다.", response.status,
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
    signal: AbortSignal.timeout(15000),
  });

  const result: AnswerResponse | null = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(result?.error?.message ?? "결과를 저장하지 못했습니다.", response.status);
  }

  const saved = result?.data;

  if (!saved?.accepted || saved.requestId !== requestId) {
    throw new Error("서버의 저장 결과를 확인할 수 없습니다.");
  }

  return saved;
}

type GameResultResponse = {
  data?: GameResult;
  error?: { message: string };
};

async function readGameResult(
  response: Response,
  gameSessionId: number,
): Promise<GameResult> {
  const result: GameResultResponse | null = await response
    .json()
    .catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      result?.error?.message ?? "업무 결과를 불러오지 못했습니다.", response.status,
    );
  }
  const data = result?.data;
  const validCount = (value: unknown) =>
    Number.isInteger(value) && Number(value) >= 0;
  const validPercent = (value: unknown) =>
    value === null ||
    (typeof value === "number" &&
      Number.isFinite(value) &&
      value >= 0 &&
      value <= 100);
  if (
    !data ||
    data.gameSessionId !== gameSessionId ||
    data.status !== "COMPLETED" ||
    ![
      data.total,
      data.correct,
      data.malicious,
      data.approved,
      data.blocked,
      data.reasonCorrect,
    ].every(validCount) ||
    !validPercent(data.accuracy) ||
    !validPercent(data.reasonAccuracy) ||
    !Array.isArray(data.rows) ||
    data.rows.length !== data.total ||
    !data.rows.every(
      (row) =>
        row &&
        typeof row.id === "string" &&
        (row.decision?.action === "approve" ||
          row.decision?.action === "block") &&
        typeof row.host === "string" && typeof row.url === "string" && typeof row.method === "string" &&
        typeof row.classificationCorrect === "boolean" && typeof row.reasonCorrect === "boolean" && typeof row.correct === "boolean" &&
        (row.expected?.action === "approve" || row.expected?.action === "block") &&
        typeof row.expected.explanation === "string" && typeof row.expected.evidence === "string",
    )
  ) {
    throw new Error("서버의 결과 정보를 확인할 수 없습니다.");
  }
  return data;
}

export async function finishGameSession(
  gameSessionId: number,
): Promise<GameResult> {
  const response = await fetch(`/api/game-sessions/${gameSessionId}/finish`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "X-CSRF-Token": getCsrfToken() },
    signal: AbortSignal.timeout(15000),
  });
  return readGameResult(response, gameSessionId);
}

export async function getGameResult(
  gameSessionId: number,
): Promise<GameResult> {
  const response = await fetch(`/api/game-sessions/${gameSessionId}/result`, {
    credentials: "same-origin",
    signal: AbortSignal.timeout(15000),
  });
  return readGameResult(response, gameSessionId);
}
