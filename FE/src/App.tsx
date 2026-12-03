import DesktopAlarmNotice from "./components/DesktopAlarmNotice";
import DesktopPowerScreen from "./components/DesktopPowerScreen";
import { useDesktopAlarms, type DesktopAlarmsState } from "./hooks/useDesktopAlarms";
import SessionRestoreScreen from "./components/SessionRestoreScreen";
import SoundToggle from "./components/SoundToggle";
import { useInteractionSounds } from "./hooks/useInteractionSounds";
import { playSound } from "./audio/sounds";
import { prepareGuestSession } from "./api/guest";
import { clearGuestReturn, hasGuestReturn, rememberGuestReturn } from "./storage/guestReturn";
import { useCallback, useRef, useState } from "react";
import DesktopScreen from "./components/DesktopScreen";
import LoginScreen from "./components/LoginScreen";
import AuthScreen from "./components/AuthScreen";
import BriefingScreen from "./components/BriefingScreen";
import ResultScreen from "./components/ResultScreen";
import MonitorScreen from "./components/MoniterScreen";
import StageHomeScreen from "./components/StageHomeScreen";
import ResultDashboard from "./components/ResultDashboard";
import { startGameSession } from "./api/game";
import { getStages } from "./api/stages";
import { usePlayerProgress } from "./hooks/usePlayerProgress";
import { canPlayStage } from "./utils/stageProgress";
import type { GameResult } from "./types/result";
import type { Stage } from "./types/stage";
import type { GameSession } from "./types/game";

type Screen = "restoring" | "desktop" | "login" | "auth" | "stages" | "briefing" | "monitor" | "result" | "dashboard";

export default function App() {
  useInteractionSounds();
  const [poweredOff, setPoweredOff] = useState(false);
  const alarms = useDesktopAlarms(!poweredOff);
  return poweredOff ? <DesktopPowerScreen onPowerOn={() => setPoweredOff(false)} /> : <>
    <SoundToggle />
    <GameApp alarmState={alarms} onShutdown={() => setPoweredOff(true)} />
    <DesktopAlarmNotice state={alarms} />
  </>;
}

function GameApp({ alarmState, onShutdown }: { alarmState: DesktopAlarmsState; onShutdown: () => void }) {
  const [screen, setScreen] = useState<Screen>("desktop");
  const openingRef = useRef(false);
  const [restoreError, setRestoreError] = useState("");
  const [stages, setStages] = useState<Stage[]>([]);
  const [stage, setStage] = useState<Stage | null>(null);
  const [gameSession, setGameSession] = useState<GameSession | null>(null);
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [homeLoading, setHomeLoading] = useState(false);
  const [homeError, setHomeError] = useState("");
  const progress = usePlayerProgress();

  const refreshProgress = progress.refresh;
  const refreshHome = useCallback(async () => {
    const [latest] = await Promise.all([getStages(), refreshProgress()]);
    setStages(latest.filter((item) => item.day >= 1 && item.day <= 4).sort((a, b) => a.day - b.day));
  }, [refreshProgress]);

  async function handleOpenProgram() {
    if (openingRef.current) return;
    if (!hasGuestReturn()) { setScreen("login"); return; }
    openingRef.current = true;
    setRestoreError(""); setScreen("restoring");
    try {
      await prepareGuestSession();
      await refreshHome();
      rememberGuestReturn(); setScreen("stages");
    } catch (error) {
      setRestoreError(error instanceof Error ? error.message : "게스트 세션을 복원하지 못했습니다.");
    } finally { openingRef.current = false; }
  }

  async function handleAuthConfirm() {
    await refreshHome();
    rememberGuestReturn();
    setScreen("stages");
  }

  async function openHome() {
    setScreen("stages"); setHomeLoading(true); setHomeError("");
    try { await refreshHome(); }
    catch (error) { setHomeError(error instanceof Error ? error.message : "진행 상황을 불러오지 못했습니다."); }
    finally { setHomeLoading(false); }
  }

  function openDesktop() {
    setStage(null); setGameSession(null); setGameResult(null);
    setHomeError(""); setRestoreError("");
    setScreen("desktop");
  }

  function selectStage(selected: Stage) {
    if (!canPlayStage(selected)) return;
    playSound("briefing");
    setStage(selected); setGameResult(null); setGameSession(null); setScreen("briefing");
  }

  async function handleStart() {
    if (stage === null || !canPlayStage(stage)) throw new Error("이전 DAY를 먼저 완료하고 제출해 주세요.");
    const game = await startGameSession(stage.id);
    setGameSession(game); setScreen("monitor");
  }

  async function syncAfterFinish() {
    setHomeLoading(true); setHomeError("");
    try { await refreshHome(); }
    catch (error) { setHomeError(error instanceof Error ? error.message : "진행 상황을 불러오지 못했습니다."); }
    finally { setHomeLoading(false); }
  }

  function handleFinish(result: GameResult) {
    if (gameSession === null) return;
    playSound("complete");
    progress.rememberCompletion(result);
    setGameResult(result); setScreen("result");
    // 제출은 완료되었습니다. 후속 조회 실패로 결과 화면을 되돌리지 않습니다.
    void syncAfterFinish();
  }

  if (screen === "restoring") return <SessionRestoreScreen error={restoreError} onRetry={handleOpenProgram} onLogin={() => { clearGuestReturn(); setScreen("login"); }} />;
  if (screen === "login") return <LoginScreen onLogin={() => setScreen("auth")} />;
  if (screen === "auth") return <AuthScreen onConfirm={handleAuthConfirm} />;
  if (screen === "stages") return <StageHomeScreen stages={stages} attempts={progress.attempts} historyKnown={progress.historyKnown} loading={homeLoading} error={homeError} warning={progress.warning} onSelect={selectStage} onDesktop={openDesktop} onDashboard={() => setScreen("dashboard")} onRefresh={openHome} />;
  if (screen === "dashboard") return <ResultDashboard attempts={progress.attempts} stages={stages} warning={progress.warning} syncFailed={progress.syncFailed} loading={homeLoading} onBack={openHome} onRefresh={refreshHome} />;
  if (screen === "briefing" && stage) return <BriefingScreen key={stage.id} stage={stage} onStart={handleStart} onBack={openHome} />;
  if (screen === "monitor" && gameSession) return <MonitorScreen key={gameSession.gameSessionId} initialGame={gameSession} onFinish={handleFinish} />;
  if (screen === "result" && gameResult && stage) {
    const next = !homeLoading && !homeError ? stages.find((item) => item.day === stage.day + 1 && canPlayStage(item)) : undefined;
    return <ResultScreen loading={homeLoading} error={homeError} result={gameResult} day={stage.day} onHome={openHome} onDashboard={() => setScreen("dashboard")} nextDay={next?.day} onNext={next ? () => selectStage(next) : undefined} />;
  }
  return <DesktopScreen onOpenProgram={handleOpenProgram} onShutdown={onShutdown} alarmState={alarmState} />;
}
