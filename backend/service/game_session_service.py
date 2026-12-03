import json
import random
import time
from typing import Optional

from sqlalchemy.orm import Session

from database.db import transaction
from dto.answer import AnswerResponse, Decision
from dto.game_result_response import GameResultResponse
from dto.game_session_response import GameSessionResponse, request_to_dict
from dto.game_session_summary import GameSessionSummary
from entity import GameResult, GameSession, GameSessionRequest, PlayerAnswer, Stage
from entity.game_session import COMPLETED, IN_PROGRESS, READY_TO_FINISH
from repository.game_session_repository import (
    count_player_answers,
    find_game_request,
    find_game_result,
    find_open_game,
    find_owned_game,
    find_player_answer,
    list_active_questions,
    list_completed_days,
    list_game_requests_with_answers,
    list_owned_game_summaries,
    save_game,
    save_game_result,
    save_player_answer,
)
from repository.stage_repository import find_stage
from service.stage_service import is_stage_unlocked


FIRST_REQUEST_DELAY_MS = 350
REQUEST_INTERVAL_MS = 2800


class GameSessionError(Exception):
    def __init__(self, status: int, code: str, message: str, field_errors=None):
        super().__init__(message)
        self.status = status
        self.code = code
        self.field_errors = [] if field_errors is None else field_errors


def start_game(guest_id: int, stage_id: int) -> tuple[GameSessionResponse, bool]:
    with transaction(write=True) as session:
        stage = find_stage(session, stage_id)
        if stage is None:
            raise GameSessionError(404, "STAGE_NOT_FOUND", "스테이지를 찾을 수 없습니다.")
        if not stage.is_available:
            raise GameSessionError(409, "STAGE_UNAVAILABLE", "공개되지 않은 스테이지입니다.")
        if not is_stage_unlocked(stage.day, list_completed_days(session, guest_id)):
            raise GameSessionError(409, "STAGE_LOCKED", "이전 DAY의 업무를 먼저 종료해 주세요.")

        existing = find_open_game(session, guest_id, stage_id)
        if existing is not None:
            return _game_state(session, existing, _now_ms()), False

        stage_snapshot = {
            "day": stage.day,
            "title": stage.title,
            "policy": json.loads(stage.policy_json),
            "reasons": json.loads(stage.reasons_json),
        }
        reason_codes = {reason["id"] for reason in stage_snapshot["reasons"]}
        questions = _sample_questions(session, stage, reason_codes)
        game = GameSession(
            guest_session_id=guest_id,
            stage_id=stage.id,
            status=IN_PROGRESS,
            stage_snapshot_json=json.dumps(stage_snapshot, ensure_ascii=False),
            total_requests=len(questions),
            started_at_ms=_now_ms(),
        )
        snapshots = [
            GameSessionRequest(
                request_id=request.id,
                sequence_no=sequence_no,
                raw_request_snapshot=request.raw_request,
                details_snapshot_json=request.details_json,
                answer_snapshot_json=json.dumps({
                    "action": answer.action,
                    "reason": answer.reason,
                    "explanation": answer.explanation,
                    "evidence": answer.evidence,
                }, ensure_ascii=False),
            )
            for sequence_no, (request, answer) in enumerate(questions, start=1)
        ]
        save_game(session, game, snapshots)
        return _game_state(session, game, game.started_at_ms), True


def get_game(guest_id: int, game_id: int) -> GameSessionResponse:
    with transaction() as session:
        game = _require_owned_game(session, guest_id, game_id)
        return _game_state(session, game, _now_ms())


def get_game_history(guest_id: int) -> list[GameSessionSummary]:
    with transaction() as session:
        return [GameSessionSummary(*row) for row in list_owned_game_summaries(session, guest_id)]


