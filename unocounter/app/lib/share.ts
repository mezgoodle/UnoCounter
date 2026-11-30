import { Game, Player } from "../types/game";

export type ShareStatus =
  | "shared"
  | "copied"
  | "cancelled"
  | "unsupported"
  | "error";

export interface ShareResult {
  status: ShareStatus;
  text: string;
}

/**
 * Returns the current UNO winner (lowest totalScore; ties keep the earlier player).
 */
export function getWinner(players: Player[]): Player | null {
  if (!players.length) return null;
  return players.reduce((prev, current) =>
    prev.totalScore <= current.totalScore ? prev : current,
  );
}

/**
 * Formats a completed UNO game into a shareable leaderboard summary.
 * Lower scores win in UNO, so players are ranked by ascending totalScore.
 */
export function formatGameResults(game: Game, appUrl?: string): string {
  const resolvedUrl =
    appUrl !== undefined
      ? appUrl
      : typeof window !== "undefined"
        ? window.location.origin
        : "";

  const sortedPlayers = [...game.players].sort(
    (a, b) => a.totalScore - b.totalScore,
  );
  const winner = sortedPlayers[0];

  const lines: string[] = ["🃏 UNO Game Results!"];

  if (winner) {
    lines.push(`🏆 Winner: ${winner.name} (${winner.totalScore} points)`);
    lines.push("");
    lines.push("Leaderboard:");
    sortedPlayers.forEach((player, index) => {
      lines.push(`${index + 1}. ${player.name} — ${player.totalScore}`);
    });
  }

  lines.push("");
  lines.push(
    resolvedUrl
      ? `Tracked with UnoCounter: ${resolvedUrl}`
      : "Tracked with UnoCounter",
  );

  return lines.join("\n");
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

/**
 * Shares a game summary via the Web Share API when available,
 * falling back to copying the formatted summary to the clipboard.
 */
export async function shareGameSummary(
  game: Game,
  appUrl?: string,
): Promise<ShareResult> {
  const text = formatGameResults(game, appUrl);
  const nav = typeof navigator !== "undefined" ? navigator : undefined;

  if (nav && typeof nav.share === "function") {
    try {
      await nav.share({
        title: "UNO Game Results!",
        text,
      });
      return { status: "shared", text };
    } catch (error) {
      if (isAbortError(error)) {
        return { status: "cancelled", text };
      }
      // Fall through to clipboard fallback if native share failed unexpectedly
    }
  }

  if (nav?.clipboard && typeof nav.clipboard.writeText === "function") {
    try {
      await nav.clipboard.writeText(text);
      return { status: "copied", text };
    } catch {
      return { status: "error", text };
    }
  }

  return { status: "unsupported", text };
}
