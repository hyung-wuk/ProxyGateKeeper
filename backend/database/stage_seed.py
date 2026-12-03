import json
from typing import Optional, Union
from urllib.parse import urlencode

from sqlalchemy import select
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Session

from entity import Request, RequestAnswer, Stage


PORTAL = "portal.gatekeeper.test"
STATIC = "static.gatekeeper.test"


def seed_stage(
    session: Session,
    *,
    day: int,
    title: str,
    briefing: list[str],
    policy: list[str],
    reasons: list[dict[str, str]],
    total: int,
    blocks: int,
    questions: list[tuple[Request, RequestAnswer]],
) -> None:
    statement = (
        insert(Stage)
        .values(
            day=day,
            title=title,
            briefing_json=json.dumps(briefing, ensure_ascii=False),
            policy_json=json.dumps(policy, ensure_ascii=False),
            reasons_json=json.dumps(reasons, ensure_ascii=False),
            questions_per_game=total,
            blocks_per_game=blocks,
            is_available=1,
        )
        .on_conflict_do_nothing(index_elements=[Stage.day])
        .returning(Stage.id)
    )
    stage_id = session.execute(statement).scalar_one_or_none()
    if stage_id is None:
        stage_id = session.execute(select(Stage.id).where(Stage.day == day)).scalar_one()

    existing_ids = set(session.scalars(select(Request.id).where(Request.stage_id == stage_id)))
    new_questions = [(request, answer) for request, answer in questions if request.id not in existing_ids]
    for request, _ in new_questions:
        request.stage_id = stage_id
        session.add(request)
    session.flush()
    session.add_all(answer for _, answer in new_questions)


def question(
    number: int,
    path: str,
    *,
    explanation: str,
    evidence: str,
    method: str = "GET",
    host: str = PORTAL,
    role: str = "USER",
    params: Optional[dict[str, str]] = None,
    payload: Optional[dict[str, Union[str, int]]] = None,
    cookies: Optional[dict[str, str]] = None,
    history: Optional[list[str]] = None,
    reason: Optional[str] = None,
    content_type: str = "application/json",
) -> tuple[Request, RequestAnswer]:
    request_id = f"REQ-{number:05d}"
    params = params or {}
    cookies = cookies or {}
    target = f"{path}?{urlencode(params)}" if params else path
    headers = {"Host": host, "X-User-Role": role}
    body = ""
    if payload is not None:
        body = json.dumps(payload, ensure_ascii=False)
        headers["Content-Type"] = content_type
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
        "sourceIp": f"192.0.2.{(number - 412) % 254 + 1}",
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
