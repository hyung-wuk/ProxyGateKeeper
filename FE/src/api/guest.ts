type GuestSessionResponse = {
  data?: {
    csrfToken: string;
  };
  error?: {
    message: string;
  };
};

let csrfToken: string | null = null;

export async function prepareGuestSession(): Promise<void> {
  const response = await fetch("/api/guest-session", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });

  const result: GuestSessionResponse | null = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.error?.message ?? "게스트 세션을 준비하지 못했습니다.",
    );
  }

  const token = result?.data?.csrfToken;

  if (typeof token !== "string" || token.length === 0) {
    throw new Error("서버의 인증 정보를 확인할 수 없습니다.");
  }

  csrfToken = token;
}

export function getCsrfToken(): string {
  if (csrfToken === null) {
    throw new Error("게스트 세션을 먼저 준비해 주세요.");
  }

  return csrfToken;
}
