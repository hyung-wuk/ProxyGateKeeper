import { canPlayStage, formatDay } from "../utils/stageProgress";
import type { Stage } from "../types/stage";
import type { AttemptRecord } from "../types/progress";
import "../styles/player-home.css";
import "../styles/stage-home.css";

type Props = {
  stages: Stage[];
  attempts: AttemptRecord[];
  historyKnown: boolean;
  loading: boolean;
  error: string;
  warning: string;
  onSelect: (stage: Stage) => void;
  onDesktop: () => void;
  onDashboard: () => void;
  onRefresh: () => void;
};
const levels = ["기초", "초급", "중급", "고급"];

export default function StageHomeScreen({ stages, attempts, historyKnown, loading, error, warning, onSelect, onDesktop, onDashboard, onRefresh }: Props) {
  return (
    <main className="player-screen stage-home-screen">
      <div className="player-container">
        <header className="player-heading">
          <div>
            <button className="player-text-button stage-desktop-button" type="button" onClick={onDesktop} disabled={loading}>← 바탕화면</button>
            <h1>오늘의 관제 업무</h1>
          </div>
          <button className="player-button" type="button" onClick={onDashboard} disabled={loading}>내 결과 보기 <span aria-hidden="true">↗</span></button>
        </header>
        <div className="stage-home-summary">
          <span><strong>{stages.filter((item) => item.completed).length}</strong> / 4 DAY 완료</span>
          <span><strong>{historyKnown ? attempts.length : "—"}</strong>회 제출</span>
          <button className="player-text-button" type="button" onClick={onRefresh} disabled={loading}>{loading ? "불러오는 중…" : "진행 상황 새로고침"}</button>
        </div>
        {error && <p role="alert" className="player-notice">{error}</p>}
        {warning && <p role="status" className="player-notice">{warning}</p>}
        <div className="stage-grid" aria-busy={loading}>
          {[1, 2, 3, 4].map((day) => {
            const stage = stages.find((item) => item.day === day);
            const playable = stage !== undefined && canPlayStage(stage);
            const count = attempts.filter((item) => item.day === day).length;
            const active = playable && stage.activeGameSessionId !== null;
            const status = !stage?.available ? "준비 중" : !playable ? "잠김" : active ? "진행 중" : stage.completed ? "완료" : "시작 가능";
            return (
              <article className={`stage-card ${!playable ? "is-locked" : ""}`} key={day}>
                <div className="stage-card-top"><span className="stage-day">{formatDay(day)}</span><span className={`stage-badge ${stage?.completed ? "is-completed" : ""}`}>{status}</span></div>
                <div className="stage-difficulty" aria-label={`난이도 ${day}단계`}><span>{levels[day - 1]}</span><span aria-hidden="true">{[1, 2, 3, 4].map((level) => <i className={level <= day ? "is-filled" : ""} key={level} />)}</span></div>
                <h2>{stage?.title ?? "스테이지 준비 중"}</h2>
                <div className="stage-card-meta"><span>{stage ? `요청 ${stage.requestCount}건` : "요청 미정"}</span><span>{historyKnown ? count > 0 ? `${count}회 제출 완료` : "제출 기록 없음" : stage?.completed ? "제출 완료" : "제출 횟수 확인 불가"}</span></div>
                <button type="button" className="player-button" disabled={!playable || loading} onClick={() => stage && onSelect(stage)}>
                  {!playable ? (stage?.available ? `${formatDay(day - 1)} 제출 후 해금` : "준비 중") : active ? "이어하기" : stage.completed ? "다시 도전" : "업무 선택"}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
