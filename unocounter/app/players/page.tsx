"use client";

import React from "react";
import Link from "next/link";
import ThemeToggle from "../components/ThemeToggle";
import PlayerProfilesManager from "../components/PlayerProfilesManager";

export default function PlayersPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <Link
            href="/"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
          >
            ← Back to Games
          </Link>
          <ThemeToggle />
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            👥 Player Profiles
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage saved players and view lifetime UNO statistics.
          </p>
        </div>

        <PlayerProfilesManager />
      </div>
    </div>
  );
}
