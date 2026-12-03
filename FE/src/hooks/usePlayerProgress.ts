import { useCallback, useRef, useState } from "react";
import { loadPlayerProgress } from "../api/progress";
import { getCsrfToken } from "../api/guest";
import { mergeAttemptReferences, readAttemptIndex, writeAttemptIndex } from "../storage/attemptStorage";
import type { AttemptReference, CompletedAttempt } from "../types/progress";
import type { GameSession } from "../types/game";
import type { GameResult } from "../types/result";

export function usePlayerProgress() {
  const references = useRef<AttemptReference[]>([]);
  const cache = useRef<CompletedAttempt[]>([]);
  const scope = useRef<string | null>(null);
  const revision = useRef(0);
  const [attempts, setAttempts] = useState<CompletedAttempt[]>([]);
  const [warning, setWarning] = useState("");
  const [syncFailed, setSyncFailed] = useState(false);
  const [uncertainDays, setUncertainDays] = useState<number[]>([]);

  const refresh = useCallback(async () => {
    const token = getCsrfToken();
    if (scope.current !== token) { scope.current = token; cache.current = []; references.current = []; }
    const current = ++revision.current;
    const progress = await loadPlayerProgress(references.current, cache.current);
    if (current !== revision.current || token !== getCsrfToken()) return;
    references.current = progress.references;
    cache.current = progress.completed;
    const stored = writeAttemptIndex(progress.references);
    setAttempts(progress.completed);
    setWarning(progress.warning || (!stored ? "브라우저 저장소를 사용할 수 없어 새로고침 후 이력 복원이 제한됩니다." : ""));
    setSyncFailed(progress.syncFailed);
    setUncertainDays(progress.uncertainDays);
  }, []);

  function persist(reference: AttemptReference) {
    ++revision.current;
    const token = getCsrfToken();
    if (scope.current !== token) { scope.current = token; cache.current = []; references.current = []; }
    references.current = mergeAttemptReferences(readAttemptIndex(), references.current, [reference]);
    if (!writeAttemptIndex(references.current)) setWarning("브라우저 저장소를 사용할 수 없어 새로고침 후 이력 복원이 제한됩니다.");
  }

  function rememberStart(game: GameSession) {
    const existing = mergeAttemptReferences(readAttemptIndex(), references.current).find((item) => item.gameSessionId === game.gameSessionId);
    persist(existing ?? { gameSessionId: game.gameSessionId, stageId: game.stageId, day: game.day, recordedAt: new Date().toISOString(), completedAt: null });
  }

  function rememberCompletion(game: GameSession, result: GameResult) {
    const existing = references.current.find((item) => item.gameSessionId === result.gameSessionId);
    const reference: AttemptReference = { gameSessionId: result.gameSessionId, stageId: game.stageId, day: game.day, recordedAt: existing?.recordedAt ?? new Date().toISOString(), completedAt: existing?.completedAt ?? new Date().toISOString() };
    persist(reference);
    cache.current = [{ ...reference, result }, ...cache.current.filter((item) => item.gameSessionId !== result.gameSessionId)];
    setAttempts(cache.current);
  }

  return { attempts, warning, syncFailed, uncertainDays, refresh, rememberStart, rememberCompletion };
}
