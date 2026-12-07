import {
  applyFinishedGameToProfiles,
  calculateWinRate,
  getWinningPlayerIds,
  MAX_PLAYER_NAME_LENGTH,
  validatePlayerName,
} from "../../app/lib/playerStats";
import { Game } from "../../app/types/game";
import { PlayerProfile } from "../../app/types/player";

const makeProfile = (
  id: string,
  name: string,
  stats = { gamesPlayed: 0, wins: 0, bestScore: 0, worstScore: 0 },
): PlayerProfile => ({
  id,
  name,
  createdAt: "2026-01-01T00:00:00.000Z",
  stats,
});

const makeGame = (players: Game["players"]): Game => ({
  id: "g1",
  players,
  currentTurn: 2,
  dealerId: players[0]?.id || "",
  rounds: [],
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T01:00:00.000Z"),
  isActive: false,
});

describe("playerStats", () => {
  describe("validatePlayerName", () => {
    const existing = [makeProfile("p1", "Alice"), makeProfile("p2", "Bob")];

    test("rejects empty or whitespace-only names", () => {
      expect(validatePlayerName("", existing)).toEqual({
        valid: false,
        trimmedName: "",
        error: "Player name is required",
      });
      expect(validatePlayerName("   ", existing)).toEqual({
        valid: false,
        trimmedName: "",
        error: "Player name is required",
      });
    });

    test("rejects names longer than 30 characters", () => {
      const longName = "a".repeat(MAX_PLAYER_NAME_LENGTH + 1);
      const result = validatePlayerName(longName, existing);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("30 characters");
    });

    test("accepts names with exactly 30 characters", () => {
      const exactName = "a".repeat(MAX_PLAYER_NAME_LENGTH);
      const result = validatePlayerName(`  ${exactName}  `, existing);
      expect(result).toEqual({
        valid: true,
        trimmedName: exactName,
      });
    });

    test("rejects duplicate names case-insensitively", () => {
      const result = validatePlayerName("  alice ", existing);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("already exists");
    });

    test("allows keeping the same name when excluding current profile ID", () => {
      const result = validatePlayerName("Alice", existing, "p1");
      expect(result).toEqual({
        valid: true,
        trimmedName: "Alice",
      });
    });
  });

  describe("calculateWinRate", () => {
    test("returns 0 when gamesPlayed is 0 or negative", () => {
      expect(calculateWinRate(0, 0)).toBe(0);
      expect(calculateWinRate(2, 0)).toBe(0);
      expect(calculateWinRate(1, -1)).toBe(0);
    });

    test("returns 0 when wins is 0 or negative", () => {
      expect(calculateWinRate(0, 5)).toBe(0);
      expect(calculateWinRate(-1, 5)).toBe(0);
    });

    test("calculates exact and rounded percentages", () => {
      expect(calculateWinRate(5, 5)).toBe(100);
      expect(calculateWinRate(1, 2)).toBe(50);
      expect(calculateWinRate(1, 3)).toBe(33.3);
      expect(calculateWinRate(2, 3)).toBe(66.7);
    });
  });

  describe("getWinningPlayerIds", () => {
    test("returns empty set for empty player list", () => {
      expect(getWinningPlayerIds([])).toEqual(new Set());
    });

    test("returns single winner with lowest totalScore", () => {
      const winners = getWinningPlayerIds([
        { id: "1", name: "Alice", totalScore: 50 },
        { id: "2", name: "Bob", totalScore: 10 },
        { id: "3", name: "Charlie", totalScore: 30 },
      ]);
      expect(winners).toEqual(new Set(["2"]));
    });

    test("returns all tied players sharing lowest totalScore", () => {
      const winners = getWinningPlayerIds([
        { id: "1", name: "Alice", totalScore: 15 },
        { id: "2", name: "Bob", totalScore: 15 },
        { id: "3", name: "Charlie", totalScore: 40 },
      ]);
      expect(winners).toEqual(new Set(["1", "2"]));
    });

    test("handles negative and zero scores", () => {
      const winners = getWinningPlayerIds([
        { id: "1", name: "Alice", totalScore: 0 },
        { id: "2", name: "Bob", totalScore: -5 },
      ]);
      expect(winners).toEqual(new Set(["2"]));
    });
  });

  describe("applyFinishedGameToProfiles", () => {
    test("returns profiles unchanged if game has no players or profiles is empty", () => {
      const profiles = [makeProfile("prof-1", "Alice")];
      expect(applyFinishedGameToProfiles(profiles, makeGame([]))).toEqual(
        profiles,
      );
      expect(
        applyFinishedGameToProfiles(
          [],
          makeGame([{ id: "1", name: "Alice", totalScore: 10 }]),
        ),
      ).toEqual([]);
    });

    test("returns profiles unchanged if no game players have profileId", () => {
      const profiles = [makeProfile("prof-1", "Alice")];
      const game = makeGame([
        { id: "1", name: "Alice", totalScore: 10 },
        { id: "2", name: "Bob", totalScore: 20 },
      ]);
      expect(applyFinishedGameToProfiles(profiles, game)).toEqual(profiles);
    });

    test("initializes bestScore and worstScore on first game even when score > 0", () => {
      const profiles = [
        makeProfile("prof-1", "Alice"),
        makeProfile("prof-2", "Bob"),
      ];
      const game = makeGame([
        { id: "1", name: "Alice", totalScore: 45, profileId: "prof-1" },
        { id: "2", name: "Bob", totalScore: 120, profileId: "prof-2" },
      ]);

      const updated = applyFinishedGameToProfiles(profiles, game);
      expect(updated[0].stats).toEqual({
        gamesPlayed: 1,
        wins: 1,
        bestScore: 45,
        worstScore: 45,
      });
      expect(updated[1].stats).toEqual({
        gamesPlayed: 1,
        wins: 0,
        bestScore: 120,
        worstScore: 120,
      });
    });

    test("updates existing stats and awards wins to all tied 1st-place players", () => {
      const profiles = [
        makeProfile("prof-1", "Alice", {
          gamesPlayed: 2,
          wins: 1,
          bestScore: 20,
          worstScore: 80,
        }),
        makeProfile("prof-2", "Bob", {
          gamesPlayed: 1,
          wins: 0,
          bestScore: 50,
          worstScore: 50,
        }),
        makeProfile("prof-3", "Charlie", {
          gamesPlayed: 1,
          wins: 1,
          bestScore: 10,
          worstScore: 10,
        }),
      ];

      const game = makeGame([
        { id: "1", name: "Alice", totalScore: 15, profileId: "prof-1" },
        { id: "2", name: "Bob", totalScore: 15, profileId: "prof-2" },
        { id: "3", name: "Guest", totalScore: 90 },
      ]);

      const updated = applyFinishedGameToProfiles(profiles, game);
      expect(updated[0].stats).toEqual({
        gamesPlayed: 3,
        wins: 2,
        bestScore: 15,
        worstScore: 80,
      });
      expect(updated[1].stats).toEqual({
        gamesPlayed: 2,
        wins: 1,
        bestScore: 15,
        worstScore: 50,
      });
      // Non-participating profile remains untouched
      expect(updated[2].stats).toEqual({
        gamesPlayed: 1,
        wins: 1,
        bestScore: 10,
        worstScore: 10,
      });
    });
  });
});
