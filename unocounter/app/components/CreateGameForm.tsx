"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "./Button";
import { createGame } from "../lib/storage";
import {
  createPlayerProfile,
  getPlayerProfiles,
} from "../lib/playerStorage";
import { validatePlayerName } from "../lib/playerStats";
import { PlayerProfile } from "../types/player";

interface PlayerSlot {
  name: string;
  profileId?: string;
  saveToProfile: boolean;
}

const createEmptySlot = (): PlayerSlot => ({
  name: "",
  profileId: undefined,
  saveToProfile: false,
});

export default function CreateGameForm() {
  const router = useRouter();
  const [savedProfiles, setSavedProfiles] = useState<PlayerProfile[]>(() =>
    getPlayerProfiles(),
  );
  const [playerSlots, setPlayerSlots] = useState<PlayerSlot[]>([
    createEmptySlot(),
    createEmptySlot(),
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasLimit, setHasLimit] = useState(false);
  const [maxScore, setMaxScore] = useState<number | "">(500);

  const findMatchingProfile = (
    name: string,
    profiles: PlayerProfile[],
  ): PlayerProfile | undefined => {
    const normalized = name.trim().toLowerCase();
    if (!normalized) return undefined;
    return profiles.find(
      (profile) => profile.name.trim().toLowerCase() === normalized,
    );
  };

  const addPlayer = () => {
    setPlayerSlots([...playerSlots, createEmptySlot()]);
  };

  const removePlayer = (index: number) => {
    if (playerSlots.length > 2) {
      setPlayerSlots(playerSlots.filter((_, i) => i !== index));
    }
  };

  const updatePlayerName = (index: number, name: string) => {
    const matchedProfile = findMatchingProfile(name, savedProfiles);
    const updatedSlots = [...playerSlots];
    updatedSlots[index] = {
      name,
      profileId: matchedProfile?.id,
      saveToProfile: matchedProfile
        ? false
        : updatedSlots[index].saveToProfile,
    };
    setPlayerSlots(updatedSlots);
  };

  const toggleSaveToProfile = (index: number, checked: boolean) => {
    const updatedSlots = [...playerSlots];
    updatedSlots[index] = {
      ...updatedSlots[index],
      saveToProfile: checked,
    };
    setPlayerSlots(updatedSlots);
  };

  const toggleSavedProfileSelection = (profile: PlayerProfile) => {
    const existingIndex = playerSlots.findIndex(
      (slot) => slot.profileId === profile.id,
    );

    if (existingIndex !== -1) {
      if (playerSlots.length > 2) {
        setPlayerSlots(playerSlots.filter((_, i) => i !== existingIndex));
      } else {
        const updatedSlots = [...playerSlots];
        updatedSlots[existingIndex] = createEmptySlot();
        setPlayerSlots(updatedSlots);
      }
      return;
    }

    const emptyIndex = playerSlots.findIndex(
      (slot) => slot.name.trim() === "" && !slot.profileId,
    );

    if (emptyIndex !== -1) {
      const updatedSlots = [...playerSlots];
      updatedSlots[emptyIndex] = {
        name: profile.name,
        profileId: profile.id,
        saveToProfile: false,
      };
      setPlayerSlots(updatedSlots);
    } else {
      setPlayerSlots([
        ...playerSlots,
        {
          name: profile.name,
          profileId: profile.id,
          saveToProfile: false,
        },
      ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (playerSlots.some((slot) => slot.name.trim() === "")) {
      alert("Please fill in all player names");
      return;
    }

    // Validate any new names marked to be saved to player profiles
    let currentProfiles = [...savedProfiles];
    const resolvedPlayers: { name: string; profileId?: string }[] = [];

    for (const slot of playerSlots) {
      const trimmedName = slot.name.trim();
      let resolvedProfileId = slot.profileId;

      if (!resolvedProfileId && slot.saveToProfile) {
        const existingMatch = findMatchingProfile(trimmedName, currentProfiles);
        if (existingMatch) {
          resolvedProfileId = existingMatch.id;
        } else {
          const validation = validatePlayerName(trimmedName, currentProfiles);
          if (!validation.valid) {
            alert(validation.error);
            return;
          }
          const created = createPlayerProfile(trimmedName);
          if (created.error || !created.profile) {
            alert(created.error || "Failed to save player profile");
            return;
          }
          resolvedProfileId = created.profile.id;
          currentProfiles = [...currentProfiles, created.profile];
        }
      }

      resolvedPlayers.push({
        name: trimmedName,
        ...(resolvedProfileId ? { profileId: resolvedProfileId } : {}),
      });
    }

    setSavedProfiles(currentProfiles);
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 500));

    try {
      const parsedMaxScore = hasLimit
        ? typeof maxScore === "number" && !Number.isNaN(maxScore)
          ? Math.max(1, maxScore)
          : 500
        : undefined;
      const hasLinkedProfiles = resolvedPlayers.some((p) => p.profileId);

      const newGame = createGame({
        playerNames: resolvedPlayers.map((p) => p.name),
        ...(hasLinkedProfiles ? { players: resolvedPlayers } : {}),
        maxScore: parsedMaxScore,
      });

      router.push(`/games/${newGame.id}`);
    } catch (error) {
      console.error("Error creating game:", error);
      alert("Failed to create game. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
        Create New UNO Game
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {savedProfiles.length > 0 && (
          <div className="space-y-2 pb-3 border-b border-gray-200 dark:border-gray-700">
            <span className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Select Saved Players
            </span>
            <div className="flex flex-wrap gap-2">
              {savedProfiles.map((profile) => {
                const isSelected = playerSlots.some(
                  (slot) => slot.profileId === profile.id,
                );
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => toggleSavedProfileSelection(profile)}
                    aria-pressed={isSelected}
                    className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500"
                        : "bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600"
                    }`}
                  >
                    {isSelected ? `✓ ${profile.name}` : `+ ${profile.name}`}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Player Names
          </label>

          {savedProfiles.length > 0 && (
            <datalist id="saved-player-profiles">
              {savedProfiles.map((profile) => (
                <option key={profile.id} value={profile.name} />
              ))}
            </datalist>
          )}

          {playerSlots.map((slot, index) => {
            const canSaveToProfile =
              slot.name.trim() !== "" && !slot.profileId;

            return (
              <div key={index} className="space-y-1">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={slot.name}
                    onChange={(e) => updatePlayerName(index, e.target.value)}
                    placeholder={`Player ${index + 1}`}
                    list={
                      savedProfiles.length > 0
                        ? "saved-player-profiles"
                        : undefined
                    }
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                    required
                  />
                  {playerSlots.length > 2 && (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={() => removePlayer(index)}
                      className="px-3"
                    >
                      ×
                    </Button>
                  )}
                </div>

                {canSaveToProfile && (
                  <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={slot.saveToProfile}
                      onChange={(e) =>
                        toggleSaveToProfile(index, e.target.checked)
                      }
                      className="h-3.5 w-3.5 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600 rounded"
                    />
                    <span>Save to player profiles</span>
                  </label>
                )}
              </div>
            );
          })}
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={addPlayer}
          className="w-full"
        >
          + Add Player
        </Button>

        {/* Point Limit Option */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <div className="flex items-center">
            <input
              id="set-limit"
              type="checkbox"
              checked={hasLimit}
              onChange={(e) => setHasLimit(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600 rounded"
            />
            <label
              htmlFor="set-limit"
              className="ml-2 block text-sm text-gray-900 dark:text-white font-medium"
            >
              Set maximum score limit
            </label>
          </div>

          {hasLimit && (
            <div className="mt-3">
              <label
                htmlFor="max-score"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Max Score Limit (Game ends when reached)
              </label>
              <input
                id="max-score"
                type="number"
                min="1"
                value={maxScore}
                onChange={(e) => {
                  const val = e.target.value;
                  setMaxScore(val === "" ? "" : parseInt(val, 10));
                }}
                onBlur={() => {
                  if (maxScore === "" || Number.isNaN(maxScore)) {
                    setMaxScore(500);
                  } else {
                    setMaxScore(Math.max(1, maxScore));
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
            </div>
          )}
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Creating Game..." : "Start Game"}
        </Button>
      </form>
    </div>
  );
}
