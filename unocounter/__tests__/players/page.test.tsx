import React from "react";
import { render, screen } from "@testing-library/react";
import PlayersPage from "../../app/players/page";
import { ThemeProvider } from "../../app/context/ThemeContext";
import { getPlayerProfiles } from "../../app/lib/playerStorage";

jest.mock("../../app/lib/playerStorage");

const mockedGetPlayerProfiles = getPlayerProfiles as jest.MockedFunction<
  typeof getPlayerProfiles
>;

describe("PlayersPage", () => {
  test("renders players page heading and back link", () => {
    mockedGetPlayerProfiles.mockReturnValue([]);

    render(
      <ThemeProvider>
        <PlayersPage />
      </ThemeProvider>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: /Player Profiles/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to Games/i })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
