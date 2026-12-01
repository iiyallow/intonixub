export const CHRISTMAS_END = Date.parse("2027-01-01T00:00:00Z");

export const CHRISTMAS_THEMES = [
  { id: "christmas", label: "Frosted Pine", swatch: "holiday-swatch-pine" },
  { id: "christmas-snow", label: "Snowglobe", swatch: "holiday-swatch-snow" },
  { id: "christmas-velvet", label: "Velvet Noel", swatch: "holiday-swatch-velvet" },
] as const;

export function isChristmasTheme(theme: string) {
  return CHRISTMAS_THEMES.some((item) => item.id === theme);
}

export function isChristmasAvailable(now = Date.now()) {
  return now < CHRISTMAS_END;
}