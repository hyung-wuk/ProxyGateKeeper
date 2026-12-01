from flask import Blueprint, jsonify, request

from controller.guest_controller import GUEST_COOKIE
from service.stage_service import get_stage_list


stage_api = Blueprint("stage_api", __name__, url_prefix="/api")


@stage_api.get("/stages")
def get_stages():
    stages = get_stage_list(request.cookies.get(GUEST_COOKIE))
    response = jsonify(data={"stages": [stage.to_dict() for stage in stages]})
    response.headers["Cache-Control"] = "no-store"
    return response
