import {
  createPlayerProfile,
  deletePlayerProfile,
  getPlayerProfiles,
  PLAYERS_STORAGE_KEY,
  recordGameStats,
  savePlayerProfiles,
  updatePlayerProfile,
} from "../../app/lib/playerStorage";
import { Game } from "../../app/types/game";

const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
});

describe("playerStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  test("getPlayerProfiles returns empty array when storage is empty", () => {
    expect(getPlayerProfiles()).toEqual([]);
  });

  test("getPlayerProfiles handles corrupted JSON and non-array values gracefully", () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation();

    localStorage.setItem(PLAYERS_STORAGE_KEY, "not-valid-json");
    expect(getPlayerProfiles()).toEqual([]);
    expect(consoleSpy).toHaveBeenCalled();

    localStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify({ foo: "bar" }));
    expect(getPlayerProfiles()).toEqual([]);

    consoleSpy.mockRestore();
  });

  test("savePlayerProfiles handles storage errors gracefully", () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation();
    const setItemSpy = jest
      .spyOn(localStorage, "setItem")
      .mockImplementation(() => {
        throw new Error("Quota exceeded");
      });

    savePlayerProfiles([]);
    expect(consoleSpy).toHaveBeenCalled();

    setItemSpy.mockRestore();
    consoleSpy.mockRestore();
  });

  test("creates, renames, and deletes player profiles under isolated key", () => {
    localStorage.setItem("unocounter_games", JSON.stringify([{ id: "g1" }]));

    const created = createPlayerProfile("  Alice  ");
    expect(created.error).toBeUndefined();
    expect(created.profile?.name).toBe("Alice");
    expect(created.profile?.stats).toEqual({
      gamesPlayed: 0,
      wins: 0,
      bestScore: 0,
      worstScore: 0,
    });

    const duplicate = createPlayerProfile("alice");
    expect(duplicate.error).toBe("A player profile with this name already exists");

    const id = created.profile!.id;
    const renamed = updatePlayerProfile(id, "Alice Updated");
    expect(renamed.error).toBeUndefined();
    expect(renamed.profile?.name).toBe("Alice Updated");

    const missing = updatePlayerProfile("non-existent", "Bob");
    expect(missing.error).toBe("Player profile not found");

    const invalidRename = updatePlayerProfile(id, "");
    expect(invalidRename.error).toBe("Player name is required");

    expect(deletePlayerProfile("non-existent")).toBe(false);
    expect(deletePlayerProfile(id)).toBe(true);
    expect(getPlayerProfiles()).toEqual([]);

    // Historical games key remains completely untouched
    expect(localStorage.getItem("unocounter_games")).toBe(
      JSON.stringify([{ id: "g1" }]),
    );
  });

  test("recordGameStats updates persisted profiles", () => {
    const alice = createPlayerProfile("Alice").profile!;
    const bob = createPlayerProfile("Bob").profile!;

    const finishedGame: Game = {
      id: "g1",
      players: [
        { id: "gp1", name: "Alice", totalScore: 10, profileId: alice.id },
        { id: "gp2", name: "Bob", totalScore: 45, profileId: bob.id },
      ],
      currentTurn: 3,
      dealerId: "gp1",
      rounds: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: false,
    };

    recordGameStats(finishedGame);

    const profiles = getPlayerProfiles();
    expect(profiles[0].stats).toEqual({
      gamesPlayed: 1,
      wins: 1,
      bestScore: 10,
      worstScore: 10,
    });
    expect(profiles[1].stats).toEqual({
      gamesPlayed: 1,
      wins: 0,
      bestScore: 45,
      worstScore: 45,
    });
  });
});
