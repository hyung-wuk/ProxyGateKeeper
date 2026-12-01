from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class StageResponse:
    id: int
    day: int
    title: str
    request_count: int
    available: bool
    briefing: list[str]
    policy: list[str]
    reasons: list[dict[str, str]]
    active_game_session_id: Optional[int] = None

    def to_dict(self):
        return {
            "id": self.id,
            "day": self.day,
            "title": self.title,
            "requestCount": self.request_count,
            "available": self.available,
            "briefing": self.briefing,
            "policy": self.policy,
            "reasons": self.reasons,
            "activeGameSessionId": self.active_game_session_id,
        }
