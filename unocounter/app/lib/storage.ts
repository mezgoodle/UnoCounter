import {
  Game,
  CreateGameData,
  CreateGamePlayerInput,
  AddRoundData,
  Round,
} from "../types/game";
import { recordGameStats } from "./playerStorage";

const GAMES_STORAGE_KEY = "unocounter_games";

// Generate unique ID for games
export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Get all games from storage
export const getGames = (): Game[] => {
  if (typeof window === "undefined") return [];

  try {
    const stored = localStorage.getItem(GAMES_STORAGE_KEY);
    if (!stored) return [];

    const games = JSON.parse(stored);
    // Convert date strings back to Date objects
    return games.map((game: Game) => ({
      ...game,
      dealerId: game.dealerId || game.players[0]?.id || "",
      createdAt: new Date(game.createdAt),
      updatedAt: new Date(game.updatedAt),
      rounds: game.rounds.map((round: Round) => ({
        ...round,
        timestamp: new Date(round.timestamp),
      })),
    }));
  } catch (error) {
    console.error("Error loading games:", error);
    return [];
  }
};

// Save all games to storage
export const saveGames = (games: Game[]): void => {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(GAMES_STORAGE_KEY, JSON.stringify(games));
  } catch (error) {
    console.error("Error saving games:", error);
  }
};

// Create a new game
export const createGame = (data: CreateGameData): Game => {
  const games = getGames();

  const normalizedMaxScore =
    typeof data.maxScore === "number" && Number.isFinite(data.maxScore) && data.maxScore > 0
      ? data.maxScore
      : undefined;

  const playerInputs: CreateGamePlayerInput[] =
    data.players && data.players.length > 0
      ? data.players
      : data.playerNames.map((name) => ({ name }));

  const newGame: Game = {
    id: generateId(),
    players: playerInputs.map((player) => ({
      id: generateId(),
      name: player.name,
      totalScore: 0,
      ...(player.profileId ? { profileId: player.profileId } : {}),
    })),
    currentTurn: 1,
    dealerId: "",
    rounds: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    isActive: true,
    maxScore: normalizedMaxScore,
  };

  if (newGame.players.length > 0) {
    const randomPlayerIndex = Math.floor(
      Math.random() * newGame.players.length,
    );
    newGame.dealerId = newGame.players[randomPlayerIndex].id;
  }

  games.push(newGame);
  saveGames(games);

  return newGame;
};

export const getGame = (id: string): Game | null => {
  const games = getGames();
  return games.find((game) => game.id === id) || null;
};

export const addPlayer = (
  gameId: string,
  name: string,
  startingScore = 0,
): Game | null => {
  const games = getGames();
  const gameIndex = games.findIndex((game) => game.id === gameId);

  if (gameIndex === -1) return null;

  const trimmedName = name.trim();
  if (!trimmedName) return null;

  const game = games[gameIndex];
  const newPlayerId = generateId();
  const updatedPlayers = [
    ...game.players,
    {
      id: newPlayerId,
      name: trimmedName,
      totalScore: startingScore,
    },
  ];

  const updatedGame: Game = {
    ...game,
    players: updatedPlayers,
    dealerId: game.dealerId || newPlayerId,
    updatedAt: new Date(),
  };

  games[gameIndex] = updatedGame;
  saveGames(games);

  return updatedGame;
};
export const addRound = (gameId: string, data: AddRoundData): Game | null => {
  const games = getGames();
  const gameIndex = games.findIndex((game) => game.id === gameId);

  if (gameIndex === -1) return null;

  const game = games[gameIndex];
  if (!game.isActive) return null;
  const newRound = {
    turnNumber: game.currentTurn,
    scores: data.scores,
    timestamp: new Date(),
  };

  const updatedPlayers = game.players.map((player) => {
    const roundScore = data.scores.find(
      (score) => score.playerId === player.id,
    );
    return {
      ...player,
      totalScore: player.totalScore + (roundScore?.score || 0),
    };
  });

  let nextDealerId = game.dealerId;
  if (game.dealerId) {
    const currentDealerIndex = game.players.findIndex(
      (p) => p.id === game.dealerId,
    );
    if (currentDealerIndex !== -1) {
      const nextDealerIndex = (currentDealerIndex + 1) % game.players.length;
      nextDealerId = game.players[nextDealerIndex].id;
    } else if (game.players.length > 0) {
      nextDealerId = game.players[0].id;
    }
  }

  const hasReachedMaxScore = game.maxScore !== undefined &&
    updatedPlayers.some((player) => player.totalScore >= (game.maxScore as number));
  const shouldRecordStats =
    game.isActive && hasReachedMaxScore && !game.statsRecorded;

  const updatedGame: Game = {
    ...game,
    players: updatedPlayers,
    currentTurn: game.currentTurn + 1,
    dealerId: nextDealerId,
    rounds: [...game.rounds, newRound],
    isActive: hasReachedMaxScore ? false : game.isActive,
    ...(shouldRecordStats ? { statsRecorded: true } : {}),
    updatedAt: new Date(),
  };

  games[gameIndex] = updatedGame;
  saveGames(games);

  if (shouldRecordStats) {
    recordGameStats(updatedGame);
  }

  return updatedGame;
};

export const undoLastRound = (gameId: string): Game | null => {
  const games = getGames();
  const gameIndex = games.findIndex((game) => game.id === gameId);

  if (gameIndex === -1) return null;

  const game = games[gameIndex];
  if (game.rounds.length === 0) return game;

  const lastRound = game.rounds[game.rounds.length - 1];
  const updatedPlayers = game.players.map((player) => {
    const roundScore = lastRound.scores.find(
      (score) => score.playerId === player.id,
    );
    return {
      ...player,
      totalScore: player.totalScore - (roundScore?.score || 0),
    };
  });

  let previousDealerId = game.dealerId;
  if (game.dealerId && game.players.length > 0) {
    const currentDealerIndex = game.players.findIndex(
      (player) => player.id === game.dealerId,
    );
    if (currentDealerIndex !== -1) {
      const previousDealerIndex =
        (currentDealerIndex - 1 + game.players.length) % game.players.length;
      previousDealerId = game.players[previousDealerIndex].id;
    }
  }

  const hasReachedMaxScoreAfterUndo = game.maxScore !== undefined &&
    updatedPlayers.some((player) => player.totalScore >= (game.maxScore as number));

  const updatedGame: Game = {
    ...game,
    players: updatedPlayers,
    currentTurn: Math.max(1, game.currentTurn - 1),
    dealerId: previousDealerId,
    rounds: game.rounds.slice(0, -1),
    isActive: hasReachedMaxScoreAfterUndo ? false : true,
    updatedAt: new Date(),
  };

  games[gameIndex] = updatedGame;
  saveGames(games);

  return updatedGame;
};

export const endGame = (gameId: string): Game | null => {
  const games = getGames();
  const gameIndex = games.findIndex((game) => game.id === gameId);

  if (gameIndex === -1) return null;

  const game = games[gameIndex];
  const shouldRecordStats = game.isActive && !game.statsRecorded;

  const updatedGame: Game = {
    ...game,
    isActive: false,
    ...(shouldRecordStats ? { statsRecorded: true } : {}),
    updatedAt: new Date(),
  };

  games[gameIndex] = updatedGame;
  saveGames(games);

  if (shouldRecordStats) {
    recordGameStats(updatedGame);
  }

  return updatedGame;
};

export const deleteGame = (gameId: string): boolean => {
  const games = getGames();
  const filteredGames = games.filter((game) => game.id !== gameId);

  if (filteredGames.length === games.length) return false;

  saveGames(filteredGames);
  return true;
};
