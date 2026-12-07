import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CreateGameForm from "../../app/components/CreateGameForm";
import { createGame } from "../../app/lib/storage";
import {
  createPlayerProfile,
  getPlayerProfiles,
} from "../../app/lib/playerStorage";
import { useRouter } from "next/navigation";
import { Game } from "@/app/types/game";
import { PlayerProfile } from "@/app/types/player";

// Mock dependencies
jest.mock("../../app/lib/storage");
jest.mock("../../app/lib/playerStorage");
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
}));

const mockedCreateGame = createGame as jest.MockedFunction<typeof createGame>;
const mockedGetPlayerProfiles = getPlayerProfiles as jest.MockedFunction<
  typeof getPlayerProfiles
>;
const mockedCreatePlayerProfile = createPlayerProfile as jest.MockedFunction<
  typeof createPlayerProfile
>;
const mockedUseRouter = useRouter as jest.Mock;

describe("CreateGameForm Component", () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseRouter.mockReturnValue({ push: mockPush });
    mockedGetPlayerProfiles.mockReturnValue([]);
    window.alert = jest.fn();
  });

  test("renders the form correctly", () => {
    render(<CreateGameForm />);

    expect(
      screen.getByRole("heading", { name: /Create New UNO Game/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Player Names")).toBeInTheDocument();
    expect(screen.getAllByPlaceholderText(/Player/i)).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: /\+ Add Player/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Start Game/i }),
    ).toBeInTheDocument();
  });

  test("adds a new player input when 'Add Player' is clicked", () => {
    render(<CreateGameForm />);

    const addButton = screen.getByRole("button", { name: /\+ Add Player/i });
    fireEvent.click(addButton);

    expect(screen.getAllByPlaceholderText(/Player/i)).toHaveLength(3);
  });

  test("removes a player input when remove button is clicked", () => {
    render(<CreateGameForm />);

    // Add a 3rd player first so we can remove one (min is 2)
    const addButton = screen.getByRole("button", { name: /\+ Add Player/i });
    fireEvent.click(addButton);
    expect(screen.getAllByPlaceholderText(/Player/i)).toHaveLength(3);

    // Find remove buttons (they appear when players > 2)
    const removeButtons = screen.getAllByRole("button", { name: "×" });
    fireEvent.click(removeButtons[0]);

    expect(screen.getAllByPlaceholderText(/Player/i)).toHaveLength(2);
  });

  test("updates player names correctly", () => {
    render(<CreateGameForm />);

    const inputs = screen.getAllByPlaceholderText(/Player/i);
    fireEvent.change(inputs[0], { target: { value: "Alice" } });

    expect(inputs[0]).toHaveValue("Alice");
  });

  test("submits form with valid data", async () => {
    const mockGame = { id: "123" };
    mockedCreateGame.mockReturnValue(mockGame as Game);

    render(<CreateGameForm />);

    const inputs = screen.getAllByPlaceholderText(/Player/i);
    fireEvent.change(inputs[0], { target: { value: "Alice" } });
    fireEvent.change(inputs[1], { target: { value: "Bob" } });

    const submitButton = screen.getByRole("button", { name: /Start Game/i });
    fireEvent.submit(submitButton.closest("form")!);

    await waitFor(() => {
      expect(mockedCreateGame).toHaveBeenCalledWith({
        playerNames: ["Alice", "Bob"],
      });
      expect(mockPush).toHaveBeenCalledWith("/games/123");
    });
  });

  test("shows alert if player names are empty", () => {
    render(<CreateGameForm />);

    const submitButton = screen.getByRole("button", { name: /Start Game/i });
    fireEvent.submit(submitButton.closest("form")!);

    expect(window.alert).toHaveBeenCalledWith(
      "Please fill in all player names",
    );
    expect(mockedCreateGame).not.toHaveBeenCalled();
  });

  test("handles submission error", async () => {
    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockedCreateGame.mockImplementation(() => {
      throw new Error("Failed to create");
    });

    render(<CreateGameForm />);

    const inputs = screen.getAllByPlaceholderText(/Player/i);
    fireEvent.change(inputs[0], { target: { value: "Alice" } });
    fireEvent.change(inputs[1], { target: { value: "Bob" } });

    const submitButton = screen.getByRole("button", { name: /Start Game/i });
    fireEvent.submit(submitButton.closest("form")!);

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(
        "Failed to create game. Please try again.",
      );
    });

    consoleSpy.mockRestore();
  });

  test("shows loading state when submitting", async () => {
    const mockGame = { id: "123" };
    mockedCreateGame.mockReturnValue(mockGame as Game);

    render(<CreateGameForm />);

    const inputs = screen.getAllByPlaceholderText(/Player/i);
    fireEvent.change(inputs[0], { target: { value: "A" } });
    fireEvent.change(inputs[1], { target: { value: "B" } });

    const submitButton = screen.getByRole("button", { name: /Start Game/i });
    fireEvent.submit(submitButton.closest("form")!);

    // Should be loading immediately
    expect(
      screen.getByRole("button", { name: /Creating Game.../i }),
    ).toBeInTheDocument();

    // Wait for completion (navigation)
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/games/123");
    });
  });

  test("selects and deselects saved player profiles", async () => {
    const saved: PlayerProfile[] = [
      {
        id: "prof-1",
        name: "Alice",
        createdAt: "2026-01-01T00:00:00.000Z",
        stats: { gamesPlayed: 1, wins: 1, bestScore: 10, worstScore: 10 },
      },
      {
        id: "prof-2",
        name: "Bob",
        createdAt: "2026-01-01T00:00:00.000Z",
        stats: { gamesPlayed: 1, wins: 0, bestScore: 30, worstScore: 30 },
      },
    ];
    mockedGetPlayerProfiles.mockReturnValue(saved);
    mockedCreateGame.mockReturnValue({ id: "game-1" } as Game);

    render(<CreateGameForm />);

    const aliceChip = screen.getByRole("button", { name: "+ Alice" });
    const bobChip = screen.getByRole("button", { name: "+ Bob" });

    fireEvent.click(aliceChip);
    fireEvent.click(bobChip);

    const inputs = screen.getAllByPlaceholderText(/Player/i);
    expect(inputs[0]).toHaveValue("Alice");
    expect(inputs[1]).toHaveValue("Bob");

    // Deselecting Bob clears his slot when only 2 slots exist
    fireEvent.click(screen.getByRole("button", { name: "✓ Bob" }));
    expect(inputs[1]).toHaveValue("");

    // Re-select Bob and submit
    fireEvent.click(screen.getByRole("button", { name: "+ Bob" }));
    fireEvent.submit(
      screen.getByRole("button", { name: /Start Game/i }).closest("form")!,
    );

    await waitFor(() => {
      expect(mockedCreateGame).toHaveBeenCalledWith({
        playerNames: ["Alice", "Bob"],
        players: [
          { name: "Alice", profileId: "prof-1" },
          { name: "Bob", profileId: "prof-2" },
        ],
        maxScore: undefined,
      });
    });
  });

  test("allows saving a new player name to player profiles during game setup", async () => {
    mockedGetPlayerProfiles.mockReturnValue([]);
    mockedCreatePlayerProfile.mockReturnValue({
      profile: {
        id: "new-prof-1",
        name: "Diana",
        createdAt: "2026-01-01T00:00:00.000Z",
        stats: { gamesPlayed: 0, wins: 0, bestScore: 0, worstScore: 0 },
      },
    });
    mockedCreateGame.mockReturnValue({ id: "game-2" } as Game);

    render(<CreateGameForm />);

    const inputs = screen.getAllByPlaceholderText(/Player/i);
    fireEvent.change(inputs[0], { target: { value: "Diana" } });
    fireEvent.change(inputs[1], { target: { value: "Eve" } });

    const checkboxes = screen.getAllByRole("checkbox", {
      name: /Save to player profiles/i,
    });
    expect(checkboxes).toHaveLength(2);
    fireEvent.click(checkboxes[0]);

    fireEvent.submit(
      screen.getByRole("button", { name: /Start Game/i }).closest("form")!,
    );

    await waitFor(() => {
      expect(mockedCreatePlayerProfile).toHaveBeenCalledWith("Diana");
      expect(mockedCreateGame).toHaveBeenCalledWith({
        playerNames: ["Diana", "Eve"],
        players: [
          { name: "Diana", profileId: "new-prof-1" },
          { name: "Eve" },
        ],
        maxScore: undefined,
      });
    });
  });

  test("appends slot for 3rd saved profile and removes it on deselect", () => {
    const saved: PlayerProfile[] = [
      {
        id: "p1",
        name: "Alice",
        createdAt: "2026-01-01T00:00:00.000Z",
        stats: { gamesPlayed: 0, wins: 0, bestScore: 0, worstScore: 0 },
      },
      {
        id: "p2",
        name: "Bob",
        createdAt: "2026-01-01T00:00:00.000Z",
        stats: { gamesPlayed: 0, wins: 0, bestScore: 0, worstScore: 0 },
      },
      {
        id: "p3",
        name: "Charlie",
        createdAt: "2026-01-01T00:00:00.000Z",
        stats: { gamesPlayed: 0, wins: 0, bestScore: 0, worstScore: 0 },
      },
    ];
    mockedGetPlayerProfiles.mockReturnValue(saved);

    render(<CreateGameForm />);

    fireEvent.click(screen.getByRole("button", { name: "+ Alice" }));
    fireEvent.click(screen.getByRole("button", { name: "+ Bob" }));
    fireEvent.click(screen.getByRole("button", { name: "+ Charlie" }));

    expect(screen.getAllByPlaceholderText(/Player/i)).toHaveLength(3);

    fireEvent.click(screen.getByRole("button", { name: "✓ Charlie" }));
    expect(screen.getAllByPlaceholderText(/Player/i)).toHaveLength(2);
  });

  test("alerts when saving a new profile fails validation on submit", async () => {
    mockedGetPlayerProfiles.mockReturnValue([]);
    render(<CreateGameForm />);

    const inputs = screen.getAllByPlaceholderText(/Player/i);
    fireEvent.change(inputs[0], { target: { value: "a".repeat(31) } });
    fireEvent.change(inputs[1], { target: { value: "Bob" } });

    const checkboxes = screen.getAllByRole("checkbox", {
      name: /Save to player profiles/i,
    });
    fireEvent.click(checkboxes[0]);

    fireEvent.submit(
      screen.getByRole("button", { name: /Start Game/i }).closest("form")!,
    );

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(
        "Player name must be 30 characters or less",
      );
      expect(mockedCreateGame).not.toHaveBeenCalled();
    });
  });

  test("configures max score limit and submits it", async () => {
    mockedCreateGame.mockReturnValue({ id: "game-limit" } as Game);
    render(<CreateGameForm />);

    const inputs = screen.getAllByPlaceholderText(/Player/i);
    fireEvent.change(inputs[0], { target: { value: "Alice" } });
    fireEvent.change(inputs[1], { target: { value: "Bob" } });

    const limitCheckbox = screen.getByLabelText(/Set maximum score limit/i);
    fireEvent.click(limitCheckbox);

    const maxScoreInput = screen.getByLabelText(/Max Score Limit/i);
    fireEvent.change(maxScoreInput, { target: { value: "" } });
    fireEvent.blur(maxScoreInput);
    expect(maxScoreInput).toHaveValue(500);

    fireEvent.change(maxScoreInput, { target: { value: "250" } });
    fireEvent.blur(maxScoreInput);
    expect(maxScoreInput).toHaveValue(250);

    fireEvent.submit(
      screen.getByRole("button", { name: /Start Game/i }).closest("form")!,
    );

    await waitFor(() => {
      expect(mockedCreateGame).toHaveBeenCalledWith({
        playerNames: ["Alice", "Bob"],
        maxScore: 250,
      });
    });
  });
});
