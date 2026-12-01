import { mockStage } from "../mocks/stage";
import "../styles/monitor.css";

import { useEffect, useState } from "react";
import { mockRequests } from "../mocks/requests";
import "../styles/queue.css";
import RequestDetails from "./RequestDetail";
import BlockReasonModal from "./BlockReasonModal";

import type { DecisionMap } from "../types/answer";

//시간 조절
const INITIAL_DELAY = 2000;

const MIN_REQUEST_DELAY = 1000;
const MAX_REQUEST_DELAY = 5000;

function getRandomDelay() {
  return (
    Math.floor(Math.random() * (MAX_REQUEST_DELAY - MIN_REQUEST_DELAY + 1)) +
    MIN_REQUEST_DELAY
  );
}

export default function MonitorScreen() {
  const stage = mockStage;
  const [receivedCount, setReceivedCount] = useState(0);
  //결정 상태
  const [decisions, setDecisions] = useState<DecisionMap>({});
  const [blockingRequestId, setBlockingRequestId] = useState<string | null>(null);

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null,
  );
  const requests = mockRequests.slice(0, receivedCount);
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

  //시간에 따른 요청 건수 접수
  useEffect(() => {
    if (mockRequests.length === 0) return;

    let timer: number;

    function receiveNext(nextCount: number) {
      setReceivedCount(nextCount);

      if (nextCount < mockRequests.length) {
        const delay = getRandomDelay();

        timer = window.setTimeout(() => {
          receiveNext(nextCount + 1);
        }, delay);
      }
    }

    timer = window.setTimeout(() => {
      receiveNext(1);
    }, INITIAL_DELAY);

    return () => window.clearTimeout(timer);
  }, []);

  //요청 승인 함수
  function handleApprove() {
    if (!selectedRequest || blockingRequestId !== null) return;

    const requestId = selectedRequest.id;

    setDecisions((previous) => {
      if (previous[requestId]) return previous;

      return {
        ...previous,
        [requestId]: {
          action: "approve",
          reason: null,
        },
      };
    });
  }

  function handleOpenBlock() {
    if (!selectedRequest || decisions[selectedRequest.id]) return;
    setBlockingRequestId(selectedRequest.id);
  }

  function handleConfirmBlock(reason: string) {
    // 모달을 열 때의 요청 ID로 저장해 다른 요청과 혼동하지 않게 합니다.
    if (!blockingRequest) return;
    if (!stage.reasons.some((item) => item.id === reason)) return;

    const requestId = blockingRequest.id;
    setDecisions((previous) => {
      if (previous[requestId]) return previous;

      return {
        ...previous,
        [requestId]: { action: "block", reason },
      };
    });
    setBlockingRequestId(null);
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

          <p className="queue-note" role="status">
            수신 {requests.length} / {stage.requestCount}
            {requests.length === stage.requestCount
              ? " · 수신 완료"
              : " · 수신 중"}
          </p>
        </section>

        <section
          className="monitor-panel request-panel"
          aria-labelledby="request-title"
        >
          <h2 id="request-title">SELECTED REQUEST</h2>
          <RequestDetails
            request={selectedRequest}
            decision={selectedDecision}
            onApprove={handleApprove}
            onBlock={handleOpenBlock}
            reasonLabel={selectedReasonLabel}
          />
        </section>
      </div>

      {blockingRequest && !decisions[blockingRequest.id] && (
        <BlockReasonModal
          key={blockingRequest.id}
          request={blockingRequest}
          reasons={stage.reasons}
          onCancel={() => setBlockingRequestId(null)}
          onConfirm={handleConfirmBlock}
        />
      )}
    </main>
  );
}
