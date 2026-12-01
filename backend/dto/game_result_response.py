from dataclasses import dataclass


@dataclass(frozen=True)
class GameResultResponse:
    game_session_id: int
    status: str
    snapshot: dict

    def to_dict(self) -> dict:
        return {
            **self.snapshot,
            "gameSessionId": self.game_session_id,
            "status": self.status,
        }
