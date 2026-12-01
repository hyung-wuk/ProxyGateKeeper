import { useEffect, useRef, useState } from "react";
import type { BlockReason } from "../types/answer";
import type { HttpRequest } from "../types/request";
import "../styles/block-modal.css";

type BlockReasonModalProps = {
  request: HttpRequest;
  reasons: BlockReason[];
  isSaving: boolean;
  saveError: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
};

export default function BlockReasonModal({
  reasons,
  isSaving,
  saveError,
  onCancel,
  onConfirm,
}: BlockReasonModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedReason, setSelectedReason] = useState("");
  const canConfirm = reasons.some((reason) => reason.id === selectedReason);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="block-modal"
      aria-labelledby="block-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!isSaving) onCancel();
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!isSaving && canConfirm) onConfirm(selectedReason);
        }}
      >
        <h2 id="block-modal-title">차단 사유 선택</h2>

        <fieldset className="block-modal-reasons" disabled={isSaving}>
          {saveError && <p role="alert">{saveError}</p>}
          <legend>차단 사유</legend>
          {reasons.map((reason) => (
            <label className="block-reason-option" key={reason.id}>
              <input
                type="radio"
                name="block-reason"
                value={reason.id}
                checked={selectedReason === reason.id}
                onChange={() => setSelectedReason(reason.id)}
                required
              />
              <span>{reason.label}</span>
            </label>
          ))}
        </fieldset>

        <div className="block-modal-actions">
          <button
            type="button"
            className="block-modal-cancel"
            disabled={isSaving}
            onClick={onCancel}
          >
            취소
          </button>
          <button
            type="submit"
            className="request-block"
            disabled={isSaving || !canConfirm}
          >
            {isSaving ? "저장 중…" : "차단 확정"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
