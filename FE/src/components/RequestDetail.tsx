import type { HttpRequest } from "../types/request";
import RequestTabs from "./RequestTab";
import "../styles/request.css";
import type { RequestDecision } from "../types/answer";

type RequestDetailsProps = {
  request: HttpRequest | null;
  decision?: RequestDecision;
  onApprove: () => void;
  onBlock: () => void;
  reasonLabel?: string;
  isSaving: boolean;
};

export default function RequestDetails({
  request,
  decision,
  onApprove,
  onBlock,
  reasonLabel,
  isSaving,
}: RequestDetailsProps) {
  if (request === null) {
    return (
      <div className="request-placeholder">
        <p>
          <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path d="M24 4 40 11v12c0 10-7 17-16 21C15 40 8 33 8 23V11L24 4Z" />
            <path d="m17 24 5 5 10-12" />
          </svg>
        </p>
        <p>검토할 요청을 선택하세요.</p>
      </div>
    );
  }

  const hasParams = Object.keys(request.params).length > 0;

  return (
    <>
      <div className="request-meta">
        <span>{request.id}</span>
        <span>
          {decision
            ? `처리 완료 · ${decision.action === "approve" ? "승인" : "차단"}`
            : "검토 대기"}
          {decision?.action === "block" && reasonLabel && ` · ${reasonLabel}`}
        </span>
      </div>
      <dl className="request-summary">
        <div>
          <dt>Host</dt>
          <dd>{request.host}</dd>
        </div>

        <div>
          <dt>Method</dt>
          <dd>{request.method}</dd>
        </div>

        <div>
          <dt>URL</dt>
          <dd>{request.url}</dd>
        </div>

        <div>
          <dt>Params</dt>
          <dd>{hasParams ? "있음" : "없음"}</dd>
        </div>
      </dl>

      <RequestTabs key={request.id} request={request} />

      <div className="request-actions">
        <button
          className="request-approve"
          type="button"
          disabled={decision !== undefined || isSaving}
          onClick={onApprove}
        >
          <span aria-hidden="true">✓</span>
          {isSaving ? "저장 중…" : "승인"}
        </button>
        <button
          className="request-block"
          type="button"
          disabled={decision !== undefined || isSaving}
          onClick={onBlock}
        >
          <span aria-hidden="true">⊘</span>
          차단
        </button>
      </div>

    </>
  );
}