def finish_game(guest_id: int, game_id: int) -> GameResultResponse:
    with transaction(write=True) as session:
        game = _require_owned_game(session, guest_id, game_id)
        if game.status == COMPLETED:
            return _saved_result(session, game)
        if game.status != READY_TO_FINISH:
            raise GameSessionError(409, "GAME_NOT_READY", "모든 요청의 판단을 제출해 주세요.")

        submissions = list_game_requests_with_answers(session, game.id, game.total_requests)
        if len(submissions) != game.total_requests or any(answer is None for _, answer in submissions):
            raise GameSessionError(409, "GAME_NOT_READY", "모든 요청의 판단을 제출해 주세요.")

        snapshot = _score_game(submissions)
        save_game_result(session, GameResult(
            game_session_id=game.id,
            result_snapshot_json=json.dumps(snapshot, ensure_ascii=False),
        ))
        game.status = COMPLETED
        game.completed_at_ms = _now_ms()
        return GameResultResponse(game.id, game.status, snapshot)


def get_game_result(guest_id: int, game_id: int) -> GameResultResponse:
    with transaction() as session:
        game = _require_owned_game(session, guest_id, game_id)
        if game.status != COMPLETED:
            raise GameSessionError(409, "GAME_NOT_COMPLETED", "업무를 종료한 뒤 결과를 확인해 주세요.")
        return _saved_result(session, game)


def _saved_result(session: Session, game: GameSession) -> GameResultResponse:
    result = find_game_result(session, game.id)
    if result is None:
        raise GameSessionError(500, "INTERNAL_ERROR", "저장된 게임 결과를 불러올 수 없습니다.")
    return GameResultResponse(game.id, game.status, json.loads(result.result_snapshot_json))


def _score_game(submissions) -> dict:
    rows = [_score_request(request, answer) for request, answer in submissions]
    total = len(rows)
    correct = sum(row["classificationCorrect"] for row in rows)
    malicious = sum(row["expected"]["action"] == "block" for row in rows)
    blocked = sum(row["classificationCorrect"] and row["expected"]["action"] == "block" for row in rows)
    reason_correct = sum(row["reasonCorrect"] for row in rows)
    return {
        "total": total,
        "correct": correct,
        "accuracy": _percent(correct, total),
        "malicious": malicious,
        "approved": correct - blocked,
        "blocked": blocked,
        "reasonCorrect": reason_correct,
        "reasonAccuracy": _percent(reason_correct, malicious),
        "rows": rows,
    }


def _score_request(request: GameSessionRequest, answer: PlayerAnswer) -> dict:
    details = json.loads(request.details_snapshot_json)
    expected = json.loads(request.answer_snapshot_json)
    classification_correct = answer.action == expected["action"]
    malicious = expected["action"] == "block"
    reason_correct = malicious and classification_correct and answer.reason == expected["reason"]
    return {
        "id": request.request_id,
        "host": details["host"],
        "method": details["method"],
        "url": details["url"],
        "decision": Decision(answer.action, answer.reason).to_dict(),
        "expected": {key: expected[key] for key in ("action", "reason", "explanation", "evidence")},
        "classificationCorrect": classification_correct,
        "reasonCorrect": reason_correct,
        "correct": classification_correct and (not malicious or reason_correct),
    }


