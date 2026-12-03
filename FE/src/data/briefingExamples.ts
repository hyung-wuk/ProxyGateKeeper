export type BriefingExample = {
  reason: string;
  tab: string;
  method: string;
  url: string;
  lines: string[];
  highlight: number[];
  rule: string;
};

// 브리핑 전용 학습 예시입니다. 실제 게임의 요청·정답 데이터와 분리합니다.
export const briefingExamples: Record<number, BriefingExample[]> = {
  2: [
    { reason: "invalid_data", tab: "입력값", method: "GET", url: "/catalog", lines: ['Params: { "limit": "75" }'], highlight: [0], rule: "limit은 1~50 사이 정수만 허용합니다. 75는 범위를 초과합니다." },
    { reason: "sql", tab: "SQL", method: "GET", url: "/search", lines: ['Params.q: [TRAINING: SQL QUERY MANIPULATION]'], highlight: [0], rule: "검색 조건을 조작하는 모의 입력이므로 SQL 사유로 차단합니다." },
    { reason: "xss", tab: "XSS", method: "POST", url: "/api/comments", lines: ['Content-Type: application/json', 'Body.comment: [TRAINING: EXECUTABLE SCRIPT INSERTION]'], highlight: [1], rule: "실행 스크립트 삽입을 나타내는 모의 입력이므로 XSS 사유로 차단합니다." },
  ],
  3: [
    { reason: "access", tab: "역할·인증", method: "GET", url: "/api/shift/records", lines: ['X-User-Role: OPERATOR', 'History: 08:59 인증 만료', 'History: 직전 1분 요청 4건'], highlight: [1], rule: "OPERATOR여도 최근 인증이 완료 상태가 아니면 차단합니다." },
    { reason: "rate_limit", tab: "요청 횟수", method: "GET", url: "/status", lines: ['X-User-Role: GUEST', 'History: 직전 1분 요청 60건', '현재 요청 포함: 61건'], highlight: [1, 2], rule: "공개 경로도 현재 요청까지 포함해 60회를 넘으면 차단합니다." },
    { reason: "history_required", tab: "결재·검수", method: "POST", url: "/api/export", lines: ['X-User-Role: SUPERVISOR', 'Body.jobId: EX-90', 'History: 08:55 EX-90 결재 승인', 'History: 08:59 EX-90 결재 취소', 'History: 직전 1분 요청 5건'], highlight: [3], rule: "같은 작업의 최신 결재가 취소 상태이므로 과거 승인 기록이 있어도 차단합니다." },
  ],
  4: [
    { reason: "access", tab: "권한", method: "PATCH", url: "/api/incidents", lines: ['X-User-Role: OPERATOR', 'Content-Type: application/json', 'Body: { "ticket": "INC-90", "severity": "UNKNOWN" }', 'History: 08:59 업무 배정 INC-90', 'History: 직전 1분 요청 2건'], highlight: [0, 2], rule: "ADMIN 전용 요청입니다. 입력값도 틀렸지만 우선순위에 따라 권한 위반을 선택합니다." },
    { reason: "invalid_data", tab: "입력값", method: "PATCH", url: "/api/incidents", lines: ['X-User-Role: ADMIN', 'Content-Type: application/json', 'Body: { "ticket": "INC-90", "severity": "URGENT" }', 'History: 08:59 업무 배정 INC-90', 'History: 직전 1분 요청 2건'], highlight: [2], rule: "severity는 LOW·HIGH·CRITICAL만 허용합니다. URGENT는 허용 값이 아닙니다." },
    { reason: "history_required", tab: "승인 기록", method: "POST", url: "/api/transfers", lines: ['Host: archive.gatekeeper.test', 'X-User-Role: SUPERVISOR', 'Content-Type: application/json', 'Body: { "batchId": "TX-90", "classification": "INTERNAL" }', 'History: 08:59 TX-91 전송 승인', 'History: 직전 1분 요청 2건'], highlight: [3, 4], rule: "현재 배치 TX-90에 대한 승인이 없습니다. 다른 배치의 승인으로 전송할 수 없습니다." },
    { reason: "exfiltration", tab: "외부 전송", method: "POST", url: "/api/transfers", lines: ['Host: outbound.example.test', 'X-User-Role: SUPERVISOR', 'Content-Type: application/json', 'Body: { "batchId": "TX-90", "classification": "INTERNAL" }', 'History: 08:59 TX-90 전송 승인', 'History: 직전 1분 요청 2건'], highlight: [0, 3], rule: "승인된 작업이어도 INTERNAL 자료는 archive.gatekeeper.test에만 보낼 수 있습니다." },
    { reason: "sql", tab: "SQL", method: "GET", url: "/search", lines: ['Params.q: [TRAINING: SQL QUERY MANIPULATION]', 'History: 직전 1분 요청 2건'], highlight: [0], rule: "검색 조건을 조작하는 모의 입력은 SQL 사유로 차단합니다." },
    { reason: "xss", tab: "XSS", method: "POST", url: "/api/comments", lines: ['Content-Type: application/json', 'Body.comment: [TRAINING: EXECUTABLE SCRIPT INSERTION]', 'History: 직전 1분 요청 2건'], highlight: [1], rule: "일반 교육 용어와 달리 실행 스크립트 삽입 모의 입력은 차단합니다." },
    { reason: "traversal", tab: "경로 탐색", method: "GET", url: "/files/preview", lines: ['Params.file: ../../system/private.txt', 'History: 직전 1분 요청 2건'], highlight: [0], rule: "상위 경로로 문서 폴더를 벗어나 시스템 파일에 접근하므로 차단합니다." },
    { reason: "rate_limit", tab: "요청 횟수", method: "GET", url: "/status", lines: ['X-User-Role: GUEST', 'History: 직전 1분 요청 60건', '현재 요청 포함: 61건'], highlight: [1, 2], rule: "다른 위반이 없어도 현재 요청을 포함해 60회를 초과하면 차단합니다." },
  ],
};
