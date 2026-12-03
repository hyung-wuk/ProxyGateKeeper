const KEY = "proxy-gatekeeper.guest-return.v1";

// 로그인 연출을 마쳤다는 표시입니다. 인증 정보는 저장하지 않습니다.
// 복귀할 때도 실제 쿠키와 CSRF 토큰은 서버에서 다시 준비합니다.
export function hasGuestReturn(): boolean {
  try {
    const marker = localStorage.getItem(KEY);
    return marker === "ready" || (marker === null && localStorage.getItem("proxy-gatekeeper.attempts.v1") !== null);
  }
  catch { return false; }
}
export function rememberGuestReturn(): void {
  try { localStorage.setItem(KEY, "ready"); } catch { /* 저장이 차단되면 다음 접속에서 인증 연출을 거칩니다. */ }
}
export function clearGuestReturn(): void {
  try { localStorage.setItem(KEY, "manual"); } catch { /* 현재 화면 이동은 계속할 수 있습니다. */ }
}
