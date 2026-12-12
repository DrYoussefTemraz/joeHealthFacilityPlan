"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

import {
  isThemeChoice,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ThemeChoice,
} from "@/lib/theme";
import type { IconName } from "@/lib/types";

import { Icon } from "./icons";

type ThemeOption = {
  value: ThemeChoice;
  label: string;
  icon: IconName;
};

const options: ThemeOption[] = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "system", label: "System", icon: "monitor" },
];

const listeners = new Set<() => void>();
let currentChoice: ThemeChoice | null = null;

function readStoredChoice(): ThemeChoice {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeChoice(stored)) {
      return stored;
    }
  } catch {
    // Fall through to the document attribute when storage is unavailable.
  }

  const attribute = document.documentElement.dataset.themeChoice ?? null;
  return isThemeChoice(attribute) ? attribute : "system";
}

function getChoiceSnapshot(): ThemeChoice {
  if (currentChoice === null) {
    currentChoice = readStoredChoice();
  }

  return currentChoice;
}

function getChoiceServerSnapshot(): ThemeChoice {
  return "system";
}

function subscribeToChoice(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function applyThemeChoice(choice: ThemeChoice) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = resolveTheme(choice, prefersDark);

  root.dataset.theme = theme;
  root.dataset.themeChoice = choice;
  root.style.colorScheme = theme;
}

function updateChoice(choice: ThemeChoice) {
  currentChoice = choice;
  applyThemeChoice(choice);

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // The theme still applies for this session if storage is unavailable.
  }

  listeners.forEach((listener) => listener());
}

export function ThemeMenu() {
  const choice = useSyncExternalStore(
    subscribeToChoice,
    getChoiceSnapshot,
    getChoiceServerSnapshot,
  );
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const currentOption =
    options.find((option) => option.value === choice) ?? options[2];

  useEffect(() => {
    // Re-apply after React's development remount clears attributes set by the
    // inline script in the root layout. This is a no-op in production.
    applyThemeChoice(getChoiceSnapshot());

    function handleStorage(event: StorageEvent) {
      if (event.key !== THEME_STORAGE_KEY) {
        return;
      }

      currentChoice = readStoredChoice();
      applyThemeChoice(currentChoice);
      listeners.forEach((listener) => listener());
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    applyThemeChoice(choice);

    if (choice !== "system") {
      return;
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => applyThemeChoice("system");

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [choice]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      menuRef.current
        ?.querySelector<HTMLButtonElement>('[role="menuitemradio"]')
        ?.focus();
    });

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function choose(next: ThemeChoice) {
    updateChoice(next);
    setOpen(false);
    window.requestAnimationFrame(() => buttonRef.current?.focus());
  }

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitemradio"]',
      ) ?? [],
    );
    const currentIndex = items.indexOf(
      document.activeElement as HTMLButtonElement,
    );

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next =
        currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
      items[next]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const next =
        currentIndex < 0
          ? items.length - 1
          : (currentIndex - 1 + items.length) % items.length;
      items[next]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Color theme: ${currentOption.label}`}
        title={`Color theme: ${currentOption.label}`}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-3"
      >
        <Icon name={currentOption.icon} className="size-4" />
        <span className="hidden sm:inline">{currentOption.label}</span>
        <Icon
          name="chevron-down"
          className={`hidden size-3 transition-transform sm:block ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Color theme"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 top-full z-50 mt-2 w-44 rounded-xl border border-border bg-card p-1 shadow-lg"
        >
          {options.map((option) => {
            const selected = option.value === choice;

            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => choose(option.value)}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                  selected
                    ? "bg-brand-soft text-brand"
                    : "text-foreground hover:bg-muted"
                }`}
              >
                <Icon name={option.icon} className="size-4" />
                <span className="flex-1">{option.label}</span>
                {selected ? <Icon name="check" className="size-3.5" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
