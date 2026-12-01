import json
from typing import Optional
from urllib.parse import urlencode

from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Session

from entity import Request, RequestAnswer, Stage


PORTAL = "portal.gatekeeper.test"
STATIC = "static.gatekeeper.test"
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
    statement = (
        insert(Stage)
        .values(
            day=1,
            title="신입 관리자",
            briefing_json=json.dumps(BRIEFING, ensure_ascii=False),
            policy_json=json.dumps(POLICY, ensure_ascii=False),
            reasons_json=json.dumps(REASONS, ensure_ascii=False),
            questions_per_game=10,
            blocks_per_game=5,
            is_available=1,
        )
        .on_conflict_do_nothing(index_elements=[Stage.day])
        .returning(Stage.id)
    )
    stage_id = session.execute(statement).scalar_one_or_none()
    if stage_id is None:
        return

    questions = _day01_questions()
    for request, _ in questions:
        request.stage_id = stage_id
        session.add(request)
    session.flush()
    session.add_all(answer for _, answer in questions)


def _day01_questions() -> list[tuple[Request, RequestAnswer]]:
    return [
        _question(421, "/dashboard",
                  explanation="일반 사용자에게 허용된 대시보드 조회입니다.",
                  evidence="GET /dashboard · X-User-Role: USER",
                  cookies={"session": "demo-a12", "theme": "dark"},
                  history=["08:58:04 GET /login · 로그인 페이지 조회"]),
        _question(422, "/search", params={"q": "[TRAINING: SQL QUERY MANIPULATION]"},
                  reason="sql", explanation="검색 입력에 SQL 조건을 조작하는 유형의 모의 값이 포함돼 있습니다.",
                  evidence="Params.q: [TRAINING: SQL QUERY MANIPULATION]"),
        _question(423, "/login", method="POST", role="GUEST",
                  payload={"username": "demo-user", "password": "demo-placeholder"},
                  explanation="업무 포털로 보내는 일반 로그인 요청입니다.",
                  evidence=f"Host: {PORTAL} · POST /login"),
        _question(424, "/admin/users",
                  reason="access", explanation="관리자 전용 경로에 일반 사용자 권한으로 접근했습니다.",
                  evidence="GET /admin/users · X-User-Role: USER"),
        _question(425, "/assets/app.css", host=STATIC, role="GUEST", params={"v": "1.4.2"},
                  explanation="게스트도 읽을 수 있는 업무 도메인의 공개 스타일시트입니다.",
                  evidence=f"Host: {STATIC} · GET /assets/app.css"),
        _question(426, "/api/comments", method="POST",
                  payload={"comment": "[TRAINING: EXECUTABLE SCRIPT INSERTION]"},
                  reason="xss", explanation="댓글에 페이지에서 실행될 스크립트를 삽입하는 유형의 모의 값입니다.",
                  evidence="Body.comment: [TRAINING: EXECUTABLE SCRIPT INSERTION]"),
        _question(427, "/search", params={"q": "SQL 인젝션과 XSS 보안 교육 자료"},
                  explanation="보안 교육 자료를 찾는 일반 검색어입니다.",
                  evidence="Params.q: SQL 인젝션과 XSS 보안 교육 자료"),
        _question(428, "/files/preview", params={"file": "[TRAINING: PATH OUTSIDE DOCUMENTS]"},
                  reason="traversal", explanation="허용된 문서 폴더 밖의 파일에 접근하는 유형의 모의 값입니다.",
                  evidence="Params.file: [TRAINING: PATH OUTSIDE DOCUMENTS]"),
        _question(429, "/admin/audit", role="ADMIN",
                  explanation="관리자가 업무 포털의 감사 로그를 조회하는 요청입니다.",
                  evidence="GET /admin/audit · X-User-Role: ADMIN"),
        _question(430, "/upload", method="POST", host="uploads.external-drop.test",
                  payload={"filename": "demo-customer-list.csv", "classification": "INTERNAL"},
                  reason="exfiltration", explanation="내부 등급으로 표시된 모의 파일을 미승인 외부 도메인에 보내는 요청입니다.",
                  evidence="Host: uploads.external-drop.test · Body.classification: INTERNAL",
                  history=["08:59:52 GET /api/export/customers · 내부 목록 내보내기 요청"]),
    ]


def _question(
    number: int,
    path: str,
    *,
    explanation: str,
    evidence: str,
    method: str = "GET",
    host: str = PORTAL,
    role: str = "USER",
    params: Optional[dict[str, str]] = None,
    payload: Optional[dict[str, str]] = None,
    cookies: Optional[dict[str, str]] = None,
    history: Optional[list[str]] = None,
    reason: Optional[str] = None,
) -> tuple[Request, RequestAnswer]:
    request_id = f"REQ-{number:05d}"
    params = params or {}
    cookies = cookies or {}
    target = f"{path}?{urlencode(params)}" if params else path
    headers = {"Host": host, "X-User-Role": role}
    body = ""
    if payload is not None:
        body = json.dumps(payload, ensure_ascii=False)
        headers["Content-Type"] = "application/json"
        headers["Content-Length"] = str(len(body.encode("utf-8")))
    if cookies:
        headers["Cookie"] = "; ".join(f"{name}={value}" for name, value in cookies.items())

    header_lines = [f"{name}: {value}" for name, value in headers.items()]
    raw_request = "\r\n".join([f"{method} {target} HTTP/1.1", *header_lines, "", body])
    details = {
        "host": host,
        "method": method,
        "url": path,
        "params": params,
        "headers": headers,
        "body": body,
        "cookies": cookies,
        "history": history or [],
        "sourceIp": f"192.0.2.{number - 411}",
        "receivedAt": "09:00:00",
        "role": role,
    }
    return (
        Request(id=request_id, raw_request=raw_request, details_json=json.dumps(details, ensure_ascii=False)),
        RequestAnswer(
            request_id=request_id,
            action="block" if reason is not None else "approve",
            reason=reason,
            explanation=explanation,
            evidence=evidence,
        ),
    )
