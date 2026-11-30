export const CHRISTMAS_END = Date.parse("2027-01-01T00:00:00Z");

export function isChristmasAvailable(now = Date.now()) {
  return now < CHRISTMAS_END;
}