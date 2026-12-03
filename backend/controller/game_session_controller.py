from flask import Blueprint, current_app, jsonify, request

from controller.guest_controller import GUEST_COOKIE
from dto.answer import Decision
from service.game_session_service import (
    GameSessionError, finish_game, get_game, get_game_history, get_game_result, start_game, submit_answer,
)
from service.guest_service import is_valid_csrf, resolve_guest_id


game_api = Blueprint("game_api", __name__, url_prefix="/api")
MAX_SQLITE_ID = (1 << 63) - 1


@game_api.after_request
def prevent_caching(response):
    response.headers["Cache-Control"] = "no-store"
    return response


@game_api.errorhandler(GameSessionError)
def handle_game_error(error):
    return jsonify(error={
        "code": error.code,
        "message": str(error),
        "fieldErrors": error.field_errors,
    }), error.status


@game_api.errorhandler(500)
def handle_internal_error(_error):
    return handle_game_error(GameSessionError(500, "INTERNAL_ERROR", "서버 오류가 발생했습니다."))


@game_api.post("/game-sessions")
def create_game_session():
    guest_id = _require_guest(csrf_required=True)
    body = _require_json_object()
    stage_id = body.get("stageId")
    if type(stage_id) is not int or not 0 < stage_id <= MAX_SQLITE_ID:
        raise GameSessionError(400, "VALIDATION_ERROR", "스테이지 ID를 확인해 주세요.", [
            {"field": "stageId", "message": "유효한 양의 정수를 보내 주세요."},
        ])

    game, created = start_game(guest_id, stage_id)
    return jsonify(data=game.to_dict()), 201 if created else 200


@game_api.get("/game-sessions")
def get_game_sessions():
    guest_id = _require_guest()
    games = get_game_history(guest_id)
    return jsonify(data={"gameSessions": [game.to_dict() for game in games]})


@game_api.get("/game-sessions/<int(signed=True):game_id>")
def get_game_session(game_id):
    guest_id = _require_guest()
    _require_game_id(game_id)
    return jsonify(data=get_game(guest_id, game_id).to_dict())


@game_api.post("/game-sessions/<int(signed=True):game_id>/answers")
def create_answer(game_id):
    guest_id = _require_guest(csrf_required=True)
    _require_game_id(game_id)
    body = _require_json_object()
    request_id = body.get("requestId")
    action = body.get("action")
    reason = body.get("reason")
    field_errors = []
    if not isinstance(request_id, str) or not request_id.strip():
        field_errors.append({"field": "requestId", "message": "요청 ID를 보내 주세요."})
    if action not in ("approve", "block"):
        field_errors.append({"field": "action", "message": "승인 또는 차단을 선택해 주세요."})
    if action == "approve" and ("reason" not in body or reason is not None):
        field_errors.append({"field": "reason", "message": "승인할 때는 null을 보내 주세요."})
    if action == "block" and (not isinstance(reason, str) or not reason.strip()):
        field_errors.append({"field": "reason", "message": "차단 사유를 선택해 주세요."})
    if field_errors:
        raise GameSessionError(400, "VALIDATION_ERROR", "입력값을 확인해 주세요.", field_errors)

    answer, created = submit_answer(guest_id, game_id, request_id, Decision(action, reason))
    return jsonify(data=answer.to_dict()), 201 if created else 200


@game_api.post("/game-sessions/<int(signed=True):game_id>/finish")
def finish_game_session(game_id):
    guest_id = _require_guest(csrf_required=True)
    _require_game_id(game_id)
    return jsonify(data=finish_game(guest_id, game_id).to_dict())


@game_api.get("/game-sessions/<int(signed=True):game_id>/result")
def get_game_session_result(game_id):
    guest_id = _require_guest()
    _require_game_id(game_id)
    return jsonify(data=get_game_result(guest_id, game_id).to_dict())


def _require_game_id(game_id):
    if not 0 < game_id <= MAX_SQLITE_ID:
        raise GameSessionError(404, "GAME_SESSION_NOT_FOUND", "게임을 찾을 수 없습니다.")


def _require_guest(*, csrf_required=False):
    token = request.cookies.get(GUEST_COOKIE)
    guest_id = resolve_guest_id(token)
    if guest_id is None:
        raise GameSessionError(401, "GUEST_SESSION_REQUIRED", "게스트 세션을 먼저 준비해 주세요.")
    if csrf_required and not is_valid_csrf(token, current_app.secret_key, request.headers.get("X-CSRF-Token")):
        raise GameSessionError(403, "CSRF_INVALID", "CSRF 토큰이 일치하지 않습니다.")
    return guest_id


def _require_json_object():
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        raise GameSessionError(400, "VALIDATION_ERROR", "JSON 객체를 보내 주세요.")
    return body
