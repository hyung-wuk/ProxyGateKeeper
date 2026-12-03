from sqlalchemy.orm import Session

from entity import Request, RequestAnswer

from .stage_seed import PORTAL, STATIC, question, seed_stage


BRIEFING = [
    "순차적으로 수신되는 HTTP 요청 10건을 검토하세요.",
    "보안 정책에 따라 승인 또는 차단을 결정하세요.",
    "차단할 때는 요청에 맞는 사유를 선택하세요.",
]
POLICY = [
    f"업무 도메인은 {PORTAL}와 {STATIC}입니다. 정상적인 조회·검색·로그인은 승인하세요.",
    "SQL 구문 조작, 스크립트 삽입, 상위 경로를 통한 시스템 파일 접근은 차단하세요.",
    "/admin 경로는 ADMIN 권한만 접근할 수 있습니다. 역할은 X-User-Role 헤더로 확인하세요.",
    "승인되지 않은 외부 도메인으로 내부 파일을 전송하는 요청은 차단하세요.",
    "보안 교육 문서의 제목·검색어는 문맥을 확인하세요. 모의 요청의 TRAINING 표시는 해당 입력 유형을 나타냅니다.",
]
REASONS = [
    {"id": "sql", "label": "SQL 인젝션"},
    {"id": "xss", "label": "XSS · 스크립트 삽입"},
    {"id": "traversal", "label": "경로 탐색 · 파일 접근"},
    {"id": "access", "label": "권한 위반"},
    {"id": "exfiltration", "label": "비인가 외부 전송"},
]


def seed_day01(session: Session) -> None:
    seed_stage(
        session,
        day=1,
        title="신입 관리자",
        briefing=BRIEFING,
        policy=POLICY,
        reasons=REASONS,
        total=10,
        blocks=5,
        questions=_day01_questions(),
    )


