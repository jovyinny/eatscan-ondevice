import { useSyncExternalStore } from "react";

/** The user's theme choice; SYSTEM follows the device. */
export type ThemeMode = "SYSTEM" | "LIGHT" | "DARK";
const ORDER: ThemeMode[] = ["SYSTEM", "LIGHT", "DARK"];
const KEY = "eatscan.theme";
const listeners = new Set<() => void>();

export function themeMode(): ThemeMode {
  const v = localStorage.getItem(KEY) as ThemeMode | null;
  return v && ORDER.includes(v) ? v : "SYSTEM";
}

/** Sets data-theme on the root so the token styles pick light or dark; no attribute means follow the device. */
export function applyTheme(mode = themeMode()) {
  if (mode === "SYSTEM") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = mode.toLowerCase();
}

export function nextTheme() {
  const next = ORDER[(ORDER.indexOf(themeMode()) + 1) % ORDER.length];
  localStorage.setItem(KEY, next);
  applyTheme(next);
  listeners.forEach((l) => l());
}

export const useThemeMode = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), themeMode);
