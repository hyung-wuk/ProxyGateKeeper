//게임의 현재 상태에 따라 인트로·데스크톱·관제 화면을 보여주는 역할
import { useState } from "react";
import DesktopScreen from "./components/DesktopScreen";
import LoginScreen from "./components/LoginScreen";
import AuthScreen from "./components/AuthScreen";
import BriefingScreen from "./components/BriefingScreen";
import ResultScreen from "./components/ResultScreen";
import type { GameResult } from "./types/result";
import { getGameResult } from "./api/game";
import MonitorScreen from "./components/MoniterScreen";
import { getStages } from "./api/stages";
import type { Stage } from "./types/stage";
import { startGameSession } from "./api/game";
import type { GameSession } from "./types/game";

type Screen = "desktop" | "login" | "auth" | "briefing" | "moniter" | "result";

export default function App() {
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [screen, setScreen] = useState<Screen>("desktop");
  const [stage, setStage] = useState<Stage | null>(null);
  const [gameSession, setGameSession] = useState<GameSession | null>(null);

  async function handleAuthConfirm() {
    const stages = await getStages();

    const dayOne = stages.find((item) => item.day === 1 && item.available);

    if (!dayOne) {
      throw new Error("현재 시작할 수 있는 DAY 01 업무가 없습니다.");
    }

    setStage(dayOne);
    setScreen("briefing");
  }

  async function handleStart() {
    if (stage === null) {
      throw new Error("업무 정보를 먼저 불러와 주세요.");
    }

    const game = await startGameSession(stage.id);

    setGameSession(game);
    setScreen("moniter");
  }

  function handleFinish(result: GameResult) {
    setGameResult(result);
    setScreen("result");
  }

  if (screen === "result" && gameResult !== null && stage !== null) {
    return <ResultScreen
      result={gameResult}
      day={stage.day}
      onRestart={() => {
        setGameResult(null);
        setGameSession(null);
        setScreen("briefing");
      }}
      onReload={async () => {
        const latest = await getGameResult(gameResult.gameSessionId);
        setGameResult(latest);
      }}
    />;
  }

  if (screen === "login") {
    return <LoginScreen onLogin={() => setScreen("auth")} />;
  }

  if (screen === "auth") {
    return <AuthScreen onConfirm={handleAuthConfirm} />;
  }

  if (screen === "briefing" && stage !== null) {
    return <BriefingScreen stage={stage} onStart={handleStart} />;
  }

  if (screen === "moniter" && gameSession !== null) {
    return (
      <MonitorScreen
        key={gameSession.gameSessionId}
        initialGame={gameSession}
        onFinish={handleFinish}
      />
    );
  }

  return <DesktopScreen onOpenProgram={() => setScreen("login")} />;
}
