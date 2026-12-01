import { useEffect, useState } from "react";
import { getGameSession } from "../api/game";
import type { GameSession } from "../types/game";

export function useGamePolling(initialGame: GameSession) {
  const [game, setGame] = useState(initialGame);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    const controller = new AbortController();

    function schedule(delay: number) {
      timer = window.setTimeout(poll, Math.max(delay, 200));
    }

    async function poll() {
      try {
        const latest = await getGameSession(
          initialGame.gameSessionId,
          controller.signal,
        );

        if (stopped) return;

        setGame(latest);
        setErrorMessage("");

        if (latest.nextPollAfterMs !== null) {
          schedule(latest.nextPollAfterMs);
        }
      } catch (error) {
        if (stopped) return;

        setErrorMessage(
          error instanceof Error ? error.message : "서버 연결을 확인해 주세요.",
        );

        schedule(3000);
      }
    }

    if (initialGame.nextPollAfterMs !== null) {
      schedule(initialGame.nextPollAfterMs);
    }

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [initialGame]);

  return { game, errorMessage };
}
