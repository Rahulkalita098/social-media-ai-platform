"use client";
import { useEffect, useRef } from "react";

// Native <dialog>: browser provides focus trapping and Esc-to-close.
export default function Modal({ open, onClose, title, children, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} onClose={onClose} className="modal">
      <div className="modal-box ds-panel" style={{ background: "var(--surface)", color: "var(--text)" }}>
        <h2 className="text-xl font-medium mb-5">{title}</h2>
        {children}
        {footer && <div className="flex justify-end gap-3 mt-6">{footer}</div>}
      </div>
      <form method="dialog" className="modal-backdrop"><button aria-label="Close dialog">close</button></form>
    </dialog>
  );
}
