import { useRef, useState } from "react";
import type { GameResult } from "../types/result";
import "../styles/result.css";

type ResultScreenProps = {
  result: GameResult;
  day: number;
  onRestart: () => void;
  onReload: () => Promise<void>;
};

export default function ResultScreen({
  result,
  day,
  onRestart,
  onReload,
}: ResultScreenProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const loadingRef = useRef(false);
  const approvedCount = result.rows.filter(
    (row) => row.decision.action === "approve",
  ).length;
  const blockedCount = result.rows.filter(
    (row) => row.decision.action === "block",
  ).length;
  const percent = (value: number | null) =>
    value === null ? "집계 대상 없음" : `${value}%`;

  async function handleReload() {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setIsLoading(true);
    setError("");
    try {
      await onReload();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "결과를 불러오지 못했습니다.",
      );
    } finally {
      loadingRef.current = false;
      setIsLoading(false);
    }
  }

  return (
    <main className="result-screen">
      <section className="result-card" aria-labelledby="result-title">
        <p className="result-day">
          DAY {String(day).padStart(2, "0")} · 업무 완료
        </p>
        <h1 id="result-title">업무 결과</h1>
        <dl className="result-stats">
          <div>
            <dt>처리건수</dt>
            <dd>
              {result.total}
              <small>건</small>
            </dd>
          </div>
          <div>
            <dt>승인한 요청</dt>
            <dd>
              {approvedCount}
              <small>건</small>
            </dd>
          </div>
          <div>
            <dt>차단한 요청</dt>
            <dd>
              {blockedCount}
              <small>건</small>
            </dd>
          </div>
          <div>
            <dt>분류 정확도</dt>
            <dd>{percent(result.accuracy)}</dd>
          </div>
          <div>
            <dt>올바른 승인·차단 판단</dt>
            <dd>
              {result.correct}
              <small> / {result.total}건</small>
            </dd>
          </div>
          <div>
            <dt>공격 사유 정확도</dt>
            <dd>{percent(result.reasonAccuracy)}</dd>
          </div>
        </dl>
        <div className="result-actions">
          <button type="button" onClick={onRestart} disabled={isLoading}>
            확인
          </button>
          <button
            type="button"
            className="result-secondary"
            onClick={handleReload}
            disabled={isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? "불러오는 중…" : "과거 이력 조회"}
          </button>
        </div>
        {error && <p role="alert">{error} 다시 조회해 주세요.</p>}
      </section>
    </main>
  );
}
