//게임의 현재 상태에 따라 인트로·데스크톱·관제 화면을 보여주는 역할
import { useState } from "react";
import DesktopExperience from "./components/DesktopExperience";
import LoginScreen from "./components/LoginScreen";
import AuthScreen from "./components/AuthScreen";

type Screen = "desktop" | "login" | "auth";

export default function App() {
  const [screen, setScreen] = useState<Screen>("desktop");

  if (screen === "login") {
    return <LoginScreen onLogin={() => setScreen("auth")} />;
  }

  if (screen === "auth") {
    return <AuthScreen />;
  }

  return <DesktopExperience onOpenProgram={() => setScreen("login")} />;
}
