export function monthCells(year: number, month: number) {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, index - firstWeekday + 1));
    return { date: date.toISOString().slice(0, 10), day: date.getUTCDate(), currentMonth: date.getUTCMonth() === month - 1 };
  });
}

export function moveMonth(year: number, month: number, offset: number) {
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

export function alarmTimestamp(date: string, time: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const value = Date.parse(`${date}T${time}:00+09:00`);
  if (!Number.isFinite(value) || new Date(value + 9 * 60 * 60 * 1000).toISOString().slice(0, 10) !== date) return null;
  return value;
}

export function defaultAlarmFields(now: Date) {
  const korean = new Date(now.getTime() + 60_000 + 9 * 60 * 60 * 1000).toISOString();
  return { date: korean.slice(0, 10), time: korean.slice(11, 16) };
}
