from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Optional


@dataclass(frozen=True)
class GameSessionSummary:
    game_session_id: int
    stage_id: int
    day: int
    status: str
    started_at_ms: int
    completed_at_ms: Optional[int]

    def to_dict(self) -> dict:
        return {
            "gameSessionId": self.game_session_id,
            "stageId": self.stage_id,
            "day": self.day,
            "status": self.status,
            "startedAt": _utc_timestamp(self.started_at_ms),
            "completedAt": None if self.completed_at_ms is None else _utc_timestamp(self.completed_at_ms),
        }


def _utc_timestamp(timestamp_ms: int) -> str:
    timestamp = datetime.fromtimestamp(timestamp_ms / 1000, tz=timezone.utc)
    return timestamp.isoformat(timespec="milliseconds").replace("+00:00", "Z")