def _percent(count: int, total: int) -> Optional[int]:
    return (100 * count + total // 2) // total if total else None


def submit_answer(
    guest_id: int, game_id: int, request_id: str, decision: Decision,
) -> tuple[AnswerResponse, bool]:
    with transaction(write=True) as session:
        game = _require_owned_game(session, guest_id, game_id)
        if game.status == COMPLETED:
            raise GameSessionError(409, "GAME_ALREADY_COMPLETED", "이미 종료된 게임입니다.")
        if decision.action == "block":
            reasons = json.loads(game.stage_snapshot_json)["reasons"]
            if decision.reason not in {reason["id"] for reason in reasons}:
                raise GameSessionError(400, "VALIDATION_ERROR", "입력값을 확인해 주세요.", [
                    {"field": "reason", "message": "이 게임의 차단 사유를 선택해 주세요."},
                ])

        existing = find_player_answer(session, game_id, request_id)
        created = existing is None
        if created:
            _record_new_answer(session, game, request_id, decision)
        else:
            existing.action = decision.action
            existing.reason = decision.reason
            existing.submitted_at_ms = _now_ms()

        processed_count = count_player_answers(session, game_id)
        if created and processed_count == game.total_requests:
            game.status = READY_TO_FINISH
        return AnswerResponse(request_id, decision, processed_count, game.total_requests), created


def _record_new_answer(session: Session, game: GameSession, request_id: str, decision: Decision) -> None:
    assigned_request = find_game_request(session, game.id, request_id)
    if assigned_request is None:
        raise GameSessionError(404, "REQUEST_NOT_FOUND", "이 게임에 포함된 요청을 찾을 수 없습니다.")
    if game.status == COMPLETED:
        raise GameSessionError(409, "GAME_ALREADY_COMPLETED", "이미 종료된 게임입니다.")
    now_ms = _now_ms()
    if now_ms < _release_at_ms(game, assigned_request.sequence_no):
        raise GameSessionError(409, "REQUEST_NOT_RECEIVED", "아직 수신되지 않은 요청입니다.")

    save_player_answer(session, PlayerAnswer(
        game_session_id=game.id,
        request_id=request_id,
        action=decision.action,
        reason=decision.reason,
        submitted_at_ms=now_ms,
    ))


def _require_owned_game(session: Session, guest_id: int, game_id: int) -> GameSession:
    game = find_owned_game(session, guest_id, game_id)
    if game is None:
        raise GameSessionError(404, "GAME_SESSION_NOT_FOUND", "게임을 찾을 수 없습니다.")
    return game


def _sample_questions(session: Session, stage: Stage, reason_codes: set[str]):
    approvals = []
    blocks = []
    for request, answer in list_active_questions(session, stage.id):
        if answer is not None and answer.action == "approve":
            approvals.append((request, answer))
        elif answer is not None and answer.action == "block" and answer.reason in reason_codes:
            blocks.append((request, answer))
        else:
            raise GameSessionError(409, "STAGE_NOT_READY", "활성 문제에 유효한 정답이 없습니다.")

    approval_count = stage.questions_per_game - stage.blocks_per_game
    if len(approvals) < approval_count or len(blocks) < stage.blocks_per_game:
        raise GameSessionError(409, "STAGE_NOT_READY", "문제은행에 출제할 문제가 부족합니다.")
    questions = random.sample(approvals, approval_count) + random.sample(blocks, stage.blocks_per_game)
    random.shuffle(questions)
    return questions


def _game_state(session: Session, game: GameSession, now_ms: int) -> GameSessionResponse:
    first_release_at = _release_at_ms(game, 1)
    elapsed = now_ms - first_release_at
    received_count = min(game.total_requests, max(0, elapsed // REQUEST_INTERVAL_MS + 1))
    next_poll_after_ms = None
    requests = []
    if received_count:
        requests = list_game_requests_with_answers(session, game.id, received_count)
    if received_count < game.total_requests:
        next_poll_after_ms = _release_at_ms(game, received_count + 1) - now_ms

    stage = json.loads(game.stage_snapshot_json)
    return GameSessionResponse(
        game_session_id=game.id,
        stage_id=game.stage_id,
        day=stage["day"],
        status=game.status,
        total=game.total_requests,
        processed_count=count_player_answers(session, game.id),
        next_poll_after_ms=next_poll_after_ms,
        policy=stage["policy"],
        reasons=stage["reasons"],
        requests=[request_to_dict(request, answer) for request, answer in requests],
    )


def _release_at_ms(game: GameSession, sequence_no: int) -> int:
    return game.started_at_ms + FIRST_REQUEST_DELAY_MS + (sequence_no - 1) * REQUEST_INTERVAL_MS


def _now_ms() -> int:
    return time.time_ns() // 1_000_000
