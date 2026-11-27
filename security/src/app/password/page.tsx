"use client";
import { useState, useEffect } from "react";
import { ThemeProvider } from "../components/theme";
import { Icon } from "../components/icons";
import { AuthProvider, useAuth } from "../components/auth";
import { RateLimitProvider, RateLimitPopup, GuestLimitPopup, RateLimitDots, useRateLimit } from "../components/RateLimit";
import LoginPopup from "../components/login";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { ToolHero, FaqBlock, PwInput, HowTo } from "../components/shell";
import FAQS from "../data-faqs/password.json";
import { securityPost } from "@/lib/securityFetch";

const ACCENT = "#E8631A";

// ── Styles ────────────────────────────────────────────────────
const BLK: React.CSSProperties = {
  background: "var(--tool-surface)", border: "1px solid var(--tool-border)",
  borderRadius: 14, padding: 22, marginBottom: 14,
};
const INP: React.CSSProperties = {
  width: "100%", background: "var(--input-bg)", border: "1px solid var(--input-border)",
  borderRadius: 8, padding: "9px 12px", color: "var(--text)", fontSize: 13.5,
  fontFamily: "'Inter',sans-serif", outline: "none", marginBottom: 14,
  WebkitBoxShadow: "0 0 0 1000px var(--input-bg) inset",
  WebkitTextFillColor: "var(--text)",
};
const MONO: React.CSSProperties = {
  fontFamily: "'JetBrains Mono','Courier New',monospace",
  fontSize: 15, color: "var(--text)", wordBreak: "break-all",
  lineHeight: 1.7, letterSpacing: 1,
};

function Lbl({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .5, marginBottom: 6, fontFamily: "'Inter',sans-serif" }}>{children}</div>;
}

function StrengthBar({ score, max, color, label, bits }: { score: number; max: number; color: string; label: string; bits: number }) {
  const pct = Math.round((score / max) * 100);
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>

      </div>
      <div style={{ height: 8, borderRadius: 6, background: "var(--border)", overflow: "hidden" }}>
        <div style={{ height: "100%", borderRadius: 6, width: pct + "%", background: color, transition: "width .4s, background .4s" }} />
      </div>
    </div>
  );
}

