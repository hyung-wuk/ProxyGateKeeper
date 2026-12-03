import type { DesktopAlarmsState } from "../hooks/useDesktopAlarms";
import { formatKoreanDate, formatKoreanTime } from "../utils/dateTime";

export default function DesktopAlarmNotice({ state }: { state: DesktopAlarmsState }) {
  const alarm = state.ringing[0];
  if (!alarm) return null;
  return <aside className="desktop-alarm-notice" role="alert" aria-label="알람 알림">
    <div><strong>알람</strong>{state.ringing.length > 1 && <span>{state.ringing.length}개</span>}</div>
    <time dateTime={new Date(alarm.at).toISOString()}>{formatKoreanTime(new Date(alarm.at))}</time>
    <span>{formatKoreanDate(new Date(alarm.at))}</span>
    <button type="button" onClick={state.dismissAlarm}>확인</button>
  </aside>;
}
