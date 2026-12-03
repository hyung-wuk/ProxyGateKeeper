import { ApiError } from "./ApiError";
import { getGameResult, getGameSession } from "./game";
import { mergeAttemptReferences, readAttemptIndex } from "../storage/attemptStorage";
import type { AttemptReference, CompletedAttempt } from "../types/progress";

// 캐시는 현재 접속에서 서버로 확인한 결과만 전달받습니다. 정답은 로컬에 저장하지 않습니다.
export async function loadPlayerProgress(memory: AttemptReference[] = [], cache: CompletedAttempt[] = []) {
  const references = mergeAttemptReferences(readAttemptIndex(), memory);
  const cached = new Map(cache.map((attempt) => [attempt.gameSessionId, attempt]));
  const retained: AttemptReference[] = [];
  const completed: CompletedAttempt[] = [];
  const uncertainDays = new Set<number>();
  let syncFailed = false;
  let unauthorized = false;

  for (let offset = 0; offset < references.length; offset += 4) {
    await Promise.all(references.slice(offset, offset + 4).map(async (reference) => {
      let ownedStatus: string | undefined;
      try {
        const game = await getGameSession(reference.gameSessionId);
        ownedStatus = game.status;
        const verified = { ...reference, day: game.day, stageId: game.stageId, completedAt: null as string | null };
        if (game.status === "COMPLETED") {
          const result = await getGameResult(game.gameSessionId);
          verified.completedAt = reference.completedAt ?? new Date().toISOString();
          completed.push({ ...verified, result });
        }
        retained.push(verified);
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          unauthorized = true;
          return;
        }
        if (error instanceof ApiError && error.status === 404) return;
        retained.push(reference);
        syncFailed = true;
        const previous = cached.get(reference.gameSessionId);
        const transient = !(error instanceof ApiError) || error.status >= 500 || error.status === 408 || error.status === 429;
        if (transient && previous && (ownedStatus === undefined || ownedStatus === "COMPLETED")) {
          completed.push(previous);
        } else {
          uncertainDays.add(reference.day);
        }
      }
    }));
  }
  return {
    references: unauthorized ? [] : retained,
    completed: unauthorized ? [] : completed.sort((a, b) => b.gameSessionId - a.gameSessionId),
    uncertainDays: unauthorized ? [] : [...uncertainDays],
    warning: unauthorized ? "게스트 세션을 확인할 수 없습니다. 바탕화면에서 앱을 다시 실행해 주세요."
      : syncFailed ? "일부 기록을 새로 확인하지 못했습니다. 확인된 기존 결과를 유지합니다. 다시 불러와 주세요." : "",
    syncFailed: unauthorized || syncFailed,
  };
}
