/**
 * Shared theme constants and helpers.
 *
 * The inline script runs in the root document head before paint so a saved
 * preference does not flash. `"system"` is a first-class choice: the script
 * resolves it from the operating-system preference and stores the choice
 * separately on `data-theme-choice`, so the menu can show the selected option.
 */
export const THEME_STORAGE_KEY = "joehealthplan.theme";

export type ThemeChoice = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export function isThemeChoice(value: string | null): value is ThemeChoice {
  return value === "light" || value === "dark" || value === "system";
}

export function resolveTheme(
  choice: ThemeChoice,
  prefersDark: boolean,
): ResolvedTheme {
  if (choice === "system") {
    return prefersDark ? "dark" : "light";
  }

  return choice;
}

export const themeScript = `(function(){var key="${THEME_STORAGE_KEY}";var choice="system";try{var stored=localStorage.getItem(key);if(stored==="light"||stored==="dark"||stored==="system"){choice=stored;}}catch(e){}var prefersDark=false;try{prefersDark=window.matchMedia("(prefers-color-scheme: dark)").matches;}catch(e){}var theme=choice==="system"?(prefersDark?"dark":"light"):choice;var root=document.documentElement;root.setAttribute("data-theme",theme);root.setAttribute("data-theme-choice",choice);root.style.colorScheme=theme;})()`;
