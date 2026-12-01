import "../styles/monitor.css";
import "../styles/result.css";

import { useRef, useState } from "react";
import "../styles/queue.css";
import RequestDetails from "./RequestDetail";
import BlockReasonModal from "./BlockReasonModal";

import type { DecisionMap } from "../types/answer";

import { useGamePolling } from "../hooks/useGamePolling";
import type { GameSession } from "../types/game";
import type { GameResult } from "../types/result";
import { finishGameSession, submitAnswer } from "../api/game";

type MonitorScreenProps = {
  initialGame: GameSession;
  onFinish: (result: GameResult) => void;
};

export default function MonitorScreen({
  initialGame,
  onFinish,
}: MonitorScreenProps) {
  const [isFinishing, setIsFinishing] = useState(false);
  const [finishError, setFinishError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const submissionRef = useRef(false);
  const { game, errorMessage } = useGamePolling(initialGame);
  const [canFinish, setCanFinish] = useState(
    initialGame.status === "READY_TO_FINISH",
  );

  const stage = {
    day: game.day,
    requestCount: game.total,
    reasons: game.reasons,
  };

  const requests = game.requests;

  //결정 상태
  const [decisions, setDecisions] = useState<DecisionMap>(() => {
    const saved: DecisionMap = {};

    for (const request of initialGame.requests) {
      if (request.decision !== null) {
        saved[request.id] = request.decision;
      }
    }

    return saved;
  });
  const [blockingRequestId, setBlockingRequestId] = useState<string | null>(
    null,
  );

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null,
  );
  const selectedRequest =
    requests.find((request) => request.id === selectedRequestId) ?? null;
  const selectedDecision = selectedRequest
    ? decisions[selectedRequest.id]
    : undefined;
  const blockingRequest =
    requests.find((request) => request.id === blockingRequestId) ?? null;
  const selectedReasonLabel = stage.reasons.find(
    (reason) => reason.id === selectedDecision?.reason,
  )?.label;

  const processedCount = Object.keys(decisions).length;
  const waitingCount = requests.length - processedCount;

  async function handleApprove() {
    if (
      !selectedRequest ||
      blockingRequestId !== null ||
      decisions[selectedRequest.id] !== undefined ||
      submissionRef.current
    ) {
      return;
    }

    const requestId = selectedRequest.id;

    submissionRef.current = true;
    setIsSaving(true);
    setSaveError("");

    try {
      const saved = await submitAnswer(game.gameSessionId, requestId, {
        action: "approve",
        reason: null,
      });

      setDecisions((previous) => ({
        ...previous,
        [saved.requestId]: saved.decision,
      }));

      setCanFinish(saved.canFinish);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "저장하지 못했습니다.",
      );
    } finally {
      submissionRef.current = false;
      setIsSaving(false);
    }
  }

  function handleOpenBlock() {
    if (
      submissionRef.current ||
      !selectedRequest ||
      decisions[selectedRequest.id] !== undefined
    ) {
      return;
    }

    setSaveError("");
    setBlockingRequestId(selectedRequest.id);
  }

  async function handleConfirmBlock(reason: string) {
    if (
      !blockingRequest ||
      decisions[blockingRequest.id] !== undefined ||
      submissionRef.current
    ) {
      return;
    }

    if (!stage.reasons.some((item) => item.id === reason)) {
      return;
    }

    const requestId = blockingRequest.id;

    submissionRef.current = true;
    setIsSaving(true);
    setSaveError("");

    try {
      const saved = await submitAnswer(game.gameSessionId, requestId, {
        action: "block",
        reason,
      });

      setDecisions((previous) => ({
        ...previous,
        [saved.requestId]: saved.decision,
      }));

      setCanFinish(saved.canFinish);

      setBlockingRequestId(null);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "저장하지 못했습니다.",
      );
    } finally {
      submissionRef.current = false;
      setIsSaving(false);
    }
  }

  async function handleFinish() {
    if (!canFinish || submissionRef.current || blockingRequestId !== null)
      return;
    submissionRef.current = true;
    setIsFinishing(true);
    setFinishError("");
    try {
      const result = await finishGameSession(game.gameSessionId);
      onFinish(result);
    } catch (error) {
      setFinishError(
        error instanceof Error ? error.message : "업무를 종료하지 못했습니다.",
      );
    } finally {
      submissionRef.current = false;
      setIsFinishing(false);
    }
  }

  return (
    <main className="monitor-screen">
      <div className="monitor-layout">
        <section
          className="monitor-panel queue-panel"
          aria-labelledby="queue-title"
        >
          <div className="queue-progress">
            <p>DAY {String(stage.day).padStart(2, "0")}</p>
            <span>
              {processedCount} / {stage.requestCount} 처리
            </span>
          </div>

          <h1 id="queue-title">REQUEST QUEUE ({waitingCount})</h1>

          {requests.length === 0 ? (
            <p className="monitor-empty">첫 요청을 기다리고 있습니다.</p>
          ) : (
            <ul className="request-list">
              {requests.map((request) => (
                <li key={request.id}>
                  <button
                    className={`request-row ${
                      selectedRequestId === request.id ? "is-selected" : ""
                    } ${decisions[request.id] ? "is-processed" : ""}`}
                    type="button"
                    aria-pressed={selectedRequestId === request.id}
                    onClick={() => setSelectedRequestId(request.id)}
                  >
                    <span className="request-method">{request.method}</span>

                    <span className="request-url" title={request.url}>
                      {request.url}
                    </span>

                    {decisions[request.id] && (
                      <span className="request-processed-mark">처리 완료</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            className="finish-button"
            disabled={
              !canFinish ||
              isSaving ||
              isFinishing ||
              blockingRequestId !== null
            }
            aria-busy={isFinishing}
            onClick={handleFinish}
          >
            {isFinishing ? "결과 집계 중…" : "업무 종료"}
          </button>
          {finishError && (
            <p role="alert">{finishError} 다시 업무 종료를 눌러 주세요.</p>
          )}
          {errorMessage && <p role="alert">{errorMessage}</p>}
        </section>

        <section
          className="monitor-panel request-panel"
          aria-labelledby="request-title"
        >
          <h2 id="request-title">SELECTED REQUEST</h2>
          <RequestDetails
            request={selectedRequest}
            decision={selectedDecision}
            isSaving={isSaving || isFinishing}
            onApprove={handleApprove}
            onBlock={handleOpenBlock}
            reasonLabel={selectedReasonLabel}
          />
          {saveError && <p role="alert">{saveError}</p>}
        </section>
      </div>

      {blockingRequest && decisions[blockingRequest.id] === undefined && (
        <BlockReasonModal
          key={blockingRequest.id}
          request={blockingRequest}
          reasons={stage.reasons}
          isSaving={isSaving || isFinishing}
          saveError={saveError}
          onCancel={() => {
            if (submissionRef.current) return;
            setBlockingRequestId(null);
          }}
          onConfirm={handleConfirmBlock}
        />
      )}
    </main>
  );
}
