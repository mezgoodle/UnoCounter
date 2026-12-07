/**
 * @jest-environment node
 */
import {
  getPlayerProfiles,
  savePlayerProfiles,
} from "../app/lib/playerStorage";

describe("Player Storage Logic (Server-Side/Node Environment)", () => {
  test("getPlayerProfiles returns empty array when window is undefined", () => {
    expect(getPlayerProfiles()).toEqual([]);
  });

  test("savePlayerProfiles does nothing when window is undefined", () => {
    expect(savePlayerProfiles([])).toBeUndefined();
  });
});
