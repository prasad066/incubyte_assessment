import React from "react";
export default function Notice({ message, onClose }) {
  return (
    message && (
      <div
        role="alert"
        className="mb-5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-teal-900"
      >
        <span>{message}</span>
        <button aria-label="Dismiss message" onClick={onClose}>
          ×
        </button>
      </div>
    )
  );
}
