import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import PlayerProfilesManager from "../../app/components/PlayerProfilesManager";
import {
  createPlayerProfile,
  deletePlayerProfile,
  getPlayerProfiles,
  updatePlayerProfile,
} from "../../app/lib/playerStorage";
import { PlayerProfile } from "../../app/types/player";

jest.mock("../../app/lib/playerStorage");

const mockedGetPlayerProfiles = getPlayerProfiles as jest.MockedFunction<
  typeof getPlayerProfiles
>;
const mockedCreatePlayerProfile = createPlayerProfile as jest.MockedFunction<
  typeof createPlayerProfile
>;
const mockedUpdatePlayerProfile = updatePlayerProfile as jest.MockedFunction<
  typeof updatePlayerProfile
>;
const mockedDeletePlayerProfile = deletePlayerProfile as jest.MockedFunction<
  typeof deletePlayerProfile
>;

const makeProfile = (
  id: string,
  name: string,
  stats = { gamesPlayed: 0, wins: 0, bestScore: 0, worstScore: 0 },
): PlayerProfile => ({
  id,
  name,
  createdAt: "2026-01-01T12:00:00.000Z",
  stats,
});

describe("PlayerProfilesManager", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.confirm = jest.fn(() => true);
  });

  test("renders empty state when no profiles exist", () => {
    mockedGetPlayerProfiles.mockReturnValue([]);
    render(<PlayerProfilesManager />);

    expect(screen.getByText(/No player profiles yet/i)).toBeInTheDocument();
  });

  test("renders saved profiles sorted by wins, win rate, and name", () => {
    mockedGetPlayerProfiles.mockReturnValue([
      makeProfile("p1", "Charlie", {
        gamesPlayed: 0,
        wins: 0,
        bestScore: 0,
        worstScore: 0,
      }),
      makeProfile("p2", "Alice", {
        gamesPlayed: 3,
        wins: 2,
        bestScore: 10,
        worstScore: 95,
      }),
      makeProfile("p3", "Bob", {
        gamesPlayed: 2,
        wins: 2,
        bestScore: 5,
        worstScore: 40,
      }),
    ]);

    render(<PlayerProfilesManager />);

    expect(screen.getByText("Saved Players (3)")).toBeInTheDocument();
    expect(screen.getByText("66.7%")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  test("creates a new profile and clears validation errors", () => {
    const newProfile = makeProfile("p1", "Alice");
    mockedGetPlayerProfiles
      .mockReturnValueOnce([])
      .mockReturnValue([newProfile]);
    mockedCreatePlayerProfile
      .mockReturnValueOnce({ error: "Player name is required" })
      .mockReturnValueOnce({ profile: newProfile });

    render(<PlayerProfilesManager />);

    const input = screen.getByLabelText("New player profile name");
    fireEvent.submit(input.closest("form")!);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Player name is required",
    );

    fireEvent.change(input, { target: { value: "Alice" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    fireEvent.submit(input.closest("form")!);
    expect(mockedCreatePlayerProfile).toHaveBeenCalledWith("Alice");
    expect(screen.getByText("Alice")).toBeInTheDocument();
  });

  test("edits and renames an existing profile with validation", () => {
    const alice = makeProfile("p1", "Alice");
    const updatedAlice = makeProfile("p1", "Alicia");
    mockedGetPlayerProfiles
      .mockReturnValueOnce([alice])
      .mockReturnValue([updatedAlice]);
    mockedUpdatePlayerProfile
      .mockReturnValueOnce({ error: "Player name must be 30 characters or less" })
      .mockReturnValueOnce({ profile: updatedAlice });

    render(<PlayerProfilesManager />);

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const editInput = screen.getByLabelText("Edit name for Alice");

    fireEvent.change(editInput, { target: { value: "a".repeat(31) } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert")).toHaveTextContent("30 characters");

    fireEvent.change(editInput, { target: { value: "Alicia" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(mockedUpdatePlayerProfile).toHaveBeenCalledWith("p1", "Alicia");
    expect(screen.getByText("Alicia")).toBeInTheDocument();
  });

  test("cancels editing when Cancel is clicked", () => {
    mockedGetPlayerProfiles.mockReturnValue([makeProfile("p1", "Alice")]);
    render(<PlayerProfilesManager />);

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByLabelText("Edit name for Alice")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      screen.queryByLabelText("Edit name for Alice"),
    ).not.toBeInTheDocument();
  });

  test("deletes profile only when confirmed", () => {
    const alice = makeProfile("p1", "Alice");
    mockedGetPlayerProfiles.mockReturnValueOnce([alice]).mockReturnValue([]);
    mockedDeletePlayerProfile.mockReturnValue(true);

    render(<PlayerProfilesManager />);

    (window.confirm as jest.Mock).mockReturnValueOnce(false);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(mockedDeletePlayerProfile).not.toHaveBeenCalled();

    (window.confirm as jest.Mock).mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(mockedDeletePlayerProfile).toHaveBeenCalledWith("p1");
    expect(screen.getByText(/No player profiles yet/i)).toBeInTheDocument();
  });
});
