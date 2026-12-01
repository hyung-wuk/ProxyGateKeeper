from sqlalchemy import CheckConstraint, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class Stage(Base):
    __tablename__ = "stages"
    __table_args__ = (
        CheckConstraint("day > 0"),
        CheckConstraint("questions_per_game > 0"),
        CheckConstraint("blocks_per_game BETWEEN 0 AND questions_per_game"),
        CheckConstraint("is_available IN (0, 1)"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    day: Mapped[int] = mapped_column(Integer, unique=True)
    title: Mapped[str] = mapped_column(Text)
    briefing_json: Mapped[str] = mapped_column(Text)
    policy_json: Mapped[str] = mapped_column(Text)
    reasons_json: Mapped[str] = mapped_column(Text)
    questions_per_game: Mapped[int] = mapped_column(Integer)
    blocks_per_game: Mapped[int] = mapped_column(Integer)
    is_available: Mapped[int] = mapped_column(Integer, server_default="0")
