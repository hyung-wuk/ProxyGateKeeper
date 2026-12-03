import { ApiError } from "./ApiError.ts";
import { getGameResult } from "./game.ts";
import { getGameHistory } from "./history.ts";
import type { GameResult } from "../types/result";
import type { GameSessionSummary, AttemptRecord, PlayerProgress } from "../types/progress";

const expired = (error: unknown) => error instanceof ApiError && [401, 403].includes(error.status);
const transient = (error: unknown) => !(error instanceof ApiError) || error.status >= 500 || [408, 429].includes(error.status);
const sessionWarning = "게스트 세션을 확인할 수 없습니다. 바탕화면에서 앱을 다시 실행해 주세요.";

// 목록과 제출 시각은 서버가 기준입니다. 캐시는 현재 게스트의 메모리에서만 사용합니다.
export async function loadPlayerProgress(
  previous: PlayerProgress | null = null,
  cache: ReadonlyMap<number, GameResult> = new Map(),
): Promise<PlayerProgress> {
  let sessions: GameSessionSummary[];
  try {
    sessions = await getGameHistory();
  } catch (error) {
    const retain = transient(error) && previous !== null;
    return {
      sessions: retain ? previous.sessions : null,
      attempts: retain ? previous.attempts : [],
      warning: expired(error) ? sessionWarning : "게임 이력을 확인하지 못했습니다. 다시 불러와 주세요.",
      syncFailed: true,
    };
  }

  const submitted = sessions.filter((item) => item.status === "COMPLETED");
  const attempts: AttemptRecord[] = [];
  let syncFailed = false;
  let unauthorized = false;
  for (let offset = 0; offset < submitted.length; offset += 4) {
    const batch = await Promise.all(submitted.slice(offset, offset + 4).map(async (item): Promise<AttemptRecord> => {
      try {
        return { ...item, result: await getGameResult(item.gameSessionId) };
      } catch (error) {
        unauthorized ||= expired(error);
        syncFailed = true;
        return { ...item, result: transient(error) ? cache.get(item.gameSessionId) ?? null : null };
      }
    }));
    attempts.push(...batch);
    if (unauthorized) break;
  }
  if (unauthorized) return { sessions: null, attempts: [], warning: sessionWarning, syncFailed: true };
  return {
    sessions,
    attempts,
    warning: syncFailed ? "일부 상세 결과를 불러오지 못했습니다. 확인된 기록을 유지합니다. 다시 불러와 주세요." : "",
    syncFailed,
  };
}
