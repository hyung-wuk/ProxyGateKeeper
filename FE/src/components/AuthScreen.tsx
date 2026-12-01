import { useState } from "react";
import { useAutoTyping } from "../hooks/useAutoTyping";
import { formatKoreanDate } from "../utils/dateTime";
import "../styles/login.css";

type AuthScreenProps = {
  onConfirm: () => void;
};

export default function AuthScreen({ onConfirm }: AuthScreenProps) {
  // 입력 도중 자정이 지나도 이번 화면의 인증키는 바뀌지 않습니다.
  const [authKey] = useState(() =>
    formatKoreanDate(new Date()).replaceAll("-", ""),
  );
  const authentication = useAutoTyping(authKey, { interval: 100 });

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
          disabled={!authentication.isComplete}
          onClick={onConfirm}
        >
          확인
        </button>
      </section>
    </main>
  );
}
