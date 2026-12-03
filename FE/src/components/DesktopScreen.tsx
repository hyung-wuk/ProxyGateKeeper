import { useEffect, useRef, useState } from "react";
import type { DesktopAlarmsState } from "../hooks/useDesktopAlarms";
import { formatKoreanDate, formatKoreanTime } from "../utils/dateTime";
import DesktopStartMenu from "./DesktopStartMenu";
import DesktopClockPanel from "./DesktopClockPanel";
import "../styles/desktop.css";
import "../styles/desktop-panels.css";

type Props = { onOpenProgram: () => void; onShutdown: () => void; alarmState: DesktopAlarmsState };

export default function DesktopScreen({ onOpenProgram, onShutdown, alarmState }: Props) {
  const [now, setNow] = useState(() => new Date());
  const [panel, setPanel] = useState<"start" | "clock" | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const clockRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (panel === null) return;
    const trigger = panel === "start" ? startRef.current : clockRef.current;
    panelRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    function onOutside(event: PointerEvent) {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target) && !trigger?.contains(event.target)) setPanel(null);
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setPanel(null); trigger?.focus();
    }
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onEscape);
    return () => { document.removeEventListener("pointerdown", onOutside); document.removeEventListener("keydown", onEscape); };
  }, [panel]);

  return <section className="desktop-screen" aria-label="가상 데스크톱">
    <button className="desktop-shortcut" type="button" onClick={onOpenProgram} aria-label="프록시 게이트키퍼 관제 프로그램 실행">
      <span className="desktop-program-icon" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><rect x="1" y="1" width="62" height="62" rx="13" fill="#10223c" stroke="#466889" /><rect x="5" y="5" width="54" height="54" rx="10" fill="#18395f" /><path d="m32 14 12 5.5v12c0 9-5 14-12 18-7-4-12-9-12-18v-12L32 14Z" stroke="#d0dce9" strokeWidth="2" /><path d="m26 31 5 5 8-10" stroke="#d0dce9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg><span className="desktop-shortcut-badge">↗</span></span>
      <span className="desktop-program-name">PROXY :<br />GATEKEEPER</span>
    </button>

    {panel && <div ref={panelRef} id={`desktop-${panel}-panel`} className={`desktop-panel-shell is-${panel}`}>
      {panel === "start" ? <DesktopStartMenu onOpenProgram={onOpenProgram} onShutdown={onShutdown} /> : <DesktopClockPanel now={now} alarmState={alarmState} />}
    </div>}

    <div className="desktop-taskbar">
      <div className="desktop-taskbar-left">
        <button ref={startRef} type="button" className="desktop-start-button" aria-label="시작 메뉴" aria-haspopup="dialog" aria-expanded={panel === "start"} aria-controls={panel === "start" ? "desktop-start-panel" : undefined} onClick={() => setPanel((previous) => previous === "start" ? null : "start")}><span className="desktop-start-mark" aria-hidden="true"><i /><i /><i /><i /></span></button>
        <svg className="desktop-search-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" /></svg>
      </div>
      <div className="desktop-taskbar-right">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m3 15 4-7 4 7 5-10 4 3" /></svg>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3V9Z" /><path d="M17 8q5 4 0 8" /></svg>
        <button ref={clockRef} type="button" className="desktop-clock" aria-label="캘린더 및 알람 열기" aria-haspopup="dialog" aria-expanded={panel === "clock"} aria-controls={panel === "clock" ? "desktop-clock-panel" : undefined} onClick={() => setPanel((previous) => previous === "clock" ? null : "clock")}><time>{formatKoreanTime(now)}</time><span>{formatKoreanDate(now)}</span></button>
        <span className="desktop-taskbar-edge" aria-hidden="true" />
      </div>
    </div>
  </section>;
}
