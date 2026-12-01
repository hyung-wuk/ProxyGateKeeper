import type { RequestDecision } from "./answer";

export type GameResultRow = {
  id: string;
  host: string;
  method: string;
  url: string;
  decision: RequestDecision;
  expected: RequestDecision & { explanation: string; evidence: string };
  classificationCorrect: boolean;
  reasonCorrect: boolean;
  correct: boolean;
};

export type GameResult = {
  gameSessionId: number;
  status: "COMPLETED";
  total: number;
  correct: number;
  accuracy: number | null;
  malicious: number;
  approved: number;
  blocked: number;
  reasonCorrect: number;
  reasonAccuracy: number | null;
  rows: GameResultRow[];
};
