export const mockStage = {
  id: 1,
  day: 1,
  title: "신입 관리자",
  requestCount: 10,

  briefing: [
    "총 10건의 HTTP 요청을 검토하세요.",
    "보안 정책에 따라 승인 또는 차단을 결정하세요.",
    "차단할 때는 적절한 사유를 선택하세요.",
  ],

  policy: [
    "업무 도메인의 정상적인 조회·검색·로그인은 승인하세요.",
    "SQL 조작, 스크립트 삽입, 시스템 파일 접근은 차단하세요.",
    "/admin 경로는 ADMIN 권한만 접근할 수 있습니다.",
    "승인되지 않은 외부 도메인으로 내부 파일을 전송하면 차단하세요.",
  ],

  reasons: [
    { id: "sql", label: "SQL 인젝션" },
    { id: "xss", label: "XSS · 스크립트 삽입" },
    { id: "traversal", label: "경로 탐색 · 파일 접근" },
    { id: "access", label: "권한 위반" },
    { id: "exfiltration", label: "비인가 외부 전송" },
  ],
};
