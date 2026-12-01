from typing import Optional

from sqlalchemy import CheckConstraint, ForeignKeyConstraint, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class PlayerAnswer(Base):
    __tablename__ = "player_answers"
    __table_args__ = (
        ForeignKeyConstraint(
            ["game_session_id", "request_id"],
            ["game_session_requests.game_session_id", "game_session_requests.request_id"],
        ),
        CheckConstraint(
            "(action = 'approve' AND reason IS NULL) OR "
            "(action = 'block' AND reason IS NOT NULL AND length(reason) > 0)"
        ),
    )

    game_session_id: Mapped[int] = mapped_column(Integer, primary_key=True)
    request_id: Mapped[str] = mapped_column(Text, primary_key=True)
    action: Mapped[str] = mapped_column(Text)
    reason: Mapped[Optional[str]] = mapped_column(Text)
    submitted_at_ms: Mapped[int] = mapped_column(Integer)