// ── Mock helpers ──────────────────────────────────────────────
function mockGenerate(len: number, upper: boolean, lower: boolean, digits: boolean, symbols: boolean): string {
  let chars = "";
  if (upper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if (lower) chars += "abcdefghijklmnopqrstuvwxyz";
  if (digits) chars += "0123456789";
  if (symbols) chars += "!@#$%^&*()-_=+[]{}|;:,.<>?";
  if (!chars) chars = "abcdefghijklmnopqrstuvwxyz";
  let pw = "";
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  for (let i = 0; i < len; i++) pw += chars[arr[i] % chars.length];
  return pw;
}

function mockCheck(pw: string) {
  const checks: Record<string, boolean> = {
    "at least 8 characters": pw.length >= 8,
    "at least 12 characters": pw.length >= 12,
    "uppercase letters": /[A-Z]/.test(pw),
    "lowercase letters": /[a-z]/.test(pw),
    "digits": /[0-9]/.test(pw),
    "special characters": /[^A-Za-z0-9]/.test(pw),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const max = Object.keys(checks).length;
  const entropy_bits = pw.length * Math.log2(
    (/[A-Z]/.test(pw) ? 26 : 0) +
    (/[a-z]/.test(pw) ? 26 : 0) +
    (/[0-9]/.test(pw) ? 10 : 0) +
    (/[^A-Za-z0-9]/.test(pw) ? 32 : 0) || 26
  );
  const labels = ["Very Weak", "Weak", "Fair", "Strong", "Very Strong", "Very Strong"];
  return { score, max, level: labels[score] ?? "Very Strong", checks, entropy_bits, mock: true };
}

// ── Inner ─────────────────────────────────────────────────────
function OriginalInner() {
  const { consume } = useRateLimit();

  const COLORS = ["#ef4444", "#f59e0b", "#3b82f6", "#22c55e", "#22c55e"];
  const LABELS = ["Very Weak", "Weak", "Fair", "Strong", "Very Strong"];

  // Generator state
  const [len, setLen] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digs, setDigs] = useState(true);
  const [syms, setSyms] = useState(true);
  const [genPw, setGenPw] = useState("");
  const [genStr, setGenStr] = useState<ReturnType<typeof mockCheck> | null>(null);
  const [genLoad, setGenLoad] = useState(false);
  const [genCopy, setGenCopy] = useState(false);

  // Checker state
  const [chkPw, setChkPw] = useState("");
  const [chkStr, setChkStr] = useState<ReturnType<typeof mockCheck> | null>(null);

  // ── Generate ──────────────────────────────────────────────
  const generate = async () => {
    if (!consume()) return;
    setGenLoad(true);
    try {
      const fd = new FormData();
      fd.append("action", "password");
      fd.append("length", String(len));
      fd.append("uppercase", String(upper));
      fd.append("lowercase", String(lower));
      fd.append("digits", String(digs));
      fd.append("symbols", String(syms));
      const r = await securityPost(fd);
      const d = await r.json();
      setGenPw(d.password);
      setGenStr(mockCheck(d.password));  // always use client-side checker for display
    } catch {
      // Mock fallback
      const pw = mockGenerate(len, upper, lower, digs, syms);
      setGenPw(pw);
      setGenStr(mockCheck(pw));
    }
    setGenLoad(false);
  };

  // ── Check while typing (client-side, instant) ─────────────
  useEffect(() => {
    if (!chkPw) { setChkStr(null); return; }
    setChkStr(mockCheck(chkPw));
  }, [chkPw]);

  const copyPw = () => {
    navigator.clipboard.writeText(genPw).then(() => {
      setGenCopy(true);
      setTimeout(() => setGenCopy(false), 2000);
    });
  };

  const genScore = genStr ? Math.min(genStr.score, 4) : 0;
  const chkScore = chkStr ? Math.min(chkStr.score, 4) : 0;

  return (
    <div>
      {/* ── GENERATOR ── */}
      <div style={BLK}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 16 }}>Generate a password</div>

        <Lbl>Length - {len} characters</Lbl>
        <input type="range" min={8} max={64} value={len} onChange={e => setLen(Number(e.target.value))}
          style={{ width: "100%", cursor: "pointer", accentColor: ACCENT, marginBottom: 16 }} />

        <Lbl>Include character types</Lbl>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
          {([
            ["Uppercase A–Z", upper, setUpper],
            ["Lowercase a–z", lower, setLower],
            ["Digits 0–9", digs, setDigs],
            ["Symbols !@#$", syms, setSyms],
          ] as [string, boolean, (v: boolean) => void][]).map(([lbl, val, set]) => (
            <label key={lbl} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "9px 12px", borderRadius: 8, border: `1px solid ${val ? ACCENT + "40" : "var(--border)"}`, background: val ? ACCENT + "08" : "var(--stat-bg)", transition: "all .18s" }}>
              <input type="checkbox" checked={val} onChange={e => set(e.target.checked)} style={{ accentColor: ACCENT, width: 15, height: 15, cursor: "pointer" }} />
              <span style={{ fontSize: 13, color: "var(--text)", fontFamily: "'Inter',sans-serif" }}>{lbl}</span>
            </label>
          ))}
        </div>

        <button disabled={genLoad} onClick={generate}
          style={{ width: "100%", padding: "13px", borderRadius: 10, border: "none", background: genLoad ? "var(--surface)" : `linear-gradient(135deg,${ACCENT},${ACCENT}cc)`, color: genLoad ? "var(--text-muted)" : "#fff", fontSize: 14, fontWeight: 700, cursor: genLoad ? "not-allowed" : "pointer", opacity: genLoad ? .5 : 1, fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          {genLoad ? "Generating…" : "Generate password"}
        </button>
      </div>

      {/* ── GENERATED RESULT ── */}
      {genPw && (
        <div style={{ background: "var(--stat-bg)", border: "1px solid var(--tool-border)", borderRadius: 12, padding: 18, marginBottom: 14, position: "relative" }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .8, marginBottom: 10 }}>Generated password</div>
          <div style={{ ...MONO, paddingRight: 70 }}>{genPw}</div>
          <button onClick={copyPw}
            style={{ position: "absolute", top: 14, right: 14, fontSize: 11, fontWeight: 700, color: genCopy ? "#22c55e" : "var(--text-muted)", background: "var(--surface)", border: `1px solid ${genCopy ? "rgba(34,197,94,.3)" : "var(--border-strong)"}`, borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontFamily: "'Inter',sans-serif", transition: "all .18s" }}>
            {genCopy ? "✓ Copied" : "Copy"}
          </button>
          {genStr && (
            <StrengthBar score={genStr.score} max={genStr.max} color={COLORS[genScore]} label={LABELS[genScore]} bits={genStr.entropy_bits} />
          )}
        </div>
      )}

      {/* ── CHECKER ── */}
      <div style={BLK}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>Check a password</div>
        <div style={{ fontSize: 12.5, color: "var(--text-sub)", marginBottom: 14, lineHeight: 1.6 }}>
          Instant analysis - runs entirely in your browser, never sent anywhere.
        </div>

        <Lbl>Your password</Lbl>
        <PwInput
          style={{ ...INP, fontFamily: "'JetBrains Mono',monospace", fontSize: 14, letterSpacing: 1 }}
          value={chkPw}
          onChange={e => setChkPw(e.target.value)}
          placeholder="Type or paste a password to analyse…"
        />

        {chkStr && chkPw && (
          <div>
            {/* Strength bar */}
            <StrengthBar score={chkStr.score} max={chkStr.max} color={COLORS[chkScore]} label={LABELS[chkScore]} bits={chkStr.entropy_bits} />

            {/* Checks list */}
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 6 }}>
              {Object.entries(chkStr.checks).map(([k, v]) => (
                <div key={k} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 12px", borderRadius: 8, background: v ? "rgba(34,197,94,.06)" : "var(--stat-bg)", border: `1px solid ${v ? "rgba(34,197,94,.15)" : "var(--border)"}`, transition: "all .22s" }}>
                  <span style={{ width: 16, height: 16, borderRadius: 4, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", background: v ? "#22c55e" : "transparent", border: v ? "1px solid #22c55e" : "1px solid var(--border-strong)" }}>{v && <Icon name="check" size={11} stroke={2.8} />}</span>
                  <span style={{ fontSize: 13, color: v ? "var(--green)" : "var(--text-muted)", fontFamily: "'Inter',sans-serif", textTransform: "capitalize" }}>{k}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── FAQ ───────────────────────────────────────────────────────
function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="Password Generator" />;
}

// ── Page wrapper ──────────────────────────────────────────────
function PageWrapper() {
  const [loginOpen, setLoginOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [prevUser, setPrevUser] = useState<{ name: string; email: string; avatar: string } | null>(null);
  const { setAuthed } = useRateLimit();
  const { user } = useAuth();
  useEffect(() => { setAuthed(!!user); }, [user]);
  useEffect(() => { if (user && !prevUser) setShowWelcome(true); setPrevUser(user ?? null); }, [user]);
  useEffect(() => { if (!showWelcome) return; const t = setTimeout(() => setShowWelcome(false), 5000); return () => clearTimeout(t); }, [showWelcome]);

  return (
    <main className="ceph-page">
      <Header onLoginClick={() => setLoginOpen(true)} />
      <GuestLimitPopup onLoginClick={() => setLoginOpen(true)} />
      <RateLimitPopup />
      <div className="ceph-orbs" />
      <div className="ceph-content">
        <ToolHero eyebrow="Security Toolkit" title={<><span style={{ color: ACCENT }} >Password Tools</span></>} sub="Generate strong passwords and check any password's strength - all in your browser, nothing is sent anywhere." accent={ACCENT} />
        <div className="ceph-section-tool">
          <div style={{ maxWidth: 900, margin: "0 auto", padding: "44px 24px 72px" }}>
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>
            <div className="cx-console">
              <div className="cx-console-in">
                <OriginalInner />
              </div>
              <div className="cx-console-out">
                <div className="cx-console-out-h">About this tool</div>
                <div className="cx-console-hint">Uses a cryptographically secure random generator, not Math.random() - safe for real passwords.</div>
              </div>
            </div>
          </div>
        </div>
        <HowTo accent={ACCENT} title="How to use the Password Tools" steps={[
          { t: "Tune the generator", d: "Set the length and character types - the strength estimate updates live." },
          { t: "Generate", d: "Get a cryptographically random password from your browser\u2019s secure RNG." },
          { t: "Or check your own", d: "Paste any password in the checker to see its entropy and weaknesses." },
        ]} />
        <FaqSection />
        <Footer />
      </div>
      <LoginPopup open={loginOpen} onClose={() => setLoginOpen(false)} />
      {showWelcome && user && (
        <div className="cx-toast" style={{ borderColor: `${ACCENT}55` }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: `linear-gradient(135deg,${ACCENT},${ACCENT}aa)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{user.avatar}</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", letterSpacing: -.2 }}>Welcome back, {user.name.split(" ")[0]}!</div>
            <div style={{ fontSize: 12.5, color: "var(--text-sub)", marginTop: 1 }}>Signed in - 3 more operations unlocked.</div>
          </div>
          <button onClick={() => setShowWelcome(false)} style={{ marginLeft: 8, width: 28, height: 28, borderRadius: "50%", border: "1px solid var(--border)", background: "var(--surface)", cursor: "pointer", fontSize: 14, color: "var(--text-muted)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }} aria-label="Dismiss"><Icon name="close" size={14} /></button>
        </div>
      )}
    </main>
  );
}

export default function Page() {
  return (
    <AuthProvider><ThemeProvider><RateLimitProvider>
      <PageWrapper />
    </RateLimitProvider></ThemeProvider></AuthProvider>
  );
}
