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

  const shareResults = useCallback(
    async (game: Game, appUrl?: string): Promise<ShareResult> => {
      setIsSharing(true);
      try {
        const result = await shareGameSummary(game, appUrl);
        if (result.status === "copied") {
          clearToast();
          setToastMessage("Results copied to clipboard!");
          timeoutRef.current = setTimeout(() => {
            setToastMessage(null);
            timeoutRef.current = null;
          }, TOAST_DURATION_MS);
        }
        return result;
      } finally {
        setIsSharing(false);
      }
    },
    [clearToast],
  );

  return {
    shareResults,
    toastMessage,
    isSharing,
    clearToast,
  };
}
