import { useEffect, useRef, useState } from "react";
import { playSound } from "../audio/sounds";
import { alarmTimestamp } from "../utils/desktopCalendar";
import { dueAlarms, readAlarms, writeAlarms, type DesktopAlarm } from "../storage/desktopAlarms";

export function useDesktopAlarms(active = true) {
  const [alarms, setAlarms] = useState(readAlarms);
  const [ringing, setRinging] = useState<DesktopAlarm[]>([]);
  const alarmsRef = useRef(alarms);

  useEffect(() => { alarmsRef.current = alarms; writeAlarms(alarms); }, [alarms]);
  useEffect(() => {
    if (!active) return;
    function check() {
      const due = dueAlarms(alarmsRef.current, Date.now());
      if (due.length === 0) return;
      const ids = new Set(due.map((alarm) => alarm.id));
      const updated = alarmsRef.current.map((alarm) => ids.has(alarm.id) ? { ...alarm, enabled: false } : alarm);
      alarmsRef.current = updated;
      setAlarms(updated);
      setRinging((previous) => [...previous, ...due]);
      playSound("alarm");
    }
    const timer = window.setInterval(check, 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  function addAlarm(date: string, time: string): string {
    const at = alarmTimestamp(date, time);
    if (at === null) return "날짜와 시간을 확인해 주세요.";
    if (at <= Date.now()) return "현재 시각 이후로 설정해 주세요.";
    if (alarmsRef.current.some((alarm) => alarm.enabled && alarm.at === at)) return "같은 시간에 등록된 알람이 있습니다.";
    const updated = [...alarmsRef.current, { id: crypto.randomUUID(), at, enabled: true }].sort((a, b) => a.at - b.at);
    alarmsRef.current = updated;
    setAlarms(updated);
    return "";
  }
  function removeAlarm(id: string) {
    const updated = alarmsRef.current.filter((alarm) => alarm.id !== id);
    alarmsRef.current = updated;
    setAlarms(updated);
    setRinging((previous) => previous.filter((alarm) => alarm.id !== id));
  }
  function dismissAlarm() { setRinging((previous) => previous.slice(1)); }
  return { alarms, ringing, addAlarm, removeAlarm, dismissAlarm };
}
export type DesktopAlarmsState = ReturnType<typeof useDesktopAlarms>;
