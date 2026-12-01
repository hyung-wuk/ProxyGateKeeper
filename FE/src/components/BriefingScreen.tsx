import type { Stage } from "../types/stage";
import "../styles/briefing.css";
import { useState } from "react";

type BriefingScreenProps = {
  stage: Stage;
  onStart: () => Promise<void>;
};

export default function BriefingScreen({
  stage,
  onStart,
}: BriefingScreenProps) {
  const [isStarting, setIsStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleStart() {
    if (isStarting) return;

    setIsStarting(true);
    setErrorMessage("");

    try {
      await onStart();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "업무를 시작하지 못했습니다.",
      );
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <main className="briefing-screen">
      <section className="briefing-card">
        <p className="briefing-day">DAY {String(stage.day).padStart(2, "0")}</p>

        <h1>{stage.title}</h1>

        <h2>오늘의 업무</h2>
        <ul>
          {stage.briefing.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <h2>보안 정책</h2>
        <ul>
          {stage.policy.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <button
          className="start-btn"
          type="button"
          disabled={isStarting}
          aria-busy={isStarting}
          onClick={handleStart}
        >
          {isStarting ? "업무 준비 중…" : "업무 시작"}
        </button>

        {errorMessage && <p role="alert">{errorMessage}</p>}
      </section>
    </main>
  );
}
