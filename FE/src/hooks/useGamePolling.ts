import { useCallback, useEffect, useRef, useState } from "react";
import { getGameSession } from "../api/game";
import type { GameSession } from "../types/game";
import type { SubmittedAnswer } from "../types/answer";
import { applySavedAnswer, mergeGameSnapshot } from "../utils/gameState";

export function useGamePolling(initialGame: GameSession) {
  const [game, setGame] = useState(initialGame);
  const [errorMessage, setErrorMessage] = useState("");
  const revision = useRef(0);
  const snapshot = useRef(initialGame);
  const refreshRef = useRef<() => void>(() => {});
  const refresh = useCallback(() => refreshRef.current(), []);

  const applyAnswer = useCallback((saved: SubmittedAnswer) => {
    ++revision.current;
    snapshot.current = applySavedAnswer(snapshot.current, saved);
    setGame(snapshot.current);
    refreshRef.current();
  }, []);

  const canSubmitRequest = useCallback(async (requestId: string) => {
    // 다른 탭의 저장 결과를 먼저 확인해 이미 처리된 요청의 재제출을 막습니다.
    ++revision.current;
    const latest = await getGameSession(initialGame.gameSessionId);
    ++revision.current;
    const merged = mergeGameSnapshot(snapshot.current, latest);
    snapshot.current = merged; setGame(merged); setErrorMessage("");
    const request = merged.requests.find((item) => item.id === requestId);
    if (!request) throw new Error("요청을 서버에서 확인하지 못했습니다. 다시 선택해 주세요.");
    return merged.status !== "COMPLETED" && request.decision === null;
  }, [initialGame.gameSessionId]);

  useEffect(() => {
    let stopped = false;
    let busy = false;
    let pending = false;
    let timer: number | undefined;
    let completed = initialGame.status === "COMPLETED";
    const controller = new AbortController();

    function schedule(delay: number) {
      window.clearTimeout(timer);
      if (!stopped && !completed) timer = window.setTimeout(poll, Math.max(delay, 200));
    }
    function requestRefresh() {
      if (stopped || completed) return;
      if (busy) { pending = true; return; }
      window.clearTimeout(timer);
      void poll();
    }
    async function poll() {
      if (stopped || busy || completed) return;
      busy = true;
      const before = revision.current;
      let delay = 2000;
      try {
        const latest = await getGameSession(initialGame.gameSessionId, controller.signal);
        if (stopped) return;
        if (before === revision.current) {
          const merged = mergeGameSnapshot(snapshot.current, latest);
          snapshot.current = merged; setGame(merged); setErrorMessage("");
          completed = merged.status === "COMPLETED";
          delay = merged.nextPollAfterMs ?? 2000;
        } else { pending = true; }
      } catch (error) {
        if (stopped) return;
        setErrorMessage(error instanceof Error ? error.message : "서버 연결을 확인해 주세요.");
        delay = 3000;
      } finally {
        busy = false;
        if (!stopped) {
          if (pending) { pending = false; schedule(200); }
          else schedule(delay);
        }
      }
    }
    function onVisible() { if (document.visibilityState === "visible") requestRefresh(); }
    refreshRef.current = requestRefresh;
    window.addEventListener("focus", requestRefresh);
    document.addEventListener("visibilitychange", onVisible);
    schedule(initialGame.nextPollAfterMs ?? 2000);
    return () => {
      stopped = true; window.clearTimeout(timer); controller.abort();
      refreshRef.current = () => {};
      window.removeEventListener("focus", requestRefresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [initialGame]);

  return { game, errorMessage, applyAnswer, refresh, canSubmitRequest };
}
