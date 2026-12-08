"use client";

import { useEffect } from "react";

import { THEME_STORAGE_KEY } from "@/lib/theme";

import { Icon } from "./icons";

type StoredTheme = "light" | "dark" | null;

function getStoredTheme(): StoredTheme {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    return null;
  }
}

export function ThemeToggle() {
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const stored = getStoredTheme();
      const theme = stored ?? (media.matches ? "dark" : "light");
      root.dataset.theme = theme;
      root.style.colorScheme = theme;
    };

    // Re-apply after React's development remount clears attributes set by the
    // inline script in the root layout. This is a no-op in production.
    applyTheme();

    const handleSystemChange = () => {
      if (!getStoredTheme()) {
        applyTheme();
      }
    };

    media.addEventListener("change", handleSystemChange);
    return () => media.removeEventListener("change", handleSystemChange);
  }, []);

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";

    root.dataset.theme = next;
    root.style.colorScheme = next;

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // The theme still applies for this session if storage is unavailable.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle light and dark mode"
      title="Toggle light and dark mode"
      className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <Icon name="sun" className="size-4 dark:hidden" />
      <Icon name="moon" className="hidden size-4 dark:block" />
    </button>
  );
}
