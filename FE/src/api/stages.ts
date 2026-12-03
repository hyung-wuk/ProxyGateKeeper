import { ApiError } from "./ApiError";
import type { Stage } from "../types/stage";

export async function getStages(): Promise<Stage[]> {
  const response = await fetch("/api/stages", {
    credentials: "same-origin",
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(result?.error?.message ?? "업무 정보를 불러오지 못했습니다.", response.status);
  const stages: Stage[] = result?.data?.stages;
  if (!Array.isArray(stages) || !stages.every((stage) => stage
    && Number.isSafeInteger(stage.id) && stage.id > 0 && Number.isSafeInteger(stage.day) && stage.day > 0
    && typeof stage.title === "string" && Number.isSafeInteger(stage.requestCount) && stage.requestCount > 0
    && typeof stage.available === "boolean" && typeof stage.unlocked === "boolean" && typeof stage.completed === "boolean"
    && (stage.activeGameSessionId === null || (Number.isSafeInteger(stage.activeGameSessionId) && stage.activeGameSessionId > 0))
    && Array.isArray(stage.briefing) && stage.briefing.every((text) => typeof text === "string")
    && Array.isArray(stage.policy) && stage.policy.every((text) => typeof text === "string")
    && Array.isArray(stage.reasons) && stage.reasons.every((reason) => typeof reason?.id === "string" && typeof reason.label === "string"))) {
    throw new Error("서버의 업무 정보를 확인할 수 없습니다.");
  }
  return stages;
}
