import {
  formatGameResults,
  getWinner,
  shareGameSummary,
} from "../../app/lib/share";
import { Game } from "../../app/types/game";

const baseGame: Game = {
  id: "game-123",
  players: [
    { id: "p1", name: "Bob", totalScore: 50 },
    { id: "p2", name: "Alice", totalScore: 10 },
    { id: "p3", name: "Charlie", totalScore: 120 },
  ],
  createdAt: new Date("2025-01-01T12:00:00Z"),
  updatedAt: new Date("2025-01-01T13:00:00Z"),
  currentTurn: 4,
  isActive: false,
  dealerId: "p1",
  rounds: [],
};

describe("share utility", () => {
  const originalShare = navigator.share;
  const originalClipboard = navigator.clipboard;

  afterEach(() => {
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

  describe("getWinner", () => {
    test("returns null when players array is empty", () => {
      expect(getWinner([])).toBeNull();
    });

    test("returns player with lowest score and keeps earlier player on ties", () => {
      expect(getWinner(baseGame.players)?.name).toBe("Alice");
      expect(
        getWinner([
          { id: "p1", name: "Alice", totalScore: 20 },
          { id: "p2", name: "Bob", totalScore: 20 },
        ])?.name,
      ).toBe("Alice");
    });
  });

  describe("formatGameResults", () => {
    test("formats winner and sorted leaderboard with provided URL", () => {
      const result = formatGameResults(
        baseGame,
        "https://unocounter.example.com",
      );

      expect(result).toBe(
        [
          "🃏 UNO Game Results!",
          "🏆 Winner: Alice (10 points)",
          "",
          "Leaderboard:",
          "1. Alice — 10",
          "2. Bob — 50",
          "3. Charlie — 120",
          "",
          "Tracked with UnoCounter: https://unocounter.example.com",
        ].join("\n"),
      );
    });

    test("uses window.location.origin by default", () => {
      const result = formatGameResults(baseGame);
      expect(result).toContain(
        `Tracked with UnoCounter: ${window.location.origin}`,
      );
    });

    test("handles game with no players and empty appUrl", () => {
      const emptyGame: Game = { ...baseGame, players: [] };
      const result = formatGameResults(emptyGame, "");

      expect(result).toBe(
        ["🃏 UNO Game Results!", "", "Tracked with UnoCounter"].join("\n"),
      );
    });
  });

  describe("shareGameSummary", () => {
    test("uses navigator.share when available", async () => {
      const shareMock = jest.fn().mockResolvedValue(undefined);
      const writeTextMock = jest.fn().mockResolvedValue(undefined);

      Object.defineProperty(navigator, "share", {
        configurable: true,
        writable: true,
        value: shareMock,
      });
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        writable: true,
        value: { writeText: writeTextMock },
      });

      const result = await shareGameSummary(baseGame, "https://app.test");

      expect(shareMock).toHaveBeenCalledTimes(1);
      expect(shareMock).toHaveBeenCalledWith({
        title: "UNO Game Results!",
        text: formatGameResults(baseGame, "https://app.test"),
      });
      expect(writeTextMock).not.toHaveBeenCalled();
      expect(result.status).toBe("shared");
    });

    test("handles AbortError gracefully without console errors or clipboard fallback", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const abortError = Object.assign(new Error("Share cancelled"), {
        name: "AbortError",
      });
      const shareMock = jest.fn().mockRejectedValue(abortError);
      const writeTextMock = jest.fn().mockResolvedValue(undefined);

      Object.defineProperty(navigator, "share", {
        configurable: true,
        writable: true,
        value: shareMock,
      });
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        writable: true,
        value: { writeText: writeTextMock },
      });

      const result = await shareGameSummary(baseGame, "https://app.test");

      expect(result.status).toBe("cancelled");
      expect(writeTextMock).not.toHaveBeenCalled();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    test("falls back to clipboard when navigator.share is unavailable", async () => {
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

      const result = await shareGameSummary(baseGame, "https://app.test");

      expect(writeTextMock).toHaveBeenCalledTimes(1);
      expect(writeTextMock).toHaveBeenCalledWith(
        formatGameResults(baseGame, "https://app.test"),
      );
      expect(result.status).toBe("copied");
    });

    test("falls back to clipboard when navigator.share fails with non-AbortError", async () => {
      const shareMock = jest
        .fn()
        .mockRejectedValue(new Error("NotAllowedError"));
      const writeTextMock = jest.fn().mockResolvedValue(undefined);

      Object.defineProperty(navigator, "share", {
        configurable: true,
        writable: true,
        value: shareMock,
      });
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        writable: true,
        value: { writeText: writeTextMock },
      });

      const result = await shareGameSummary(baseGame, "https://app.test");

      expect(writeTextMock).toHaveBeenCalledTimes(1);
      expect(result.status).toBe("copied");
    });

    test("returns error status when clipboard.writeText rejects", async () => {
      const writeTextMock = jest
        .fn()
        .mockRejectedValue(new Error("Clipboard permission denied"));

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

      const result = await shareGameSummary(baseGame, "https://app.test");

      expect(result.status).toBe("error");
    });

    test("returns unsupported when neither share nor clipboard is available", async () => {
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

      const result = await shareGameSummary(baseGame, "https://app.test");

      expect(result.status).toBe("unsupported");
    });
  });
});
