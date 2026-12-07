import { Game, Player } from "../types/game";
import { PlayerNameValidationResult, PlayerProfile } from "../types/player";

export const MAX_PLAYER_NAME_LENGTH = 30;

/**
 * Validates a player profile name for non-emptiness, max length (30 chars),
 * and case-insensitive uniqueness among existing profiles.
 */
export function validatePlayerName(
  name: string,
  existingProfiles: PlayerProfile[],
  excludeProfileId?: string,
): PlayerNameValidationResult {
  const trimmedName = name.trim();

  if (!trimmedName) {
    return {
      valid: false,
      trimmedName,
      error: "Player name is required",
    };
  }

  if (trimmedName.length > MAX_PLAYER_NAME_LENGTH) {
    return {
      valid: false,
      trimmedName,
      error: `Player name must be ${MAX_PLAYER_NAME_LENGTH} characters or less`,
    };
  }

  const normalized = trimmedName.toLowerCase();
  const isDuplicate = existingProfiles.some(
    (profile) =>
      profile.id !== excludeProfileId &&
      profile.name.trim().toLowerCase() === normalized,
  );

  if (isDuplicate) {
    return {
      valid: false,
      trimmedName,
      error: "A player profile with this name already exists",
    };
  }

  return {
    valid: true,
    trimmedName,
  };
}

/**
 * Calculates win rate percentage rounded to one decimal place.
 * Returns 0 when gamesPlayed or wins is 0 or negative.
 */
export function calculateWinRate(wins: number, gamesPlayed: number): number {
  if (gamesPlayed <= 0 || wins <= 0) {
    return 0;
  }

  return Math.round((wins / gamesPlayed) * 1000) / 10;
}

/**
 * Returns the IDs of all players tied for 1st place (lowest totalScore).
 */
export function getWinningPlayerIds(players: Player[]): Set<string> {
  if (players.length === 0) {
    return new Set();
  }

  const minScore = Math.min(...players.map((player) => player.totalScore));
  return new Set(
    players
      .filter((player) => player.totalScore === minScore)
      .map((player) => player.id),
  );
}

/**
 * Purely applies a finished game's results to the saved player profiles list.
 * Matches participating players by `profileId`.
 */
export function applyFinishedGameToProfiles(
  profiles: PlayerProfile[],
  game: Game,
): PlayerProfile[] {
  if (game.players.length === 0 || profiles.length === 0) {
    return profiles;
  }

  const winningPlayerIds = getWinningPlayerIds(game.players);
  const participantsByProfileId = new Map<string, Player>();

  for (const player of game.players) {
    if (player.profileId && !participantsByProfileId.has(player.profileId)) {
      participantsByProfileId.set(player.profileId, player);
    }
  }

  if (participantsByProfileId.size === 0) {
    return profiles;
  }

  return profiles.map((profile) => {
    const participant = participantsByProfileId.get(profile.id);
    if (!participant) {
      return profile;
    }

    const { stats } = profile;
    const isFirstGame = stats.gamesPlayed === 0;
    const finalScore = participant.totalScore;
    const won = winningPlayerIds.has(participant.id);

    return {
      ...profile,
      stats: {
        gamesPlayed: stats.gamesPlayed + 1,
        wins: stats.wins + (won ? 1 : 0),
        bestScore: isFirstGame
          ? finalScore
          : Math.min(stats.bestScore, finalScore),
        worstScore: isFirstGame
          ? finalScore
          : Math.max(stats.worstScore, finalScore),
      },
    };
  });
}
