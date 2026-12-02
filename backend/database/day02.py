from sqlalchemy.orm import Session

from .stage_seed import PORTAL, question, seed_stage


BRIEFING = [
    "HTTP 요청 15건을 검토하세요.",
    "검색어·본문의 입력 조건과 Content-Type을 확인하세요.",
    "보안 용어가 등장하면 입력이 쓰이는 문맥을 확인하세요.",
]
POLICY = [
    f"{PORTAL}의 검색, 댓글 및 작업 주문 요청을 점검하세요.",
    "GET /search의 q는 비어 있지 않은 문자열, GET /catalog의 limit은 1~50 사이 정수여야 합니다.",
    "POST /api/comments와 POST /api/orders는 application/json만 허용합니다.",
    "댓글에는 비어 있지 않은 comment가, 주문에는 1~20 사이의 정수 quantity가 필요합니다.",
    "TRAINING 표식이 검색 조건 조작이나 실행 스크립트 삽입을 나타내면 해당 사유로 차단하세요. 교육 문서의 제목이나 일반 설명은 허용합니다.",
]
REASONS = [
    {"id": "sql", "label": "SQL 인젝션 모의 패턴"},
    {"id": "xss", "label": "XSS · 스크립트 삽입 모의 패턴"},
    {"id": "invalid_data", "label": "입력값 · 요청 형식 위반"},
]


def seed_day02(session: Session) -> None:
    seed_stage(
        session,
        day=2,
        title="보안 관제 요원",
        briefing=BRIEFING,
        policy=POLICY,
        reasons=REASONS,
        total=15,
        blocks=8,
        questions=_questions(),
    )


def _questions():
    return [
        question(501, "/search", params={"q": "SQL 인젝션 대응 안내서"},
                 explanation="보안 교육 자료의 제목을 검색하는 정상 요청입니다.",
                 evidence="Params.q: SQL 인젝션 대응 안내서"),
        question(502, "/search", params={"q": "관제 교대 기록"},
                 explanation="검색 필수 필드 q가 비어 있지 않습니다.",
                 evidence="Params.q: 관제 교대 기록"),
        question(503, "/catalog", params={"limit": "1"},
                 explanation="목록의 최소 조회 수 1도 허용합니다.", evidence="Params.limit: 1"),
        question(504, "/catalog", params={"limit": "50"},
                 explanation="목록의 최대 조회 수 50도 허용합니다.", evidence="Params.limit: 50"),
        question(505, "/api/comments", method="POST", payload={"comment": "XSS 교육 자료 확인했습니다."},
                 explanation="스크립트 관련 용어가 들어간 일반 댓글입니다.",
                 evidence="Body.comment: XSS 교육 자료 확인했습니다."),
        question(506, "/api/comments", method="POST", payload={"comment": "교대 메모 확인"},
                 explanation="JSON 요청 형식과 필수 댓글 입력값을 충족했습니다.",
                 evidence="Content-Type: application/json · Body.comment: 교대 메모 확인"),
        question(507, "/api/orders", method="POST", payload={"quantity": 1},
                 explanation="정수 1은 주문할 수 있는 최소 수량입니다.", evidence="Body.quantity: 1"),
        question(508, "/api/orders", method="POST", payload={"quantity": 21}, reason="invalid_data",
                 explanation="주문 수량 21은 최대 수량 20을 초과합니다.", evidence="Body.quantity: 21"),
        question(509, "/search", params={"q": "[TRAINING: SQL QUERY MANIPULATION]"}, reason="sql",
                 explanation="모의 표식은 검색 조건을 조작하는 입력 유형을 뜻합니다.",
                 evidence="Params.q: [TRAINING: SQL QUERY MANIPULATION]"),
        question(510, "/api/comments", method="POST", payload={"comment": "[TRAINING: EXECUTABLE SCRIPT INSERTION]"},
                 reason="xss", explanation="댓글에 실행 스크립트를 삽입하는 유형의 모의 입력입니다.",
                 evidence="Body.comment: [TRAINING: EXECUTABLE SCRIPT INSERTION]"),
        question(511, "/search", params={"q": ""}, reason="invalid_data",
                 explanation="검색어 q가 비어 있습니다.", evidence="Params.q: 빈 문자열"),
        question(512, "/catalog", params={"limit": "51"}, reason="invalid_data",
                 explanation="조회 수가 허용되는 최대값 50을 초과했습니다.", evidence="Params.limit: 51"),
        question(513, "/api/orders", method="POST", payload={"quantity": "3"}, reason="invalid_data",
                 explanation="수량 필드는 JSON 정수여야 합니다.", evidence='Body.quantity: "3"'),
        question(514, "/api/comments", method="POST", payload={}, reason="invalid_data",
                 explanation="JSON 본문에 필수 필드 comment가 없습니다.", evidence="Body: {}"),
        question(515, "/api/comments", method="POST", content_type="text/plain",
                 payload={"comment": "업무 인수인계 완료"}, reason="invalid_data",
                 explanation="댓글 요청의 Content-Type은 application/json이어야 합니다.",
                 evidence="Content-Type: text/plain"),
    ]
