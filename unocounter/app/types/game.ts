export interface Player {
  id: string;
  name: string;
  totalScore: number;
  profileId?: string;
}

export interface Round {
  turnNumber: number;
  scores: { playerId: string; score: number }[];
  timestamp: Date;
}

export interface Game {
  id: string;
  players: Player[];
  currentTurn: number;
  dealerId: string;
  rounds: Round[];
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  maxScore?: number;
  statsRecorded?: boolean;
}

export interface CreateGamePlayerInput {
  name: string;
  profileId?: string;
}

export interface CreateGameData {
  playerNames: string[];
  players?: CreateGamePlayerInput[];
  maxScore?: number;
}

export interface AddRoundData {
  scores: { playerId: string; score: number }[];
}
