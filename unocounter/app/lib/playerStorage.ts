import { Game } from "../types/game";
import {
  PlayerProfile,
  PlayerProfileMutationResult,
} from "../types/player";
import {
  applyFinishedGameToProfiles,
  validatePlayerName,
} from "./playerStats";

export const PLAYERS_STORAGE_KEY = "uno_players_stats";

const generateProfileId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

/**
 * Loads all saved player profiles from LocalStorage.
 */
export const getPlayerProfiles = (): PlayerProfile[] => {
  if (typeof window === "undefined") return [];

  try {
    const stored = localStorage.getItem(PLAYERS_STORAGE_KEY);
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    return parsed;
  } catch (error) {
    console.error("Error loading player profiles:", error);
    return [];
  }
};

/**
 * Persists all player profiles to LocalStorage.
 */
export const savePlayerProfiles = (profiles: PlayerProfile[]): void => {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(profiles));
  } catch (error) {
    console.error("Error saving player profiles:", error);
  }
};

/**
 * Creates and persists a new player profile after validating the name.
 */
export const createPlayerProfile = (
  name: string,
): PlayerProfileMutationResult => {
  const profiles = getPlayerProfiles();
  const validation = validatePlayerName(name, profiles);

  if (!validation.valid) {
    return { error: validation.error };
  }

  const newProfile: PlayerProfile = {
    id: generateProfileId(),
    name: validation.trimmedName,
    createdAt: new Date().toISOString(),
    stats: {
      gamesPlayed: 0,
      wins: 0,
      bestScore: 0,
      worstScore: 0,
    },
  };

  savePlayerProfiles([...profiles, newProfile]);
  return { profile: newProfile };
};

/**
 * Renames an existing player profile after validating the new name.
 */
export const updatePlayerProfile = (
  id: string,
  name: string,
): PlayerProfileMutationResult => {
  const profiles = getPlayerProfiles();
  const targetIndex = profiles.findIndex((profile) => profile.id === id);

  if (targetIndex === -1) {
    return { error: "Player profile not found" };
  }

  const validation = validatePlayerName(name, profiles, id);
  if (!validation.valid) {
    return { error: validation.error };
  }

  const updatedProfile: PlayerProfile = {
    ...profiles[targetIndex],
    name: validation.trimmedName,
  };

  const updatedProfiles = [...profiles];
  updatedProfiles[targetIndex] = updatedProfile;
  savePlayerProfiles(updatedProfiles);

  return { profile: updatedProfile };
};

/**
 * Deletes a player profile from LocalStorage without modifying historical game logs.
 */
export const deletePlayerProfile = (id: string): boolean => {
  const profiles = getPlayerProfiles();
  const filtered = profiles.filter((profile) => profile.id !== id);

  if (filtered.length === profiles.length) {
    return false;
  }

  savePlayerProfiles(filtered);
  return true;
};

/**
 * Updates lifetime statistics for all profiled players in a finished game.
 */
export const recordGameStats = (game: Game): PlayerProfile[] => {
  const profiles = getPlayerProfiles();
  const updatedProfiles = applyFinishedGameToProfiles(profiles, game);
  savePlayerProfiles(updatedProfiles);
  return updatedProfiles;
};
