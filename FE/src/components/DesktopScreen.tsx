import { useEffect, useState } from 'react';
import { formatKoreanDate, formatKoreanTime } from '../utils/dateTime';
import '../styles/desktop.css';

type DesktopScreenProps = {
  onOpenProgram: () => void;
  disabled?: boolean;
};

export default function DesktopScreen({ onOpenProgram, disabled = false }: DesktopScreenProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="desktop-screen" aria-label="가상 데스크톱">
      <button
        className="desktop-shortcut"
        type="button"
        onClick={onOpenProgram}
        disabled={disabled}
        aria-label="프록시 게이트키퍼 관제 프로그램 실행"
      >
        <span className="desktop-program-icon" aria-hidden="true">
          <svg viewBox="0 0 64 64" fill="none">
            <rect x="1" y="1" width="62" height="62" rx="13" fill="#10223c" stroke="#466889" />
            <rect x="5" y="5" width="54" height="54" rx="10" fill="#18395f" />
            <path d="m32 14 12 5.5v12c0 9-5 14-12 18-7-4-12-9-12-18v-12L32 14Z" stroke="#d0dce9" strokeWidth="2" />
            <path d="m26 31 5 5 8-10" stroke="#d0dce9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="desktop-shortcut-badge">↗</span>
        </span>
        <span className="desktop-program-name">PROXY :<br />GATEKEEPER</span>
      </button>

      {/* 영상 속 작업 표시줄의 위치에 맞춘 표시 영역입니다. */}
      <div className="desktop-taskbar" aria-hidden="true">
        <div className="desktop-taskbar-left">
          <span className="desktop-start-mark"><i /><i /><i /><i /></span>
          <svg className="desktop-search-mark" viewBox="0 0 24 24" fill="none">
            <circle cx="10" cy="10" r="6.5" />
            <path d="m15 15 6 6" />
          </svg>
        </div>
        <div className="desktop-taskbar-right">
          <svg viewBox="0 0 24 24" fill="none"><path d="m3 15 4-7 4 7 5-10 4 3" /></svg>
          <svg viewBox="0 0 24 24" fill="none"><path d="M3 9h4l6-5v16l-6-5H3V9Z" /><path d="M17 8q5 4 0 8" /></svg>
          <span className="desktop-clock">
            {formatKoreanTime(now)}
            <span>{formatKoreanDate(now)}</span>
          </span>
          <span className="desktop-taskbar-edge" />
        </div>
      </div>
    </section>
  );
}
