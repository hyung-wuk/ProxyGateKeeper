import { decisionsFromGame } from "../utils/gameState";
import QueueFilters from "./QueueFilters";
import { filterQueue, type QueueFilter } from "../utils/queueFilter";
import { playMonitorPower, playSound } from "../audio/sounds";
import "../styles/monitor.css";
import "../styles/result.css";

import { useEffect, useRef, useState } from "react";
import "../styles/queue.css";
import RequestDetails from "./RequestDetail";
import BlockReasonModal from "./BlockReasonModal";
import PolicyModal from "./PolicyModal";


import { useGamePolling } from "../hooks/useGamePolling";
import type { GameSession } from "../types/game";
import type { GameResult } from "../types/result";
import { finishGameSession, getGameResult, submitAnswer } from "../api/game";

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
  const [isPolicyOpen, setIsPolicyOpen] = useState(false);
  const [notification, setNotification] = useState<{
    requestId: string;
    action: "approve" | "block";
  } | null>(null);
  const submissionRef = useRef(false);

  useEffect(() => {
    if (notification === null) return;
    const timer = window.setTimeout(() => setNotification(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notification]);
  const { game, errorMessage, applyAnswer, refresh, canSubmitRequest } = useGamePolling(initialGame);
  const isCompleted = game.status === "COMPLETED";
  const canFinish = game.status === "READY_TO_FINISH" || isCompleted;

  const stage = {
    day: game.day,
    requestCount: game.total,
    reasons: game.reasons,
  };

  const requests = game.requests;
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("all");

  useEffect(() => {
    const panel = document.querySelector(".monitor-layout");
    const value = panel ? getComputedStyle(panel).getPropertyValue("--monitor-opening-duration").trim() : "900ms";
    const duration = parseFloat(value) / (value.endsWith("ms") ? 1000 : 1);
    return playMonitorPower(Number.isFinite(duration) ? duration : 0.9);
  }, []);

  const decisions = decisionsFromGame(game);
  const [blockingRequestId, setBlockingRequestId] = useState<string | null>(
    null,
  );

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null,
  );
  const visibleRequests = filterQueue(requests, decisions, queueFilter);
  const selectedRequest =
    visibleRequests.find((request) => request.id === selectedRequestId) ?? null;
  const selectedDecision = selectedRequest
    ? decisions[selectedRequest.id]
    : undefined;
  const blockingRequest =
    requests.find((request) => request.id === blockingRequestId && decisions[request.id] === undefined) ?? null;
  const selectedReasonLabel = stage.reasons.find(
    (reason) => reason.id === selectedDecision?.reason,
  )?.label;

  const processedCount = Object.keys(decisions).length;
  const waitingCount = requests.length - processedCount;
  const allReceived = requests.length >= stage.requestCount;
  const progress =
    stage.requestCount > 0
      ? Math.min(100, (processedCount / stage.requestCount) * 100)
      : 0;

  async function handleApprove() {
    if (
      !selectedRequest ||
      isCompleted ||
      blockingRequest !== null ||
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
      if (!(await canSubmitRequest(requestId))) return;
      const saved = await submitAnswer(game.gameSessionId, requestId, {
        action: "approve",
        reason: null,
      });

      applyAnswer(saved);
      playSound(saved.decision.action === "approve" ? "approve" : "block");
      setNotification({
        requestId: saved.requestId,
        action: saved.decision.action,
      });
    } catch (error) {
      refresh();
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
      isCompleted ||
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
      isCompleted ||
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
      if (!(await canSubmitRequest(requestId))) return;
      const saved = await submitAnswer(game.gameSessionId, requestId, {
        action: "block",
        reason,
      });

      applyAnswer(saved);
      playSound(saved.decision.action === "approve" ? "approve" : "block");
      setNotification({
        requestId: saved.requestId,
        action: saved.decision.action,
      });

      setBlockingRequestId(null);
    } catch (error) {
      refresh();
      setSaveError(
        error instanceof Error ? error.message : "저장하지 못했습니다.",
      );
    } finally {
      submissionRef.current = false;
      setIsSaving(false);
    }
  }

  async function handleFinish() {
    if (!canFinish || submissionRef.current || blockingRequest !== null)
      return;
    submissionRef.current = true;
    setIsFinishing(true);
    setFinishError("");
    try {
      const result = await (isCompleted ? getGameResult(game.gameSessionId) : finishGameSession(game.gameSessionId));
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

          <progress
            className="queue-progress-bar"
            value={progress}
            max={100}
            aria-label="요청 처리 진행률"
          />

          <div className="queue-heading">
            <h1 id="queue-title">
              REQUEST QUEUE <span>{visibleRequests.length}</span>
            </h1>
            <span>{allReceived ? "수신 완료" : "수신 중"}</span>
          </div>

          <QueueFilters value={queueFilter} received={requests.length} processed={processedCount} onChange={setQueueFilter} />
          {visibleRequests.length === 0 ? (
            <p className="monitor-empty" role="status">
              {queueFilter === "processed" ? "아직 처리한 요청이 없습니다." : queueFilter === "pending" && allReceived ? "모든 요청을 처리했습니다." : requests.length === 0 ? "첫 요청을 기다리고 있습니다." : "현재 미처리 요청이 없습니다. 새 요청을 기다리고 있습니다."}
            </p>
          ) : (
            <ul className="request-list">
              {visibleRequests.map((request) => (
                <li key={request.id}>
                  <button
                    className={`request-row ${
                      selectedRequestId === request.id ? "is-selected" : ""
                    } ${decisions[request.id] ? "is-processed" : ""}`}
                    type="button"
                    aria-pressed={selectedRequestId === request.id}
                    data-method={request.method}
                    onClick={() => setSelectedRequestId(request.id)}
                  >
                    <span className="request-status-dot" aria-hidden="true" />
                    <span className="request-method">{request.method}</span>

                    <span className="request-url" title={request.url}>
                      {request.url}
                    </span>

                    {decisions[request.id] && (
                      <span
                        className="request-processed-mark"
                        aria-label="처리 완료"
                      >
                        <span aria-hidden="true">✓</span>
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="queue-note">
            {canFinish
              ? "모든 요청을 처리했습니다"
              : `수신 ${requests.length} / ${stage.requestCount} · 대기 ${waitingCount}건`}
          </p>
          {errorMessage && <p role="alert">{errorMessage}</p>}
        </section>

        <section
          className="monitor-panel request-panel"
          aria-labelledby="request-title"
        >
          <div className="request-panel-heading">
            <h2 id="request-title">SELECTED REQUEST</h2>
            <button
              type="button"
              className="policy-button"
              onClick={() => setIsPolicyOpen(true)}
            >
              보안 정책
            </button>
          </div>
          <RequestDetails
            request={selectedRequest}
            decision={selectedDecision}
            isSaving={isSaving || isFinishing || isCompleted}
            onApprove={handleApprove}
            onBlock={handleOpenBlock}
            reasonLabel={selectedReasonLabel}
          />
          {isCompleted && <p role="status">종료된 업무입니다. 결과를 확인해 주세요.</p>}
          {saveError && <p role="alert">{saveError}</p>}
          {canFinish && (
            <button
              type="button"
              className="finish-button"
              disabled={
                !canFinish ||
                isSaving ||
                isFinishing ||
                blockingRequest !== null
              }
              aria-busy={isFinishing}
              onClick={handleFinish}
            >
              {isFinishing ? "결과 확인 중…" : isCompleted ? "업무 결과 보기" : "업무 종료 · 결과 확인"}
            </button>
          )}
          {finishError && (
            <p role="alert">{finishError}</p>
          )}
        </section>
      </div>

      {notification && (
        <p
          className="decision-toast"
          key={`${notification.requestId}:${notification.action}`}
          role="status"
        >
          {notification.requestId} ·{" "}
          {notification.action === "approve" ? "승인" : "차단"}
          {" 처리되었습니다."}
        </p>
      )}

      {isPolicyOpen && (
        <PolicyModal
          policy={game.policy}
          onClose={() => setIsPolicyOpen(false)}
        />
      )}

      {blockingRequest && decisions[blockingRequest.id] === undefined && (
        <BlockReasonModal
          key={blockingRequest.id}
          request={blockingRequest}
          reasons={stage.reasons}
          isSaving={isSaving || isFinishing || isCompleted}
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
