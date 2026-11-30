"use client";

import React from "react";

interface ToastProps {
  message: string | null;
  onDismiss?: () => void;
}

export default function Toast({ message, onDismiss }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-lg bg-gray-900 dark:bg-gray-100 px-4 py-3 text-sm font-medium text-white dark:text-gray-900 shadow-lg"
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-gray-300 hover:text-white dark:text-gray-600 dark:hover:text-gray-900 cursor-pointer"
        >
          ×
        </button>
      )}
    </div>
  );
}
