import { useState } from "react";
import { useAutoTyping } from "../hooks/useAutoTyping";
import { formatKoreanDate } from "../utils/dateTime";
import "../styles/login.css";
import { prepareGuestSession } from "../api/guest";

type AuthScreenProps = {
  onConfirm: () => Promise<void>;
};

export default function AuthScreen({ onConfirm }: AuthScreenProps) {
  // 입력 도중 자정이 지나도 이번 화면의 인증키는 바뀌지 않습니다.
  const [authKey] = useState(() =>
    formatKoreanDate(new Date()).replaceAll("-", ""),
  );
  const authentication = useAutoTyping(authKey, { interval: 100 });
  const [isConnecting, setIsConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleConfirm() {
    if (!authentication.isComplete || isConnecting) return;

    setIsConnecting(true);
    setErrorMessage("");

    try {
      await prepareGuestSession();
      await onConfirm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "서버에 연결하지 못했습니다. 다시 시도해 주세요.",
      );
    } finally {
      setIsConnecting(false);
    }
  }

  return (
    <main className="login-screen">
      <section className="login-card" aria-labelledby="auth-title">
        <h1 id="auth-title">이중 인증</h1>
        <p>자동으로 입력된 인증키를 확인하세요.</p>

        <label htmlFor="auth-key">인증키 · {authKey.length}자리</label>
        <input
          id="auth-key"
          type="text"
          value={authentication.value}
          readOnly
        />

        <button
          type="button"
          disabled={!authentication.isComplete || isConnecting}
          aria-busy={isConnecting}
          onClick={handleConfirm}
        >
          {isConnecting ? "연결 중…" : "확인"}
        </button>

        {errorMessage && <p role="alert">{errorMessage}</p>}
      </section>
    </main>
  );
}
