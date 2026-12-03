import "../styles/session-restore.css";

type Props = { error: string; onLogin: () => void; onRetry: () => void };

export default function SessionRestoreScreen({ error, onLogin, onRetry }: Props) {
  return <main className="session-restore-screen"><section className="session-restore-card" aria-busy={!error}>
    <span className={`session-restore-mark ${error ? "has-error" : ""}`} aria-hidden="true">↻</span>
    <h1>{error ? "연결을 확인해 주세요" : "스테이지를 준비하고 있습니다"}</h1>
    <p role={error ? "alert" : "status"}>{error || "게스트 세션과 저장된 결과를 확인하고 있습니다."}</p>
    {error && <div><button type="button" onClick={onRetry}>다시 연결</button><button type="button" onClick={onLogin}>로그인 화면으로</button></div>}
  </section></main>;
}
