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
        <p>검토할 요청을 선택하세요.</p>
        <p>대기열에서 요청을 클릭하면 상세 정보가 표시됩니다.</p>
      </div>
    );
  }

  const hasParams = Object.keys(request.params).length > 0;

  return (
    <>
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
          {isSaving ? "저장 중…" : "승인"}
        </button>
        <button
          className="request-block"
          type="button"
          disabled={decision !== undefined || isSaving}
          onClick={onBlock}
        >
          차단
        </button>
      </div>

      {decision && (
        <p className="request-decision-note" role="status">
          {decision.action === "approve" ? "승인" : "차단"}
          {" 처리 완료"}
          {decision.action === "block" && reasonLabel && ` · ${reasonLabel}`}
        </p>
      )}
    </>
  );
}
