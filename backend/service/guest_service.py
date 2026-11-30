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
    if not token or find_active_guest_id(_hash_token(token), now_ms) is None:
        token = secrets.token_urlsafe(32)
        create_guest(_hash_token(token), now_ms, now_ms + GUEST_TTL_SECONDS * 1000)
        new_cookie_token = token

    csrf_token = hmac.new(
        secret_key.encode(),
        f"guest-csrf:{token}".encode(),
        hashlib.sha256,
    ).hexdigest()
    return GuestSessionPreparation(csrf_token=csrf_token, new_cookie_token=new_cookie_token)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