def _day01_questions() -> list[tuple[Request, RequestAnswer]]:
    return [
        question(421, "/dashboard",
                  explanation="일반 사용자에게 허용된 대시보드 조회입니다.",
                  evidence="GET /dashboard · X-User-Role: USER",
                  cookies={"session": "demo-a12", "theme": "dark"},
                  history=["08:58:04 GET /login · 로그인 페이지 조회"]),
        question(422, "/search", params={"q": "[TRAINING: SQL QUERY MANIPULATION]"},
                  reason="sql", explanation="검색 입력에 SQL 조건을 조작하는 유형의 모의 값이 포함돼 있습니다.",
                  evidence="Params.q: [TRAINING: SQL QUERY MANIPULATION]"),
        question(423, "/login", method="POST", role="GUEST",
                  payload={"username": "demo-user", "password": "demo-placeholder"},
                  explanation="업무 포털로 보내는 일반 로그인 요청입니다.",
                  evidence=f"Host: {PORTAL} · POST /login"),
        question(424, "/admin/users",
                  reason="access", explanation="관리자 전용 경로에 일반 사용자 권한으로 접근했습니다.",
                  evidence="GET /admin/users · X-User-Role: USER"),
        question(425, "/assets/app.css", host=STATIC, role="GUEST", params={"v": "1.4.2"},
                  explanation="게스트도 읽을 수 있는 업무 도메인의 공개 스타일시트입니다.",
                  evidence=f"Host: {STATIC} · GET /assets/app.css"),
        question(426, "/api/comments", method="POST",
                  payload={"comment": "[TRAINING: EXECUTABLE SCRIPT INSERTION]"},
                  reason="xss", explanation="댓글에 페이지에서 실행될 스크립트를 삽입하는 유형의 모의 값입니다.",
                  evidence="Body.comment: [TRAINING: EXECUTABLE SCRIPT INSERTION]"),
        question(427, "/search", params={"q": "SQL 인젝션과 XSS 보안 교육 자료"},
                  explanation="보안 교육 자료를 찾는 일반 검색어입니다.",
                  evidence="Params.q: SQL 인젝션과 XSS 보안 교육 자료"),
        question(428, "/files/preview", params={"file": "[TRAINING: PATH OUTSIDE DOCUMENTS]"},
                  reason="traversal", explanation="허용된 문서 폴더 밖의 파일에 접근하는 유형의 모의 값입니다.",
                  evidence="Params.file: [TRAINING: PATH OUTSIDE DOCUMENTS]"),
        question(429, "/admin/audit", role="ADMIN",
                  explanation="관리자가 업무 포털의 감사 로그를 조회하는 요청입니다.",
                  evidence="GET /admin/audit · X-User-Role: ADMIN"),
        question(430, "/upload", method="POST", host="uploads.external-drop.test",
                  payload={"filename": "demo-customer-list.csv", "classification": "INTERNAL"},
                  reason="exfiltration", explanation="내부 등급으로 표시된 모의 파일을 미승인 외부 도메인에 보내는 요청입니다.",
                  evidence="Host: uploads.external-drop.test · Body.classification: INTERNAL",
                  history=["08:59:52 GET /api/export/customers · 내부 목록 내보내기 요청"]),
        question(431, "/admin/policies", role="ADMIN",
                  explanation="관리자 역할로 관제 정책을 조회할 수 있습니다.",
                  evidence="GET /admin/policies · X-User-Role: ADMIN"),
        question(432, "/assets/help.svg", host=STATIC, role="GUEST",
                  explanation="업무 도메인의 공개 도움말 이미지입니다.",
                  evidence=f"Host: {STATIC} · GET /assets/help.svg"),
        question(433, "/search", params={"q": "스크립트 삽입 탐지 매뉴얼"},
                  explanation="보안 교육 문서 이름을 검색하는 정상 요청입니다.",
                  evidence="Params.q: 스크립트 삽입 탐지 매뉴얼"),
        question(434, "/files/preview", params={"file": "documents/shift-guide.pdf"},
                  explanation="업무 문서 폴더 안의 교대 안내서를 조회합니다.",
                  evidence="Params.file: documents/shift-guide.pdf"),
        question(435, "/dashboard", role="ADMIN", params={"tab": "alerts"},
                  explanation="관리자가 업무 포털의 대시보드 알림 탭을 조회합니다.",
                  evidence="GET /dashboard · Params.tab: alerts"),
        question(436, "/admin/policies", role="GUEST", reason="access",
                  explanation="게스트는 관리자 전용 관제 정책 경로에 접근할 수 없습니다.",
                  evidence="GET /admin/policies · X-User-Role: GUEST"),
        question(437, "/search", params={"q": "[TRAINING: SQL QUERY MANIPULATION] 경보 기록"}, reason="sql",
                  explanation="일반 검색 문구와 함께 검색 조건 조작의 모의 표식이 포함돼 있습니다.",
                  evidence="Params.q: [TRAINING: SQL QUERY MANIPULATION]"),
        question(438, "/api/comments", method="POST",
                  payload={"comment": "교대 메모 [TRAINING: EXECUTABLE SCRIPT INSERTION]"}, reason="xss",
                  explanation="댓글 뒤에 실행 스크립트 삽입을 나타내는 모의 표식이 붙어 있습니다.",
                  evidence="Body.comment: [TRAINING: EXECUTABLE SCRIPT INSERTION]"),
        question(439, "/files/preview", role="ADMIN",
                  params={"file": "[TRAINING: PATH OUTSIDE DOCUMENTS]"}, reason="traversal",
                  explanation="관리자 역할이어도 허용 문서 폴더 밖 접근은 차단합니다.",
                  evidence="Params.file: [TRAINING: PATH OUTSIDE DOCUMENTS]"),
        question(440, "/upload", method="POST", host="partner-files.example.test", role="ADMIN",
                  payload={"filename": "audit-draft.csv", "classification": "INTERNAL"}, reason="exfiltration",
                  history=["08:58:30 GET /admin/audit · 감사 자료 열람"],
                  explanation="내부 감사 자료를 승인되지 않은 외부 호스트로 전송하려 합니다.",
                  evidence="Host: partner-files.example.test · Body.classification: INTERNAL"),
    ]
