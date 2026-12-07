export interface PlayerProfileStats {
  gamesPlayed: number;
  wins: number;
  bestScore: number;
  worstScore: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  createdAt: string;
  stats: PlayerProfileStats;
}

export interface PlayerNameValidationResult {
  valid: boolean;
  trimmedName: string;
  error?: string;
}

export interface PlayerProfileMutationResult {
  profile?: PlayerProfile;
  error?: string;
}
