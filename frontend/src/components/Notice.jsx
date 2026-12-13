import React from "react";
export default function Notice({ message, onClose }) {
  return (
    message && (
      <div
        role="alert"
        className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-[#b9ddc4] bg-[#edf8ef] px-3 py-2 text-sm text-[#175743]"
      >
        <span className="font-semibold">{message}</span>
        <button
          className="rounded-lg px-2 text-xl leading-none hover:bg-[#dcefe0]"
          aria-label="Dismiss message"
          onClick={onClose}
        >
          ×
        </button>
      </div>
    )
  );
}
