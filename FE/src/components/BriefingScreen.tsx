import BriefingReasonExamples from "./BriefingReasonExamples";
import { useState } from "react";
import type { Stage } from "../types/stage";
import { playSound, primeAudio } from "../audio/sounds";
import BriefingWalkthrough from "./BriefingWalkthrough";
import "../styles/briefing.css";

type Props = { stage: Stage; onStart: () => Promise<void>; onBack: () => void };

export default function BriefingScreen({ stage, onStart, onBack }: Props) {
  const [isStarting, setIsStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleStart() {
    if (isStarting) return;
    primeAudio();
    setIsStarting(true); setErrorMessage("");
    try { await onStart(); }
    catch (error) {
      playSound("error");
      setErrorMessage(error instanceof Error ? error.message : "업무를 시작하지 못했습니다.");
    } finally { setIsStarting(false); }
  }

  return <main className="briefing-screen"><section className="briefing-card">
    <button className="briefing-back" type="button" onClick={onBack} disabled={isStarting}>← 스테이지 선택</button>
    <div className="briefing-intro"><p className="briefing-day">DAY {String(stage.day).padStart(2, "0")}</p><h1>{stage.title}</h1></div>
    {stage.day === 1 ? <BriefingWalkthrough /> : <BriefingReasonExamples key={stage.id} stage={stage} />}
    <details className="briefing-foldout"><summary>이번 DAY 안내 <span>{stage.briefing.length}개</span></summary><ul>{stage.briefing.map((item) => <li key={item}>{item}</li>)}</ul></details>
    <details className="briefing-foldout"><summary>오늘의 보안 정책 <span>{stage.policy.length}개</span></summary><ul>{stage.policy.map((item) => <li key={item}>{item}</li>)}</ul></details>
    <button className="start-btn" type="button" disabled={isStarting} aria-busy={isStarting} onClick={handleStart}>{isStarting ? "임무 준비 중…" : "임무 시작"}<span aria-hidden="true">→</span></button>
    {errorMessage && <p role="alert" className="briefing-error">{errorMessage}</p>}
  </section></main>;
}
