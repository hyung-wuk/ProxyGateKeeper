//게임의 현재 상태에 따라 인트로·데스크톱·관제 화면을 보여주는 역할
import { useState } from "react";
import DesktopScreen from "./components/DesktopScreen";
import LoginScreen from "./components/LoginScreen";
import AuthScreen from "./components/AuthScreen";
import BriefingScreen from "./components/BriefingScreen";
import MonitorScreen from "./components/MoniterScreen";

type Screen = "desktop" | "login" | "auth" | "briefing" | "moniter";

export default function App() {
  const [screen, setScreen] = useState<Screen>("desktop");

  if (screen === "login") {
    return <LoginScreen onLogin={() => setScreen("auth")} />;
  }

  if (screen === "auth") {
    return <AuthScreen onConfirm={() => setScreen("briefing")} />;
  }

  if (screen === "briefing") {
    return <BriefingScreen onStart={() => setScreen("moniter")} />;
  }

  if (screen === "moniter") {
    return <MonitorScreen />;
  }

  return <DesktopScreen onOpenProgram={() => setScreen("login")} />;
}
