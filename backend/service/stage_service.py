import json
from typing import Optional

from database.db import transaction
from dto.stage_response import StageResponse
from repository.game_session_repository import list_completed_days, list_open_game_ids
from repository.stage_repository import list_stages
from service.guest_service import resolve_guest_id


def get_stage_list(guest_token: Optional[str] = None) -> list[StageResponse]:
    guest_id = resolve_guest_id(guest_token)
    with transaction() as session:
        completed_days = set() if guest_id is None else list_completed_days(session, guest_id)
        active_games = {} if guest_id is None else list_open_game_ids(session, guest_id)
        return [
            StageResponse(
                id=stage.id,
                day=stage.day,
                title=stage.title,
                request_count=stage.questions_per_game,
                available=bool(stage.is_available),
                unlocked=is_stage_unlocked(stage.day, completed_days),
                completed=stage.day in completed_days,
                briefing=json.loads(stage.briefing_json),
                policy=json.loads(stage.policy_json),
                reasons=json.loads(stage.reasons_json),
                active_game_session_id=active_games.get(stage.id),
            )
            for stage in list_stages(session)
        ]


def is_stage_unlocked(day: int, completed_days: set[int]) -> bool:
    return day == 1 or day - 1 in completed_days
