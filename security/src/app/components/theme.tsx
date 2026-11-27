"use client";
import { createContext, useContext, useEffect, useState } from "react";

/* ─── Apple ────── */

type Mode = "light" | "dark" | "system";
type Resolved = "light" | "dark";

interface ThemeCtx {
  theme: Resolved;
  mode: Mode;               // user preference (may be "system")
  setMode: (m: Mode) => void;
  toggle: () => void;
  isDark: boolean;
}

const Ctx = createContext<ThemeCtx>({
  theme: "light",
  mode: "system",
  setMode: () => { },
  toggle: () => { },
  isDark: false,
});

function systemPrefersDark(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<Mode>("system");
  const [resolved, setResolved] = useState<Resolved>("light");
  const [mounted, setMounted] = useState(false);

  // Load saved preference 
  useEffect(() => {
    const saved = localStorage.getItem("apple-theme");
    const m: Mode =
      saved === "dark" || saved === "system" || saved === "light"
        ? (saved as Mode)
        : "system";
    setModeState(m);
    setResolved(m === "system" ? (systemPrefersDark() ? "dark" : "light") : m);
    setMounted(true);
  }, []);

  // Apply resolved theme + persist mode
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("data-theme", resolved);
    localStorage.setItem("apple-theme", mode);
  }, [mode, resolved, mounted]);

  useEffect(() => {
    if (!mounted || mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) =>
      setResolved(e.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode, mounted]);

  const setMode = (m: Mode) => {
    setModeState(m);
    setResolved(m === "system" ? (systemPrefersDark() ? "dark" : "light") : m);
  };

  // flips the visible theme (sets an explicit mode)
  const toggle = () => setMode(resolved === "dark" ? "light" : "dark");

  if (!mounted) return <>{children}</>;

  return (
    <Ctx.Provider
      value={{ theme: resolved, mode, setMode, toggle, isDark: resolved === "dark" }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useTheme = () => useContext(Ctx);

/* ─── ThemeToggle - segmented Light / System / Dark control ──── */

const ICONS: Record<Mode, React.ReactNode> = {
  light: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  ),
  system: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  ),
  dark: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
};

const LABELS: Record<Mode, string> = {
  light: "Light theme",
  system: "Match system theme",
  dark: "Dark theme",
};

export function ThemeToggle() {
  const { mode, setMode } = useTheme();
  const options: Mode[] = ["light", "system", "dark"];

  return (
    <div
      role="group"
      aria-label="Theme"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 2,
        padding: 3,
        borderRadius: 999,
        border: "1px solid var(--border-strong)",
        background: "var(--icon-bg)",
        flexShrink: 0,
      }}
    >
      {options.map((m) => {
        const active = mode === m;
        return (
          <button
            key={m}
            onClick={() => setMode(m)}
            aria-pressed={active}
            aria-label={LABELS[m]}
            title={LABELS[m]}
            style={{
              width: 28,
              height: 26,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 999,
              border: "none",
              cursor: "pointer",
              background: active ? "var(--accent-bg)" : "transparent",
              color: active ? "var(--accent)" : "var(--text-muted)",
              transition: "background .15s, color .15s",
              minHeight: 0,
            }}
          >
            {ICONS[m]}
          </button>
        );
      })}
    </div>
  );
}
