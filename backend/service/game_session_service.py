import json
import random
import time

from sqlalchemy.orm import Session

from database.db import transaction
from dto.answer import AnswerResponse, Decision
from dto.game_session_response import GameSessionResponse, request_to_dict
from entity import GameSession, GameSessionRequest, PlayerAnswer, Stage
from entity.game_session import COMPLETED, IN_PROGRESS, READY_TO_FINISH
from repository.game_session_repository import (
    count_player_answers,
    find_game_request,
    find_open_game,
    find_owned_game,
    find_player_answer,
    list_active_questions,
    list_received_requests,
    save_game,
    save_player_answer,
)
from repository.stage_repository import find_stage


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
        existing = find_open_game(session, guest_id, stage_id)
        if existing is not None:
            return _game_state(session, existing, _now_ms()), False

        stage = find_stage(session, stage_id)
        if stage is None:
            raise GameSessionError(404, "STAGE_NOT_FOUND", "스테이지를 찾을 수 없습니다.")
        if not stage.is_available:
            raise GameSessionError(409, "STAGE_UNAVAILABLE", "공개되지 않은 스테이지입니다.")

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


def submit_answer(
    guest_id: int, game_id: int, request_id: str, decision: Decision,
) -> tuple[AnswerResponse, bool]:
    with transaction(write=True) as session:
        game = _require_owned_game(session, guest_id, game_id)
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
        elif decision != Decision(existing.action, existing.reason):
            raise GameSessionError(409, "ANSWER_ALREADY_SUBMITTED", "이미 제출한 판단은 변경할 수 없습니다.")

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
        requests = list_received_requests(session, game.id, received_count)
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
