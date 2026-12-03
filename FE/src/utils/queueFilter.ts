import type { DecisionMap } from "../types/answer";

export type QueueFilter = "all" | "processed" | "pending";

export function filterQueue<T extends { id: string }>(requests: T[], decisions: DecisionMap, filter: QueueFilter): T[] {
  return requests.filter((request) => filter === "all" || (filter === "processed" ? decisions[request.id] !== undefined : decisions[request.id] === undefined));
}
