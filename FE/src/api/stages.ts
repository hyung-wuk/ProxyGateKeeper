import type { Stage } from "../types/stage";

type StagesResponse = {
  data?: {
    stages: Stage[];
  };
  error?: {
    message: string;
  };
};

export async function getStages(): Promise<Stage[]> {
  const response = await fetch("/api/stages", {
    credentials: "same-origin",
  });

  const result: StagesResponse | null = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.error?.message ?? "업무 정보를 불러오지 못했습니다.",
    );
  }

  const stages = result?.data?.stages;

  if (!Array.isArray(stages)) {
    throw new Error("서버의 업무 정보를 확인할 수 없습니다.");
  }

  return stages;
}
