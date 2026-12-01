from typing import Optional

from sqlalchemy import CheckConstraint, ForeignKey, Index, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class Request(Base):
    __tablename__ = "requests"
    __table_args__ = (
        CheckConstraint("is_active IN (0, 1)"),
        Index("ix_requests_stage_id_is_active", "stage_id", "is_active"),
    )

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    stage_id: Mapped[int] = mapped_column(ForeignKey("stages.id", ondelete="RESTRICT"))
    raw_request: Mapped[str] = mapped_column(Text)
    details_json: Mapped[str] = mapped_column(Text)
    is_active: Mapped[int] = mapped_column(Integer, server_default="1")


class RequestAnswer(Base):
    __tablename__ = "request_answers"
    __table_args__ = (
        CheckConstraint(
            "(action = 'approve' AND reason IS NULL) OR "
            "(action = 'block' AND reason IS NOT NULL AND length(reason) > 0)"
        ),
    )

    request_id: Mapped[str] = mapped_column(
        ForeignKey("requests.id", ondelete="RESTRICT"), primary_key=True,
    )
    action: Mapped[str] = mapped_column(Text)
    reason: Mapped[Optional[str]] = mapped_column(Text)
    explanation: Mapped[str] = mapped_column(Text)
    evidence: Mapped[str] = mapped_column(Text)
