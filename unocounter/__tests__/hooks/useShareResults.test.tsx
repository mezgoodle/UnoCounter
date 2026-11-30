import { renderHook, act } from "@testing-library/react";
import { useShareResults } from "../../app/hooks/useShareResults";
import { Game } from "../../app/types/game";

const mockGame: Game = {
  id: "game-999",
  players: [
    { id: "p1", name: "Alice", totalScore: 15 },
    { id: "p2", name: "Bob", totalScore: 45 },
  ],
  createdAt: new Date("2025-01-01T12:00:00Z"),
  updatedAt: new Date("2025-01-01T13:00:00Z"),
  currentTurn: 3,
  isActive: false,
  dealerId: "p1",
  rounds: [],
};

describe("useShareResults", () => {
  const originalShare = navigator.share;
  const originalClipboard = navigator.clipboard;

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    Object.defineProperty(navigator, "share", {
      configurable: true,
      writable: true,
      value: originalShare,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      writable: true,
      value: originalClipboard,
    });
    jest.restoreAllMocks();
  });

  test("shares via navigator.share without showing clipboard toast", async () => {
    const shareMock = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      configurable: true,
      writable: true,
      value: shareMock,
    });

    const { result } = renderHook(() => useShareResults());

    await act(async () => {
      const shareResult = await result.current.shareResults(mockGame);
      expect(shareResult.status).toBe("shared");
    });

    expect(shareMock).toHaveBeenCalledTimes(1);
    expect(result.current.toastMessage).toBeNull();
    expect(result.current.isSharing).toBe(false);
  });

  test("shows and auto-dismisses toast on clipboard fallback", async () => {
    const writeTextMock = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      writable: true,
      value: { writeText: writeTextMock },
    });

    const { result } = renderHook(() => useShareResults());

    await act(async () => {
      const shareResult = await result.current.shareResults(mockGame);
      expect(shareResult.status).toBe("copied");
    });

    expect(result.current.toastMessage).toBe("Results copied to clipboard!");

    // Re-trigger while toast is active to ensure previous timer is cleared
    await act(async () => {
      await result.current.shareResults(mockGame);
    });
    expect(result.current.toastMessage).toBe("Results copied to clipboard!");

    act(() => {
      jest.advanceTimersByTime(3000);
    });

    expect(result.current.toastMessage).toBeNull();
  });

  test("clearToast dismisses toast immediately", async () => {
    const writeTextMock = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      writable: true,
      value: { writeText: writeTextMock },
    });

    const { result, unmount } = renderHook(() => useShareResults());

    await act(async () => {
      await result.current.shareResults(mockGame);
    });

    expect(result.current.toastMessage).toBe("Results copied to clipboard!");

    act(() => {
      result.current.clearToast();
    });

    expect(result.current.toastMessage).toBeNull();

    // Also cover unmount cleanup with active timer
    await act(async () => {
      await result.current.shareResults(mockGame);
    });
    unmount();
  });

  test("shows failure toast when clipboard write fails (error status)", async () => {
    const writeTextMock = jest
      .fn()
      .mockRejectedValue(new Error("Clipboard denied"));
    Object.defineProperty(navigator, "share", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      writable: true,
      value: { writeText: writeTextMock },
    });

    const { result } = renderHook(() => useShareResults());

    await act(async () => {
      const shareResult = await result.current.shareResults(mockGame);
      expect(shareResult.status).toBe("error");
    });

    expect(result.current.toastMessage).toBe(
      "Could not share or copy results. Please check clipboard permissions and try again.",
    );
  });

  test("shows unsupported toast when neither share nor clipboard is available", async () => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      writable: true,
      value: undefined,
    });

    const { result } = renderHook(() => useShareResults());

    await act(async () => {
      const shareResult = await result.current.shareResults(mockGame);
      expect(shareResult.status).toBe("unsupported");
    });

    expect(result.current.toastMessage).toBe(
      "Sharing is not supported in this browser. Please copy the scores manually.",
    );
  });

  test("keeps cancelled status silent without setting toastMessage", async () => {
    const abortError = Object.assign(new Error("Cancelled"), {
      name: "AbortError",
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      writable: true,
      value: jest.fn().mockRejectedValue(abortError),
    });

    const { result } = renderHook(() => useShareResults());

    await act(async () => {
      const shareResult = await result.current.shareResults(mockGame);
      expect(shareResult.status).toBe("cancelled");
    });

    expect(result.current.toastMessage).toBeNull();
  });
});
