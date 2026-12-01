"use client";
import Modal from "./Modal";

export default function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", danger, busy, onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} title={title}
      footer={<>
        <button className="ds-btn" onClick={onCancel} disabled={busy}>Cancel</button>
        <button className="ds-btn" style={{ color: danger ? "var(--c-err)" : "var(--accent)" }} onClick={onConfirm} disabled={busy}>
          {busy ? <span className="loading loading-spinner loading-sm" /> : confirmLabel}
        </button>
      </>}>
      <p style={{ color: "var(--muted)" }}>{message}</p>
    </Modal>
  );
}
