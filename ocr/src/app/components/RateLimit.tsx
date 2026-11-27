"use client";
import { Icon } from "./icons";
import { createContext, useContext, useEffect, useRef, useState } from "react";

// ── Limits ───────────────────────────────────────────────────────────────────
const GUEST_LIMIT = 2;
const AUTH_LIMIT = 3;
const WINDOW_MS = 5 * 60 * 1000;
const ACCENT = "#E8631A";

export interface RLState {
  used: number;
  remaining: number;
  showGuestPopup: boolean;
  showHardPopup: boolean;
  resetAt: number;
  isAuthed: boolean;
}

interface RLCtx {
  state: RLState;
  consume: () => boolean;
  setAuthed: (v: boolean) => void;
  dismissGuest: () => void;
}

const Ctx = createContext<RLCtx | null>(null);
export const useRateLimit = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("Need RateLimitProvider");
  return c;
};

export function RateLimitProvider({ children }: { children: React.ReactNode }) {
  const usedRef = useRef(0);
  const resetRef = useRef(0);
  const authedRef = useRef(false);
  const [showGuestPopup, setShowGuestPopup] = useState(false);
  const [showHardPopup, setShowHardPopup] = useState(false);
  const [, rerender] = useState(0);
  const re = () => rerender(n => n + 1);

  // Auto-reset after window expires
  useEffect(() => {
    if (!showHardPopup || resetRef.current === 0) return;
    const delay = Math.max(0, resetRef.current - Date.now()) + 100;
    const t = setTimeout(() => {
      usedRef.current = 0;
      resetRef.current = 0;
      setShowHardPopup(false);
      setShowGuestPopup(false);
      re();
    }, delay);
    return () => clearTimeout(t);
  }, [showHardPopup]);

  function consume(): boolean {
    const used = usedRef.current;
    const authed = authedRef.current;
    const limit = authed ? GUEST_LIMIT + AUTH_LIMIT : GUEST_LIMIT;

    // User is ALREADY blocked - show popup, don't consume
    if (used >= limit) {
      if (!authed) {
        setShowGuestPopup(true);   // show login CTA
      } else {
        if (resetRef.current === 0) resetRef.current = Date.now() + WINDOW_MS;
        setShowHardPopup(true);    // show countdown
      }
      return false;
    }

    // Consume the op
    usedRef.current += 1;
    re();
    return true;
  }

  function setAuthed(v: boolean) {
    authedRef.current = v;
    if (v) {
      // Logged in - dismiss guest popup, keep hard popup if already at hard limit
      setShowGuestPopup(false);
    }
    re();
  }

  const effectiveLimit = authedRef.current ? GUEST_LIMIT + AUTH_LIMIT : GUEST_LIMIT;

  const state: RLState = {
    used: usedRef.current,
    remaining: Math.max(0, effectiveLimit - usedRef.current),
    showGuestPopup,
    showHardPopup,
    resetAt: resetRef.current,
    isAuthed: authedRef.current,
  };

  const dismissGuest = () => setShowGuestPopup(false);

  return <Ctx.Provider value={{ state, consume, setAuthed, dismissGuest }}>{children}</Ctx.Provider>;
}

// ── Dots bar ──────────────────────────────────────────────────────────────────
export function RateLimitDots() {
  const { state } = useRateLimit();
  const limit = state.isAuthed ? GUEST_LIMIT + AUTH_LIMIT : GUEST_LIMIT;
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      background: "var(--tool-surface)", border: "1px solid var(--tool-border)",
      borderRadius: 10, padding: "10px 16px", fontFamily: "'Inter',sans-serif",
    }}>
      <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
        {state.remaining} / {limit} operations left
        {!state.isAuthed && <span style={{ color: ACCENT, marginLeft: 6 }}>· Sign in for more</span>}
      </span>
      <div style={{ display: "flex", gap: 5 }}>
        {Array.from({ length: limit }).map((_, i) => (
          <div key={i} style={{
            width: 9, height: 9, borderRadius: "50%",
            background: i < state.used ? ACCENT : "var(--border-strong)",
            transition: "background .25s",
            boxShadow: i < state.used ? `0 0 7px ${ACCENT}99` : "none",
          }} />
        ))}
      </div>
    </div>
  );
}

