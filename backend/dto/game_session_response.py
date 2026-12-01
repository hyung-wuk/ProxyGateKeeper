import json
from dataclasses import dataclass
from typing import Optional

from dto.answer import Decision
from entity import GameSessionRequest, PlayerAnswer


REQUEST_DETAIL_FIELDS = (
    "host", "method", "url", "params", "headers", "body",
    "cookies", "history", "sourceIp", "receivedAt", "role",
)


def request_to_dict(request: GameSessionRequest, answer: Optional[PlayerAnswer]) -> dict:
    details = json.loads(request.details_snapshot_json)
    return {
        **{field: details[field] for field in REQUEST_DETAIL_FIELDS},
        "id": request.request_id,
        "sequenceNo": request.sequence_no,
        "rawRequest": request.raw_request_snapshot,
        "decision": None if answer is None else Decision(answer.action, answer.reason).to_dict(),
    }


@dataclass(frozen=True)
class GameSessionResponse:
    game_session_id: int
    stage_id: int
    day: int
    status: str
    total: int
    processed_count: int
    next_poll_after_ms: Optional[int]
    policy: list[str]
    reasons: list[dict[str, str]]
    requests: list[dict]

    def to_dict(self) -> dict:
        return {
            "gameSessionId": self.game_session_id,
            "stageId": self.stage_id,
            "day": self.day,
            "status": self.status,
            "total": self.total,
            "receivedCount": len(self.requests),
            "processedCount": self.processed_count,
            "nextPollAfterMs": self.next_poll_after_ms,
            "policy": self.policy,
            "reasons": self.reasons,
            "requests": self.requests,
        }
