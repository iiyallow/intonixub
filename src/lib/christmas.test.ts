import { describe, expect, test } from "vitest";
import { CHRISTMAS_THEMES, isChristmasAvailable, isChristmasTheme } from "./christmas";

describe("limited Christmas season", () => {
  test("has three seasonal themes without including permanent themes", () => {
    expect(CHRISTMAS_THEMES).toHaveLength(3);
    for (const theme of CHRISTMAS_THEMES) expect(isChristmasTheme(theme.id)).toBe(true);
    expect(isChristmasTheme("intonix")).toBe(false);
  });
  test("is available on November 30 and through December 31, 2026", () => {
    expect(isChristmasAvailable(Date.parse("2026-11-30T16:56:00Z"))).toBe(true);
    expect(isChristmasAvailable(Date.parse("2026-12-31T23:59:59Z"))).toBe(true);
  });
  test("expires on January 1, 2027 UTC", () => {
    expect(isChristmasAvailable(Date.parse("2027-01-01T00:00:00Z"))).toBe(false);
  });
});