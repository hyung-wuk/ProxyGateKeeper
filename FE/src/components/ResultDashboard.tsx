import { useRef, useState } from "react";
import type { AttemptRecord } from "../types/progress";
import type { Stage } from "../types/stage";
import { formatDay, formatPercent, formatRecordTime, getAttemptNumber } from "../utils/stageProgress";
import AttemptAnalysis from "./AttemptAnalysis";
import "../styles/player-home.css";
import "../styles/dashboard.css";

type Props = {
  attempts: AttemptRecord[];
  stages: Stage[];
  warning: string;
  syncFailed: boolean;
  loading: boolean;
  onBack: () => void;
  onRefresh: () => Promise<void>;
};

export default function ResultDashboard({ attempts, stages, warning, syncFailed, loading: syncing, onBack, onRefresh }: Props) {
  const [day, setDay] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const loadingRef = useRef(false);
  const busy = loading || syncing;
  const filtered = attempts.filter((item) => day === null || item.day === day);
  const selected = filtered.find((item) => item.gameSessionId === selectedId) ?? filtered[0];
  const allResultsLoaded = attempts.every((item) => item.result !== null);
  const total = attempts.reduce((sum, item) => sum + (item.result?.total ?? 0), 0);
  const correct = attempts.reduce((sum, item) => sum + (item.result?.correct ?? 0), 0);
  const labels = Object.fromEntries(stages.flatMap((stage) => stage.reasons.map((reason) => [reason.id, reason.label])));

  async function refresh() {
    if (loadingRef.current || syncing) return;
    loadingRef.current = true; setLoading(true); setError("");
    try { await onRefresh(); }
    catch (error) { setError(error instanceof Error ? error.message : "결과를 불러오지 못했습니다."); }
    finally { loadingRef.current = false; setLoading(false); }
  }

  return (
    <main className="player-screen dashboard-screen">
      <div className="player-container">
        <header className="player-heading"><div><button className="player-text-button dashboard-back" type="button" onClick={onBack} disabled={busy}>← 스테이지 선택</button><h1>내 결과 대시보드</h1></div><button className="player-button is-secondary" type="button" onClick={refresh} disabled={busy}>{busy ? "불러오는 중…" : "결과 새로고침"}</button></header>
        {(warning || error) && <p className="player-notice" role="alert">{error || warning}</p>}
        {attempts.length === 0 ? (
          <section className="dashboard-empty"><span aria-hidden="true">↗</span><h2>{busy ? "결과를 불러오는 중입니다." : syncFailed || error ? "결과를 확인할 수 없습니다." : "아직 확인할 결과가 없습니다."}</h2><button className="player-button" type="button" onClick={onBack} disabled={busy}>스테이지 선택으로</button></section>
        ) : (
          <>
            <dl className="dashboard-overview"><div><dt>제출한 판</dt><dd>{attempts.length}<small>회</small></dd></div><div><dt>완료한 DAY</dt><dd>{stages.filter((item) => item.completed).length}<small>/ 4</small></dd></div><div><dt>검토한 요청</dt><dd>{allResultsLoaded ? total : "—"}<small>건</small></dd></div><div><dt>전체 승인·차단 정확도</dt><dd>{allResultsLoaded ? formatPercent(total ? Math.round(correct / total * 100) : null) : "—"}</dd></div></dl>
            <div className="dashboard-filter" role="group" aria-label="DAY별 결과 필터">{[null, 1, 2, 3, 4].map((value) => <button type="button" key={value ?? "all"} aria-pressed={day === value} className={day === value ? "is-active" : ""} onClick={() => setDay(value)}>{value === null ? "전체 기록" : formatDay(value)}</button>)}</div>
            {filtered.length === 0 ? <section className="dashboard-empty"><h2>{formatDay(day!)} 제출 기록이 없습니다.</h2></section> : (
              <div className="dashboard-layout">
                <aside className="attempt-history" aria-label="제출 이력"><h2>제출 이력 <span>{filtered.length}</span></h2><div className="attempt-list">{filtered.map((item) => <button type="button" className={`attempt-item ${item.gameSessionId === selected?.gameSessionId ? "is-selected" : ""}`} aria-pressed={item.gameSessionId === selected?.gameSessionId} key={item.gameSessionId} onClick={() => setSelectedId(item.gameSessionId)}><span><strong>{formatDay(item.day)}</strong><span>{getAttemptNumber(item, attempts)}번째 제출 · #{item.gameSessionId}</span></span><strong>{item.result ? formatPercent(item.result.accuracy) : "조회 실패"}</strong><small>{formatRecordTime(item.completedAt)}</small></button>)}</div></aside>
                {selected && (selected.result
                  ? <AttemptAnalysis key={selected.gameSessionId} attempt={{ ...selected, result: selected.result }} attemptNumber={getAttemptNumber(selected, attempts)} reasonLabels={labels} />
                  : <section className="attempt-analysis dashboard-empty"><h2>{formatDay(selected.day)} · #{selected.gameSessionId}</h2><p>상세 결과를 불러오지 못했습니다.</p><button type="button" className="player-button" onClick={refresh} disabled={busy}>다시 불러오기</button></section>)}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
