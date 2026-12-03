import { canPlayStage, formatDay } from "../utils/stageProgress";
import type { Stage } from "../types/stage";
import type { CompletedAttempt } from "../types/progress";
import "../styles/player-home.css";
import "../styles/stage-home.css";

type Props = {
  stages: Stage[];
  attempts: CompletedAttempt[];
  uncertainDays: number[];
  loading: boolean;
  error: string;
  warning: string;
  onSelect: (stage: Stage) => void;
  onDashboard: () => void;
  onRefresh: () => void;
};
const levels = ["기초", "초급", "중급", "고급"];

export default function StageHomeScreen({ stages, attempts, uncertainDays, loading, error, warning, onSelect, onDashboard, onRefresh }: Props) {
  return (
    <main className="player-screen stage-home-screen">
      <div className="player-container">
        <header className="player-heading">
          <div><h1>오늘의 관제 업무</h1></div>
          <button className="player-button" type="button" onClick={onDashboard} disabled={loading}>내 결과 보기 <span aria-hidden="true">↗</span></button>
        </header>
        <div className="stage-home-summary">
          <span><strong>{uncertainDays.length ? "—" : new Set(attempts.map((item) => item.day)).size}</strong> / 4 DAY 완료</span>
          <span><strong>{uncertainDays.length ? "—" : attempts.length}</strong>회 제출</span>
          <button className="player-text-button" type="button" onClick={onRefresh} disabled={loading}>{loading ? "불러오는 중…" : "진행 상황 새로고침"}</button>
        </div>
        {error && <p role="alert" className="player-notice">{error}</p>}
        {warning && <p role="status" className="player-notice">{warning}</p>}
        <div className="stage-grid" aria-busy={loading}>
          {[1, 2, 3, 4].map((day) => {
            const stage = stages.find((item) => item.day === day);
            const playable = stage !== undefined && canPlayStage(stage, attempts);
            const uncertain = !playable && (uncertainDays.includes(day - 1) || uncertainDays.includes(day));
            const completed = attempts.filter((item) => item.day === day).length;
            const active = playable && stage.activeGameSessionId !== null;
            const status = !stage?.available ? "준비 중" : !playable ? (uncertain ? "확인 필요" : "잠김") : active ? "진행 중" : completed > 0 ? "완료" : "시작 가능";
            return (
              <article className={`stage-card ${!playable ? "is-locked" : ""}`} key={day}>
                <div className="stage-card-top"><span className="stage-day">{formatDay(day)}</span><span className={`stage-badge ${completed ? "is-completed" : ""}`}>{status}</span></div>
                <div className="stage-difficulty" aria-label={`난이도 ${day}단계`}><span>{levels[day - 1]}</span><span aria-hidden="true">{[1, 2, 3, 4].map((level) => <i className={level <= day ? "is-filled" : ""} key={level} />)}</span></div>
                <h2>{stage?.title ?? "스테이지 준비 중"}</h2>

                <div className="stage-card-meta"><span>{stage ? `요청 ${stage.requestCount}건` : "요청 미정"}</span><span>{completed > 0 ? `${completed}회 제출 완료` : "제출 기록 없음"}</span></div>
                <button type="button" className="player-button" disabled={!playable || loading} onClick={() => stage && onSelect(stage)}>
                  {!playable ? (stage?.available ? (uncertain ? "결과 확인 필요" : `${formatDay(day - 1)} 제출 후 해금`) : "준비 중") : active ? "이어하기" : completed > 0 ? "다시 도전" : "업무 선택"}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