// ── Guest popup 
export function GuestLimitPopup({ onLoginClick }: { onLoginClick: () => void }) {
  const { state, dismissGuest } = useRateLimit();
  if (!state.showGuestPopup) return null;
  return (
    <div
      onClick={dismissGuest}
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "var(--overlay)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
      }}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: "var(--modal-bg)",
          border: "1px solid var(--border-strong)",
          borderRadius: 16,
          padding: "clamp(22px,5vw,30px) clamp(18px,4.5vw,28px)",
          maxWidth: 380, width: "100%",
          maxHeight: "88dvh", overflowY: "auto",
          fontFamily: "'Inter',sans-serif",
          boxShadow: "var(--shadow-lg)",
          animation: "rlIn .2s ease both",
          position: "relative",
        }}>
        <button
          onClick={dismissGuest}
          aria-label="Close"
          style={{
            position: "absolute", top: 12, right: 12, width: 30, height: 30, minHeight: 0,
            borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)",
            color: "var(--text-muted)", cursor: "pointer", fontSize: 14,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}><Icon name="close" size={16} /></button>

        <div style={{
          fontFamily: "'JetBrains Mono',monospace", fontSize: 10.5, fontWeight: 600,
          letterSpacing: 1.6, textTransform: "uppercase", color: ACCENT, marginBottom: 12,
        }}>Rate limit - guest</div>

        <div style={{ fontSize: 19, fontWeight: 700, color: "var(--text)", letterSpacing: -0.4, marginBottom: 8, fontFamily: "'Inter',sans-serif" }}>
          Free limit reached
        </div>
        <div style={{ fontSize: 13.5, color: "var(--text-sub)", lineHeight: 1.7, marginBottom: 20 }}>
          You&apos;ve used your {GUEST_LIMIT} guest operations. Sign in to unlock{" "}
          <strong style={{ color: ACCENT }}>{AUTH_LIMIT} more free operations</strong> - no credit card, just your email.
        </div>

        <button
          onClick={() => { dismissGuest(); onLoginClick(); }}
          style={{
            width: "100%", padding: "13px 20px", borderRadius: 999, border: "none",
            background: ACCENT, color: "#fff", fontWeight: 600, fontSize: 14.5,
            letterSpacing: 0, textTransform: "none", cursor: "pointer",
            marginBottom: 10, fontFamily: "'Inter',sans-serif", transition: "filter .15s",
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.filter = "brightness(.92)"}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.filter = "none"}
        >
          Sign in - get {AUTH_LIMIT} more free
        </button>
        <div style={{ fontSize: 11.5, color: "var(--text-muted)", textAlign: "center" }}>
          or wait 5 minutes for your guest limit to reset
        </div>
      </div>
    </div>
  );
}


// ── Hard limit countdown 
export function RateLimitPopup() {
  const { state } = useRateLimit();
  const [secs, setSecs] = useState(0);
  const tot = useRef(0);

  useEffect(() => {
    if (state.showHardPopup && state.resetAt > 0) {
      const s = Math.ceil((state.resetAt - Date.now()) / 1000);
      if (s > 0) { tot.current = s; setSecs(s); }
    }
  }, [state.showHardPopup, state.resetAt]);

  useEffect(() => {
    if (!state.showHardPopup || secs <= 0) return;
    const t = setInterval(() => setSecs(s => { if (s <= 1) { clearInterval(t); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
  }, [state.showHardPopup, secs > 0]);

  if (!state.showHardPopup) return null;

  const m = Math.floor(secs / 60);
  const s = secs % 60;
  const p = tot.current > 0 ? Math.round((secs / tot.current) * 100) : 100;

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 9999,
      background: "var(--overlay)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
    }}>
      <div style={{
        background: "var(--modal-bg)",
        border: `1px solid ${ACCENT}40`,
        borderRadius: 16, padding: "44px 40px 36px",
        textAlign: "center", maxWidth: 420, width: "100%",
        fontFamily: "'Inter',sans-serif",
        animation: "rlIn .2s ease both",
      }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 18, color: ACCENT }}><Icon name="info" size={44} stroke={1.5} /></div>
        <div style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", letterSpacing: -.6, marginBottom: 10 }}>
          Rate limit reached
        </div>
        <div style={{ fontSize: 14, color: "var(--text-sub)", lineHeight: 1.75, marginBottom: 36 }}>
          You've used all {GUEST_LIMIT + AUTH_LIMIT} operations.<br />
          Resets automatically - just wait a moment.
        </div>
        <div style={{ fontSize: 68, fontWeight: 700, color: ACCENT, letterSpacing: -4, lineHeight: 1, marginBottom: 28, fontVariantNumeric: "tabular-nums" }}>
          {m}:{String(s).padStart(2, "0")}
        </div>
        <div style={{ width: "100%", height: 6, background: "var(--border)", borderRadius: 6, overflow: "hidden", marginBottom: 22 }}>
          <div style={{ height: "100%", width: `${p}%`, background: `linear-gradient(90deg,${ACCENT},${ACCENT}aa)`, borderRadius: 6, transition: "width 1s linear" }} />
        </div>
        <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
          {GUEST_LIMIT + AUTH_LIMIT} operations · refreshes every 5 min
        </div>
      </div>
    </div>
  );
}
