from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class Decision:
    action: str
    reason: Optional[str]

    def to_dict(self) -> dict:
        return {"action": self.action, "reason": self.reason}


@dataclass(frozen=True)
class AnswerResponse:
    request_id: str
    decision: Decision
    processed_count: int
    total: int

    def to_dict(self) -> dict:
        return {
            "accepted": True,
            "requestId": self.request_id,
            "decision": self.decision.to_dict(),
            "processedCount": self.processed_count,
            "total": self.total,
            "canFinish": self.processed_count == self.total,
        }
