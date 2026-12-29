export interface Settings {
  /** Autosave every N game days; 0 turns it off. */
  autosaveDays: 0 | 7 | 30;
}
export const DEFAULT_SETTINGS: Settings = { autosaveDays: 30 };
const KEY = "presidential.settings";

export function loadSettings(): Settings {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}").autosaveDays;
    return [0, 7, 30].includes(v) ? { autosaveDays: v } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function storeSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // storage blocked: the setting lasts for this session only
  }
}
