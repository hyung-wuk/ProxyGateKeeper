import { useState } from "react";
import type { DesktopAlarmsState } from "../hooks/useDesktopAlarms";
import { formatKoreanDate, formatKoreanTime } from "../utils/dateTime";
import { defaultAlarmFields, monthCells, moveMonth } from "../utils/desktopCalendar";

type Props = { now: Date; alarmState: DesktopAlarmsState };
export default function DesktopClockPanel({ now, alarmState }: Props) {
  const today = formatKoreanDate(now);
  const [initialAlarm] = useState(() => defaultAlarmFields(now));
  const [selectedDate, setSelectedDate] = useState(initialAlarm.date);
  const [month, setMonth] = useState(() => ({ year: Number(initialAlarm.date.slice(0, 4)), month: Number(initialAlarm.date.slice(5, 7)) }));
  const [time, setTime] = useState(initialAlarm.time);
  const [error, setError] = useState("");
  function selectDate(date: string) {
    setSelectedDate(date);
    if (date) setMonth({ year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) });
  }
  return <section className="desktop-clock-panel" role="dialog" aria-label="캘린더 및 알람">
    <div className="desktop-calendar-heading"><h2>{month.year}년 {month.month}월</h2><div><button type="button" onClick={() => {selectDate(today);}}>오늘</button><button type="button" aria-label="이전 달" onClick={() => setMonth(moveMonth(month.year, month.month, -1))}>‹</button><button type="button" aria-label="다음 달" onClick={() => setMonth(moveMonth(month.year, month.month, 1))}>›</button></div></div>
    <div className="desktop-calendar-grid">
      {["일", "월", "화", "수", "목", "금", "토"].map((day) => <span className="desktop-weekday" key={day}>{day}</span>)}
      {monthCells(month.year, month.month).map((cell) => <button type="button" className={`${cell.currentMonth ? "" : "is-other-month"} ${cell.date === today ? "is-today" : ""} ${cell.date === selectedDate ? "is-selected" : ""}`} aria-label={cell.date} aria-current={cell.date === today ? "date" : undefined} aria-pressed={cell.date === selectedDate} key={cell.date} onClick={() => selectDate(cell.date)}>{cell.day}</button>)}
    </div>
    <section className="desktop-alarms" aria-labelledby="desktop-alarms-title"><h2 id="desktop-alarms-title">알람</h2>
      <form onSubmit={(event) => { event.preventDefault(); setError(alarmState.addAlarm(selectedDate, time)); }}>
        <label>날짜<input type="date" value={selectedDate} required onChange={(event) => {const value = event.target.value;if(value)selectDate(value);}} /></label>
        <label>시간<input type="time" value={time} required onChange={(event) => setTime(event.target.value)} /></label>
        <button className="desktop-alarm-add" type="submit">추가</button>
      </form>
      {error && <p className="desktop-alarm-error" role="alert">{error}</p>}
      {alarmState.alarms.length === 0 ? <p className="desktop-alarms-empty">등록된 알람이 없습니다.</p> : <ul className="desktop-alarm-list">{alarmState.alarms.map((alarm) => <li key={alarm.id}><time dateTime={new Date(alarm.at).toISOString()}><strong>{formatKoreanTime(new Date(alarm.at))}</strong><span>{formatKoreanDate(new Date(alarm.at))}</span></time><span>{alarm.enabled ? "대기" : "완료"}</span><button type="button" aria-label={`${formatKoreanDate(new Date(alarm.at))} ${formatKoreanTime(new Date(alarm.at))} 알람 삭제`} onClick={() => alarmState.removeAlarm(alarm.id)}>×</button></li>)}</ul>}
    </section>
  </section>;
}
