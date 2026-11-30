import { useAutoTyping } from "../hooks/useAutoTyping";
import "../styles/login.css";

type LoginScreenProps = {
  onLogin: () => void;
};

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const username = useAutoTyping("proxy5173");
  const password = useAutoTyping("demo-password", {
    enabled: username.isComplete,
    startDelay: 200,
  });
  const isReady = password.isComplete;

  return (
    <main className="login-screen">
      <section className="login-card" aria-labelledby="login-title">
        <h1 id="login-title">PROXY : GATEKEEPER</h1>
        <p>보안 관제 시뮬레이션</p>

        <label htmlFor="username">관리자 아이디</label>
        <input
          id="username"
          type="text"
          value={username.value}
          readOnly
        />

        <label htmlFor="password">비밀번호</label>
        <input
          id="password"
          type="password"
          value={password.value}
          readOnly
        />

        <button type="button" disabled={!isReady} onClick={onLogin}>
          로그인
        </button>
      </section>
    </main>
  );
}
