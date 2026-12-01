from sqlalchemy import ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class GameResult(Base):
    __tablename__ = "game_results"

    game_session_id: Mapped[int] = mapped_column(ForeignKey("game_sessions.id"), primary_key=True)
    result_snapshot_json: Mapped[str] = mapped_column(Text)
