from typing import Optional

from sqlalchemy import select

from database.db import get_session
from entity import GuestSession


def find_active_guest_id(token_hash: str, now_ms: int) -> Optional[int]:
    statement = select(GuestSession.id).where(
        GuestSession.token_hash == token_hash,
        GuestSession.expires_at_ms > now_ms,
    )
    return get_session().execute(statement).scalar_one_or_none()


def create_guest(token_hash: str, created_at_ms: int, expires_at_ms: int) -> None:
    session = get_session()
    session.add(GuestSession(
        token_hash=token_hash,
        created_at_ms=created_at_ms,
        expires_at_ms=expires_at_ms,
    ))
    session.commit()
