from dataclasses import dataclass


@dataclass(frozen=True)
class GuestSessionResponse:
    csrf_token: str

    def to_dict(self) -> dict[str, str]:
        return {"csrfToken": self.csrf_token}
