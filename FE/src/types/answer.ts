export type RequestDecision =
  | {
      action: "approve";
      reason: null;
    }
  | {
      action: "block";
      reason: string;
    };

export type DecisionMap = Partial<Record<string, RequestDecision>>;

export type BlockReason = {
  id: string;
  label: string;
};

export type SubmittedAnswer = {
  accepted: boolean;
  requestId: string;
  decision: RequestDecision;
  processedCount: number;
  total: number;
  canFinish: boolean;
};
