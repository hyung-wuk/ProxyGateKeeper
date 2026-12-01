import hashlib
import hmac
import secrets
import time
from dataclasses import dataclass
from typing import Optional

from repository.guest_repository import create_guest, find_active_guest_id


GUEST_TTL_SECONDS = 7 * 24 * 60 * 60


@dataclass(frozen=True)
class GuestSessionPreparation:
    csrf_token: str
    new_cookie_token: Optional[str]


def prepare_guest_session(token: Optional[str], secret_key: str) -> GuestSessionPreparation:
    now_ms = time.time_ns() // 1_000_000
    new_cookie_token = None
    if token is None or resolve_guest_id(token, now_ms) is None:
        token = secrets.token_urlsafe(32)
        create_guest(_hash_token(token), now_ms, now_ms + GUEST_TTL_SECONDS * 1000)
        new_cookie_token = token

    return GuestSessionPreparation(csrf_token=_csrf_token(token, secret_key), new_cookie_token=new_cookie_token)


def resolve_guest_id(token: Optional[str], now_ms: Optional[int] = None) -> Optional[int]:
    if not token:
        return None
    if now_ms is None:
        now_ms = time.time_ns() // 1_000_000
    return find_active_guest_id(_hash_token(token), now_ms)


def is_valid_csrf(token: str, secret_key: str, provided: Optional[str]) -> bool:
    return provided is not None and hmac.compare_digest(
        _csrf_token(token, secret_key).encode(), provided.encode(),
    )


def _csrf_token(token: str, secret_key: str) -> str:
    return hmac.new(
        secret_key.encode(),
        f"guest-csrf:{token}".encode(),
        hashlib.sha256,
    ).hexdigest()


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
