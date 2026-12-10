/**
 * Light/dark state is a single class on <html>, set before first paint by the
 * inline script in the root layout (which repeats these names as plain text).
 * The toggle and the error page share the helpers here so the key, the class
 * and the storage rules are defined once.
 */
export const THEME_STORAGE_KEY = "nova-theme";
export const LIGHT_CLASS = "light";

/** Applies the saved preference; with storage blocked, leaves the default (dark). */
export function applyStoredTheme(): void {
  let light = false;
  try {
    light = localStorage.getItem(THEME_STORAGE_KEY) === "light";
  } catch {
    // Private mode or blocked storage: the default theme stays.
  }
  document.documentElement.classList.toggle(LIGHT_CLASS, light);
}

/** Applies and persists a choice. Returns false when it could not be saved. */
export function saveTheme(light: boolean): boolean {
  document.documentElement.classList.toggle(LIGHT_CLASS, light);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, light ? "light" : "dark");
    return true;
  } catch {
    return false;
  }
}
