/**
 * Shared theme constants.
 *
 * The inline script runs in the root document head before paint so a saved
 * light or dark preference does not flash. It deliberately resolves the
 * operating-system preference when the visitor has not chosen a theme yet.
 */
export const THEME_STORAGE_KEY = "joehealthplan.theme";

export const themeScript = `(function(){try{var key="${THEME_STORAGE_KEY}";var stored=localStorage.getItem(key);var theme=stored==="light"||stored==="dark"?stored:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");var root=document.documentElement;root.setAttribute("data-theme",theme);root.style.colorScheme=theme;}catch(e){}})()`;
