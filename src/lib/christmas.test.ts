import { describe, expect, test } from "vitest";
import { isChristmasAvailable } from "./christmas";

describe("limited Christmas season", () => {
  test("is available on November 30 and through December 31, 2026", () => {
    expect(isChristmasAvailable(Date.parse("2026-11-30T16:56:00Z"))).toBe(true);
    expect(isChristmasAvailable(Date.parse("2026-12-31T23:59:59Z"))).toBe(true);
  });
  test("expires on January 1, 2027 UTC", () => {
    expect(isChristmasAvailable(Date.parse("2027-01-01T00:00:00Z"))).toBe(false);
  });
});