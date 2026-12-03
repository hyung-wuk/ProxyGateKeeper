import type { GameResult } from "../types/result";
import "../styles/result.css";

type ResultScreenProps = {
  result: GameResult;
  loading: boolean;
  error: string;
  day: number;
  onHome: () => void;
  onDashboard: () => void;
  nextDay?: number;
  onNext?: () => void;
};

export default function ResultScreen({
  result,
  loading,
  error,
  day,
  onHome,
  onDashboard,
  nextDay,
  onNext,
}: ResultScreenProps) {
  const approvedCount = result.rows.filter(
    (row) => row.decision.action === "approve",
  ).length;
  const blockedCount = result.rows.filter(
    (row) => row.decision.action === "block",
  ).length;
  const percent = (value: number | null) =>
    value === null ? "집계 대상 없음" : `${value}%`;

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
            <dt>올바른 승인·차단 결과</dt>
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
        {error && <p role="alert">{error}</p>}
        <div className="result-actions" aria-busy={loading}>
          <button type="button" disabled={loading} onClick={onHome}>
            스테이지 선택
          </button>
          {onNext && <button type="button" onClick={onNext}>DAY {String(nextDay).padStart(2, "0")} 시작</button>}
          <button type="button" className="result-secondary" disabled={loading} onClick={onDashboard}>내 결과 보기</button>
        </div>
      </section>
    </main>
  );
}
