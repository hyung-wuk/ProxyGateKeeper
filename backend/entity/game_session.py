from typing import Optional

from sqlalchemy import CheckConstraint, ForeignKey, Index, Integer, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


IN_PROGRESS = "IN_PROGRESS"
READY_TO_FINISH = "READY_TO_FINISH"
COMPLETED = "COMPLETED"
OPEN_GAME_STATUSES = (IN_PROGRESS, READY_TO_FINISH)


class GameSession(Base):
    __tablename__ = "game_sessions"
    __table_args__ = (
        CheckConstraint(
            "(status IN ('IN_PROGRESS', 'READY_TO_FINISH') AND completed_at_ms IS NULL) OR "
            "(status = 'COMPLETED' AND completed_at_ms IS NOT NULL)"
        ),
        CheckConstraint("total_requests > 0"),
        Index(
            "uq_open_game_per_guest_stage", "guest_session_id", "stage_id",
            unique=True, sqlite_where=text("status IN ('IN_PROGRESS', 'READY_TO_FINISH')"),
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    guest_session_id: Mapped[int] = mapped_column(ForeignKey("guest_sessions.id", ondelete="RESTRICT"))
    stage_id: Mapped[int] = mapped_column(ForeignKey("stages.id", ondelete="RESTRICT"))
    status: Mapped[str] = mapped_column(Text)
    stage_snapshot_json: Mapped[str] = mapped_column(Text)
    total_requests: Mapped[int] = mapped_column(Integer)
    started_at_ms: Mapped[int] = mapped_column(Integer)
    completed_at_ms: Mapped[Optional[int]] = mapped_column(Integer)


class GameSessionRequest(Base):
    __tablename__ = "game_session_requests"
    __table_args__ = (
        UniqueConstraint("game_session_id", "sequence_no"),
        CheckConstraint("sequence_no > 0"),
    )

    game_session_id: Mapped[int] = mapped_column(ForeignKey("game_sessions.id"), primary_key=True)
    request_id: Mapped[str] = mapped_column(ForeignKey("requests.id", ondelete="RESTRICT"), primary_key=True)
    sequence_no: Mapped[int] = mapped_column(Integer)
    raw_request_snapshot: Mapped[str] = mapped_column(Text)
    details_snapshot_json: Mapped[str] = mapped_column(Text)
    answer_snapshot_json: Mapped[str] = mapped_column(Text)
