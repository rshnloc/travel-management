import React from "react";
import { CheckCircle2, X } from "lucide-react";

export default function Toast({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="toast-container" role="status" aria-live="polite">
      <div className="toast-pill">
        <CheckCircle2 size={16} />
        <span>{message}</span>
        <button
          type="button"
          className="toast-close"
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
