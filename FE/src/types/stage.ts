import type { BlockReason } from "./answer";

export type Stage = {
  id: number;
  day: number;
  title: string;
  requestCount: number;
  available: boolean;
  briefing: string[];
  policy: string[];
  reasons: BlockReason[];
  activeGameSessionId: number | null;
};
