from flask import Blueprint, current_app, jsonify, request

from dto.guest_session_response import GuestSessionResponse
from service.guest_service import GUEST_TTL_SECONDS, prepare_guest_session


GUEST_COOKIE = "gk_guest"
guest_api = Blueprint("guest_api", __name__, url_prefix="/api")


@guest_api.after_request
def prevent_caching(response):
    response.headers["Cache-Control"] = "no-store"
    return response


@guest_api.post("/guest-session")
def create_guest_session():
    if request.headers.get("Origin") != request.host_url.rstrip("/"):
        return jsonify(error={
            "code": "CSRF_INVALID",
            "message": "요청 출처가 일치하지 않습니다.",
            "fieldErrors": [],
        }), 403

    if not isinstance(request.get_json(silent=True), dict):
        return jsonify(error={
            "code": "VALIDATION_ERROR",
            "message": "JSON 객체를 보내 주세요.",
            "fieldErrors": [],
        }), 400

    session = prepare_guest_session(
        request.cookies.get(GUEST_COOKIE),
        current_app.secret_key,
    )
    body = GuestSessionResponse(csrf_token=session.csrf_token)
    response = jsonify(data=body.to_dict())
    if session.new_cookie_token is not None:
        response.set_cookie(
            GUEST_COOKIE,
            session.new_cookie_token,
            max_age=GUEST_TTL_SECONDS,
            secure=request.is_secure,
            httponly=True,
            samesite="Lax",
            path="/",
        )
    return response
