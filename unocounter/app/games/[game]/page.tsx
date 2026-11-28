"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Button from "../../components/Button";
import Calculator from "../../components/Calculator";
import ScoreChart from "../../components/ScoreChart";
import ThemeToggle from "../../components/ThemeToggle";
import Toast from "../../components/Toast";
import { useShareResults } from "../../hooks/useShareResults";
import { Game } from "../../types/game";
import {
  getGame,
  addRound,
  endGame,
  undoLastRound,
  addPlayer,
} from "../../lib/storage";

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [showScoreForm, setShowScoreForm] = useState(false);
  const [showAddPlayerForm, setShowAddPlayerForm] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerStartingScore, setNewPlayerStartingScore] = useState("0");
  const [roundScores, setRoundScores] = useState<{
    [playerId: string]: number;
  }>({});
  const [activeCalculatorPlayerId, setActiveCalculatorPlayerId] = useState<
    string | null
  >(null);
  const { shareResults, toastMessage, isSharing, clearToast } =
    useShareResults();

  const gameId = params.game as string;

  useEffect(() => {
    const loadGame = () => {
      const loadedGame = getGame(gameId);
      if (!loadedGame) {
        alert("Game not found");
        router.push("/");
        return;
      }
      setGame(loadedGame);
      setLoading(false);

      // Initialize round scores with 0 for all players
      const initialScores: { [playerId: string]: number } = {};
      loadedGame.players.forEach((player) => {
        initialScores[player.id] = 0;
      });
      setRoundScores(initialScores);
    };

    loadGame();
  }, [gameId, router]);

  const handleScoreChange = (playerId: string, score: string) => {
    const numScore = parseInt(score) || 0;
    setRoundScores((prev) => ({
      ...prev,
      [playerId]: numScore,
    }));
  };

  const handleCalculatorApply = (val: number) => {
    if (activeCalculatorPlayerId) {
      setRoundScores((prev) => ({
        ...prev,
        [activeCalculatorPlayerId]: val,
      }));
      setActiveCalculatorPlayerId(null);
    }
  };

  const handleSubmitRound = () => {
    if (!game) return;

    const scores = Object.entries(roundScores).map(([playerId, score]) => ({
      playerId,
      score,
    }));

    const updatedGame = addRound(gameId, { scores });
    if (updatedGame) {
      setGame(updatedGame);
      setShowScoreForm(false);

      // Reset round scores
      const resetScores: { [playerId: string]: number } = {};
      updatedGame.players.forEach((player) => {
        resetScores[player.id] = 0;
      });
      setRoundScores(resetScores);
    }
  };

  const handleAddPlayer = () => {
    if (!game) return;
    const startingScore = parseInt(newPlayerStartingScore, 10) || 0;
    const updatedGame = addPlayer(gameId, newPlayerName, startingScore);
    if (updatedGame) {
      setGame(updatedGame);
      setShowAddPlayerForm(false);
      setNewPlayerName("");
      setNewPlayerStartingScore("0");
      const updatedScores = { ...roundScores };
      const addedPlayer = updatedGame.players[updatedGame.players.length - 1];
      updatedScores[addedPlayer.id] = 0;
      setRoundScores(updatedScores);
    }
  };

  const handleEndGame = () => {
    if (!game || !confirm("Are you sure you want to end this game?")) return;

    const updatedGame = endGame(gameId);
    if (updatedGame) {
      setGame(updatedGame);
    }
  };

  const handleUndoLastRound = () => {
    if (!game) return;
    if (game.rounds.length === 0) {
      alert("No rounds to undo yet.");
      return;
    }
    if (!confirm("Undo the most recent round?")) return;

    const updatedGame = undoLastRound(gameId);
    if (updatedGame) {
      setGame(updatedGame);
      const resetScores: { [playerId: string]: number } = {};
      updatedGame.players.forEach((player) => {
        resetScores[player.id] = 0;
      });
      setRoundScores(resetScores);
      setShowScoreForm(false);
    }
  };

  const DealerBadge = () => (
    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
      Dealer
    </span>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl text-gray-900 dark:text-white">Loading...</div>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl text-red-600 dark:text-red-400 mb-4">Game not found</div>
          <Link href="/">
            <Button>Go Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  const getWinner = () => {
    if (!game.players.length) return null;
    return game.players.reduce(
      (prev: Game["players"][0], current: Game["players"][0]) =>
        prev.totalScore <= current.totalScore ? prev : current,
    );
  };

  const winner = getWinner();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div className="w-full md:w-auto">
            <div className="flex justify-between items-center">
              <Link
                href="/"
                className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 mb-2 inline-block"
              >
                ← Back to Games
              </Link>
              <div className="md:hidden">
                <ThemeToggle />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              UNO Game #{game.id.slice(-6)}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Created {new Date(game.createdAt).toLocaleDateString()}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 w-full md:w-auto md:flex md:gap-3 md:items-center">
            {game.isActive ? (
              <>
                <Button
                  variant="secondary"
                  onClick={() => setShowScoreForm(!showScoreForm)}
                  className="w-full md:w-auto"
                >
                  {showScoreForm ? "Cancel" : "Add Round Scores"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleUndoLastRound}
                  disabled={game.rounds.length === 0}
                  className="w-full md:w-auto"
                >
                  Undo Last Round
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setShowAddPlayerForm(!showAddPlayerForm)}
                  className="w-full md:w-auto"
                >
                  {showAddPlayerForm ? "Cancel Add Player" : "Add Player"}
                </Button>
                <Button
                  variant="danger"
                  onClick={handleEndGame}
                  className="w-full md:w-auto"
                >
                  End Game
                </Button>
              </>
            ) : (
              game.rounds.length > 0 && (
                <Button
                  variant="secondary"
                  onClick={handleUndoLastRound}
                  className="w-full md:w-auto"
                >
                  Undo Last Round (Resume Game)
                </Button>
              )
            )}
            <div className="hidden md:block">
              <ThemeToggle />
            </div>
          </div>
        </div>

        {/* Game Status */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Game Status</h2>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                game.isActive
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
              }`}
            >
              {game.isActive ? "Active" : "Finished"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-600 dark:text-gray-400">Current Turn:</span>
              <span className="ml-2 font-medium text-gray-900 dark:text-white">{game.currentTurn}</span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-gray-400">Total Rounds:</span>
              <span className="ml-2 font-medium text-gray-900 dark:text-white">{game.rounds.length}</span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-gray-400">Players:</span>
              <span className="ml-2 font-medium text-gray-900 dark:text-white">{game.players.length}</span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-gray-400">Points Limit:</span>
              <span className="ml-2 font-medium text-gray-900 dark:text-white">
                {game.maxScore !== undefined ? `${game.maxScore} pts` : "None"}
              </span>
            </div>
          </div>
        </div>

        {/* Final Game Summary */}
        {!game.isActive && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg shadow-md p-6 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">
                  Final Game Summary
                </h2>
                {winner ? (
                  <p className="text-yellow-800 dark:text-yellow-200 font-medium">
                    🏆 Winner: <strong>{winner.name}</strong> ({winner.totalScore} points)
                  </p>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">
                    Game completed with {game.rounds.length} rounds.
                  </p>
                )}
              </div>
              <Button
                variant="primary"
                onClick={() => void shareResults(game)}
                disabled={isSharing}
                className="w-full sm:w-auto"
              >
                Share
              </Button>
            </div>
          </div>
        )}

        {/* Score Form */}
        {showScoreForm && game.isActive && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Round {game.currentTurn} Scores
            </h3>

            <div className="space-y-4">
              {game.players.map((player) => (
                <div key={player.id} className="flex items-center gap-4">
                  <label className="flex-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                    {player.name}
                    {game.dealerId === player.id && <DealerBadge />}
                  </label>
                  <div className="flex gap-2 w-full">
                    <input
                      type="number"
                      value={roundScores[player.id] || ""}
                      onChange={(e) =>
                        handleScoreChange(player.id, e.target.value)
                      }
                      placeholder="0"
                      className="w-24 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                    <Button
                      variant="secondary"
                      onClick={() => setActiveCalculatorPlayerId(player.id)}
                      className="!px-3"
                    >
                      🧮
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex gap-3">
              <Button onClick={handleSubmitRound}>Submit Round</Button>
              <Button
                variant="secondary"
                onClick={() => setShowScoreForm(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {showAddPlayerForm && game.isActive && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Add Player
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Player Name
                </label>
                <input
                  type="text"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder="Enter player name"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Starting Score
                </label>
                <input
                  type="number"
                  value={newPlayerStartingScore}
                  onChange={(e) => setNewPlayerStartingScore(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <Button
                onClick={handleAddPlayer}
                disabled={!newPlayerName.trim()}
              >
                Add Player
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowAddPlayerForm(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {activeCalculatorPlayerId && (
          <Calculator
            initialValue={roundScores[activeCalculatorPlayerId] || 0}
            onClose={() => setActiveCalculatorPlayerId(null)}
            onApply={(value) => handleCalculatorApply(value)}
          />
        )}

        {/* Player Scores */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Player Scores
          </h2>

          <div className="space-y-3">
            {game.players.map((player: Game["players"][0], index: number) => (
              <div
                key={player.id}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-gray-400 dark:text-gray-500 w-8">
                    {index + 1}
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {player.name}
                  </span>
                  {game.dealerId === player.id && <DealerBadge />}
                  {winner?.id === player.id && (
                    <span className="text-yellow-600">🏆</span>
                  )}
                </div>
                <span className="text-xl font-bold text-gray-900 dark:text-white">
                  {player.totalScore}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Score Progression Chart */}
        <ScoreChart game={game} />

        {/* Round History */}
        {game.rounds.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Round History
            </h2>

            <div className="space-y-4">
              {game.rounds
                .slice()
                .reverse()
                .map((round: Game["rounds"][0]) => (
                  <div
                    key={round.turnNumber}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                  >
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-medium text-gray-900 dark:text-white">
                        Round {round.turnNumber}
                      </h3>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {new Date(round.timestamp).toLocaleTimeString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {round.scores.map(
                        (score: { playerId: string; score: number }) => {
                          const player = game.players.find(
                            (p: Game["players"][0]) => p.id === score.playerId,
                          );
                          return (
                            <div key={score.playerId} className="text-sm">
                              <span className="text-gray-600 dark:text-gray-400">
                                {player?.name}:
                              </span>
                              <span className="ml-1 font-medium text-gray-900 dark:text-white">
                                {score.score}
                              </span>
                            </div>
                          );
                        },
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
      <Toast message={toastMessage} onDismiss={clearToast} />
    </div>
  );
}
