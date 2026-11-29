"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Game } from "../types/game";
import { shareGameSummary, ShareResult } from "../lib/share";

const TOAST_DURATION_MS = 3000;

export function useShareResults() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearToast = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setToastMessage(null);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (message: string) => {
      clearToast();
      setToastMessage(message);
      timeoutRef.current = setTimeout(() => {
        setToastMessage(null);
        timeoutRef.current = null;
      }, TOAST_DURATION_MS);
    },
    [clearToast],
  );

  const shareResults = useCallback(
    async (game: Game): Promise<ShareResult> => {
      setIsSharing(true);
      try {
        const result = await shareGameSummary(game);
        if (result.status === "copied") {
          showToast("Results copied to clipboard!");
        } else if (result.status === "unsupported") {
          showToast(
            "Sharing is not supported in this browser. Please copy the scores manually.",
          );
        } else if (result.status === "error") {
          showToast(
            "Could not share or copy results. Please check clipboard permissions and try again.",
          );
        }
        return result;
      } finally {
        setIsSharing(false);
      }
    },
    [showToast],
  );

  return {
    shareResults,
    toastMessage,
    isSharing,
    clearToast,
  };
}
