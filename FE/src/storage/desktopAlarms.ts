export type DesktopAlarm = { id: string; at: number; enabled: boolean };
const KEY = "proxy-gatekeeper.desktop-alarms.v1";

export function readAlarms(): DesktopAlarm[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(value)) return [];
    return [...new Map(value.filter((item): item is DesktopAlarm => item && typeof item.id === "string" && item.id.length > 0 && Number.isFinite(item.at) && item.at > 0 && Number.isFinite(new Date(item.at).getTime()) && typeof item.enabled === "boolean").map((item) => [item.id, item])).values()];
  } catch { return []; }
}
export function writeAlarms(alarms: DesktopAlarm[]) {
  try { localStorage.setItem(KEY, JSON.stringify(alarms)); } catch { /* 현재 접속에서는 계속 동작합니다. */ }
}
export function dueAlarms(alarms: DesktopAlarm[], now: number) {
  return alarms.filter((alarm) => alarm.enabled && alarm.at <= now);
}
