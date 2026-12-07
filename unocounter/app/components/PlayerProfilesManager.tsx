"use client";

import React, { useState } from "react";
import Button from "./Button";
import { PlayerProfile } from "../types/player";
import {
  createPlayerProfile,
  deletePlayerProfile,
  getPlayerProfiles,
  updatePlayerProfile,
} from "../lib/playerStorage";
import {
  calculateWinRate,
  MAX_PLAYER_NAME_LENGTH,
} from "../lib/playerStats";

export default function PlayerProfilesManager() {
  const [profiles, setProfiles] = useState<PlayerProfile[]>(() =>
    getPlayerProfiles(),
  );
  const [newName, setNewName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const result = createPlayerProfile(newName);

    if (result.error) {
      setCreateError(result.error);
      return;
    }

    setProfiles(getPlayerProfiles());
    setNewName("");
    setCreateError(null);
  };

  const startEditing = (profile: PlayerProfile) => {
    setEditingId(profile.id);
    setEditName(profile.name);
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditName("");
    setEditError(null);
  };

  const handleSaveEdit = (id: string) => {
    const result = updatePlayerProfile(id, editName);
    if (result.error) {
      setEditError(result.error);
      return;
    }

    setProfiles(getPlayerProfiles());
    setEditingId(null);
    setEditName("");
    setEditError(null);
  };

  const handleDelete = (profile: PlayerProfile) => {
    if (
      !confirm(
        `Delete player profile "${profile.name}"? Their lifetime stats will be removed, but historical game logs will be preserved.`,
      )
    ) {
      return;
    }

    if (deletePlayerProfile(profile.id)) {
      setProfiles(getPlayerProfiles());
      if (editingId === profile.id) {
        cancelEditing();
      }
    }
  };

  const sortedProfiles = [...profiles].sort((a, b) => {
    if (b.stats.wins !== a.stats.wins) {
      return b.stats.wins - a.stats.wins;
    }
    const winRateDiff =
      calculateWinRate(b.stats.wins, b.stats.gamesPlayed) -
      calculateWinRate(a.stats.wins, a.stats.gamesPlayed);
    if (winRateDiff !== 0) {
      return winRateDiff;
    }
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="space-y-8">
      {/* Create Profile Form */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Add New Player Profile
        </h2>
        <form onSubmit={handleCreate} className="space-y-3" noValidate>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <input
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (createError) setCreateError(null);
                }}
                placeholder="Enter player name"
                aria-label="New player profile name"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
              />
              <div className="mt-1 flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
                <span>Max {MAX_PLAYER_NAME_LENGTH} characters</span>
                <span>
                  {newName.trim().length}/{MAX_PLAYER_NAME_LENGTH}
                </span>
              </div>
            </div>
            <Button type="submit" className="sm:self-start">
              Add Profile
            </Button>
          </div>
          {createError && (
            <p
              role="alert"
              className="text-sm text-red-600 dark:text-red-400"
            >
              {createError}
            </p>
          )}
        </form>
      </div>

      {/* Profiles List */}
      {sortedProfiles.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
          <div className="text-5xl mb-3">👥</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            No player profiles yet
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Create a profile above to reuse player names and track lifetime UNO
            statistics.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Saved Players ({sortedProfiles.length})
          </h2>
          <div className="grid grid-cols-1 gap-4">
            {sortedProfiles.map((profile) => {
              const { gamesPlayed, wins, bestScore, worstScore } =
                profile.stats;
              const winRate = calculateWinRate(wins, gamesPlayed);
              const isEditing = editingId === profile.id;

              return (
                <div
                  key={profile.id}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    {isEditing ? (
                      <div className="flex-1 space-y-2">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => {
                              setEditName(e.target.value);
                              if (editError) setEditError(null);
                            }}
                            aria-label={`Edit name for ${profile.name}`}
                            className="flex-1 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleSaveEdit(profile.id)}
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={cancelEditing}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                        {editError && (
                          <p
                            role="alert"
                            className="text-sm text-red-600 dark:text-red-400"
                          >
                            {editError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {profile.name}
                          </h3>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Added{" "}
                            {new Date(profile.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => startEditing(profile)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleDelete(profile)}
                          >
                            Delete
                          </Button>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="p-3 rounded-md bg-gray-50 dark:bg-gray-700/50">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Games Played
                      </div>
                      <div className="text-lg font-bold text-gray-900 dark:text-white">
                        {gamesPlayed}
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-gray-50 dark:bg-gray-700/50">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Wins
                      </div>
                      <div className="text-lg font-bold text-gray-900 dark:text-white">
                        {wins}
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-gray-50 dark:bg-gray-700/50">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Win Rate
                      </div>
                      <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                        {winRate}%
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-gray-50 dark:bg-gray-700/50">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Best Score
                      </div>
                      <div className="text-lg font-bold text-green-600 dark:text-green-400">
                        {gamesPlayed > 0 ? bestScore : "—"}
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-gray-50 dark:bg-gray-700/50 col-span-2 sm:col-span-1">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Worst Score
                      </div>
                      <div className="text-lg font-bold text-red-600 dark:text-red-400">
                        {gamesPlayed > 0 ? worstScore : "—"}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
