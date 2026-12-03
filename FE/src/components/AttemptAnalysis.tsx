import { useState } from "react";
import type { CompletedAttempt } from "../types/progress";
import { formatDay, formatPercent, formatRecordTime } from "../utils/stageProgress";

type Props = { attempt: CompletedAttempt; attemptNumber: number; reasonLabels: Record<string, string> };

export default function AttemptAnalysis({ attempt, attemptNumber, reasonLabels }: Props) {
  const [showAll, setShowAll] = useState(false);
  const { result } = attempt;
  const rows = showAll ? result.rows : result.rows.filter((row) => !row.correct);
  const categories = [...new Set(result.rows.filter((row) => row.expected.action === "block").map((row) => row.expected.reason ?? "unknown"))];
  const actionLabel = (action: string, reason: string | null) => action === "approve" ? "승인" : `차단 · ${reasonLabels[reason ?? ""] ?? reason ?? "사유 없음"}`;
  return (
    <section className="attempt-analysis" aria-labelledby="attempt-title">
      <div className="attempt-heading"><div><p className="player-eyebrow">{formatDay(attempt.day)} · {attemptNumber}번째 제출</p><h2 id="attempt-title">결과 분석</h2></div><span>판 #{attempt.gameSessionId}<br />기록 {formatRecordTime(attempt.completedAt)}</span></div>
      <dl className="attempt-metrics">
        <div><dt>승인·차단 정확도</dt><dd>{formatPercent(result.accuracy)}</dd><small>{result.correct} / {result.total}건</small></div>
        <div><dt>공격 사유 정확도</dt><dd>{formatPercent(result.reasonAccuracy)}</dd><small>{result.reasonCorrect} / {result.malicious}건</small></div>
        <div><dt>내가 승인 / 차단한 요청</dt><dd>{result.rows.filter((row) => row.decision.action === "approve").length} / {result.rows.filter((row) => row.decision.action === "block").length}</dd><small>총 {result.total}건 처리</small></div>
      </dl>
      <section className="attack-breakdown" aria-labelledby="breakdown-title">
        <h3 id="breakdown-title">공격 유형별 정답</h3>

        {categories.map((reason) => {
          const category = result.rows.filter((row) => row.expected.action === "block" && (row.expected.reason ?? "unknown") === reason);
          const correct = category.filter((row) => row.correct).length;
          return <div className="attack-category" key={reason}><span>{reasonLabels[reason] ?? reason}</span><progress aria-label={`${reasonLabels[reason] ?? reason} 정답`} value={correct} max={category.length} /><span>{correct} / {category.length}</span></div>;
        })}
        {categories.length === 0 && <p>이 판에는 공격 유형별 집계 대상이 없습니다.</p>}
      </section>
      <div className="review-heading"><h3>요청별 복습 <span>{rows.length}건</span></h3><label><input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} /> 정답도 보기</label></div>
      {rows.length === 0 ? <p className="review-empty">모든 결과와 차단 사유가 정답입니다.</p> : (
        <div className="review-list">{rows.map((row) => <details className="review-row" key={row.id}>
          <summary><span className={row.correct ? "review-pass" : "review-fail"}>{row.correct ? "정답" : !row.classificationCorrect ? "결과 오답" : "사유 오답"}</span><span className="review-url">{row.method} {row.url}</span><span>{row.id}</span></summary>
          <div className="review-content"><dl><div><dt>Host</dt><dd>{row.host}</dd></div><div><dt>내 결과</dt><dd>{actionLabel(row.decision.action, row.decision.reason)}</dd></div><div><dt>정답</dt><dd>{actionLabel(row.expected.action, row.expected.reason)}</dd></div></dl><p>{row.expected.explanation}</p><div className="review-evidence"><span>결과 근거</span><pre>{row.expected.evidence}</pre></div></div>
        </details>)}</div>
      )}
    </section>
  );
}
