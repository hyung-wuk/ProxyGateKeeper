import { useEffect, useRef } from "react";
import "../styles/policy-modal.css";

type PolicyModalProps = {
  policy: string[];
  onClose: () => void;
};

export default function PolicyModal({ policy, onClose }: PolicyModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function handleClose() {
    dialogRef.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="policy-modal"
      aria-labelledby="policy-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <div className="policy-modal-heading">
        <h2 id="policy-title">보안 정책</h2>
        <button type="button" onClick={handleClose} aria-label="보안 정책 닫기">
          ×
        </button>
      </div>
      {policy.length > 0 ? (
        <ol>
          {policy.map((item, index) => <li key={index}>{item}</li>)}
        </ol>
      ) : <p>등록된 보안 정책이 없습니다.</p>}
      <button type="button" className="policy-modal-confirm" onClick={handleClose}>
        확인
      </button>
    </dialog>
  );
}
