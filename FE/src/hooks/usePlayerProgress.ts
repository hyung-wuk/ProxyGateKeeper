import { useCallback, useRef, useState } from "react";
import { loadPlayerProgress } from "../api/progress";
import { getCsrfToken } from "../api/guest";
import type { PlayerProgress } from "../types/progress";
import type { GameResult } from "../types/result";

const empty: PlayerProgress = { sessions: null, attempts: [], warning: "", syncFailed: false };

export function usePlayerProgress() {
  const snapshot = useRef<PlayerProgress>(empty);
  const cache = useRef(new Map<number, GameResult>());
  const scope = useRef<string | null>(null);
  const revision = useRef(0);
  const [progress, setProgress] = useState<PlayerProgress>(empty);

  const refresh = useCallback(async () => {
    const token = getCsrfToken();
    if (scope.current !== token) {
      scope.current = token; cache.current.clear(); snapshot.current = empty; setProgress(empty);
    }
    const current = ++revision.current;
    const latest = await loadPlayerProgress(snapshot.current, cache.current);
    if (current !== revision.current || token !== getCsrfToken()) return;
    snapshot.current = latest;
    cache.current = new Map(latest.attempts.flatMap((item) => item.result ? [[item.gameSessionId, item.result] as const] : []));
    setProgress(latest);
  }, []);

  function rememberCompletion(result: GameResult) {
    ++revision.current;
    const token = getCsrfToken();
    if (scope.current !== token) { scope.current = token; cache.current.clear(); snapshot.current = empty; }
    cache.current.set(result.gameSessionId, result);
  }

  return { ...progress, historyKnown: progress.sessions !== null, refresh, rememberCompletion };
}
