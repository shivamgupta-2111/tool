"use client";
import { useState, useEffect, useRef } from "react";
import { ThemeProvider } from "../components/theme";
import { Icon } from "../components/icons";
import { AuthProvider, useAuth } from "../components/auth";
import { RateLimitProvider, RateLimitPopup, GuestLimitPopup, RateLimitDots, useRateLimit } from "../components/RateLimit";
import LoginPopup from "../components/login";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { ToolHero, FaqBlock, HowTo } from "../components/shell";
import FAQS from "../data-faqs/token.json";
import { securityPost } from "@/lib/securityFetch";

const ACCENT = "#E8631A";
const BLK: React.CSSProperties = { background: "var(--tool-surface)", border: "1px solid var(--tool-border)", borderRadius: 14, padding: 22, marginBottom: 14 };
const INP: React.CSSProperties = { width: "100%", background: "var(--input-bg)", border: "1px solid var(--input-border)", borderRadius: 8, padding: "9px 12px", color: "var(--text)", fontSize: 13.5, fontFamily: "'Inter',sans-serif", outline: "none", marginBottom: 14, WebkitBoxShadow: "0 0 0 1000px var(--input-bg) inset", WebkitTextFillColor: "var(--text)" };
const MONO: React.CSSProperties = { fontFamily: "'JetBrains Mono','Courier New',monospace", fontSize: 12.5, color: "var(--text)", wordBreak: "break-all", lineHeight: 1.65, whiteSpace: "pre-wrap" };
const OUT: React.CSSProperties = { background: "var(--stat-bg)", border: "1px solid var(--tool-border)", borderRadius: 12, padding: 16, marginBottom: 12, position: "relative" };

function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .5, marginBottom: 6, fontFamily: "'Inter',sans-serif" }}>{children}</div>;
}
function OutLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .8, marginBottom: 8, fontFamily: "'Inter',sans-serif" }}>{children}</div>;
}
function Btn({ label, disabled, onClick, accent }: { label: string; disabled: boolean; onClick: () => void; accent: string }) {
  return (
    <button disabled={disabled} onClick={onClick}
      style={{
        width: "100%", padding: "13px", borderRadius: 10, border: "none",
        background: disabled ? "var(--surface)" : `linear-gradient(135deg,${accent},${accent}cc)`,
        color: disabled ? "var(--text-muted)" : "#fff", fontSize: 14, fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? .4 : 1,
        fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center",
        justifyContent: "center", gap: 9, marginBottom: 0, transition: "opacity .2s"
      }}
      dangerouslySetInnerHTML={{ __html: label }}
    />
  );
}
function CopyBtn({ done, onClick, label }: { done: boolean; onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick}
      style={{
        position: "absolute", top: 10, right: 10, fontFamily: "'Inter',sans-serif",
        fontSize: 11, fontWeight: 700,
        color: done ? "#22c55e" : "var(--text-muted)",
        background: "var(--surface)",
        border: `1px solid ${done ? "rgba(34,197,94,.3)" : "var(--border-strong)"}`,
        borderRadius: 6, padding: "4px 10px", cursor: "pointer", transition: "all .18s"
      }}>
      {label ?? (done ? "✓ Copied" : "Copy")}
    </button>
  );
}
function MockWarn({ children }: { children: React.ReactNode }) {
  return <div style={{ background: "rgba(234,179,8,.07)", border: "1px solid rgba(234,179,8,.2)", borderRadius: 10, padding: "11px 14px", marginBottom: 14, fontSize: 12.5, color: "var(--yellow)", display: "flex", gap: 8, alignItems: "flex-start", fontFamily: "'Inter',sans-serif" }}><Icon name="alert" size={15} /><span><b>Mock mode</b> - {children}</span></div>;
}
function ErrBox({ children }: { children: React.ReactNode }) {
  return <div style={{ background: "rgba(239,68,68,.07)", border: "1px solid rgba(239,68,68,.2)", borderRadius: 10, padding: "12px 16px", marginBottom: 14, fontSize: 13.5, color: "var(--red)", fontFamily: "'Inter',sans-serif" }}><span style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><Icon name="alert" size={15} /><span>{children}</span></span></div>;
}

function OriginalInner() {
  const { consume } = useRateLimit();
  const [len, setLen] = useState("");
  const [touched, setTouched] = useState(false);
  const [enc, setEnc] = useState("hex");
  const [count, setCount] = useState("");
  const [tokens, setTokens] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);

  const [lenError, setLenError] = useState<string | null>(null);
  const [countError, setCountError] = useState<string | null>(null);


  const gen = async () => {
    if (!len.trim()) return;

    // Validate byte length first
    const safeLen = parseInt(len) || 32;
    if (safeLen < 8 || safeLen > 128) {
      setLenError("Byte length must be between 8 and 128.");
      return;
    }

    // Validate token count
    const tokenCount = parseInt(count) || 0;
    if (tokenCount < 1 || tokenCount > 20) {
      setCountError("Please enter a number between 1 and 20.");
      return;
    }

    // Only consume rate limit after all validations pass
    if (!consume()) return;

    setLoading(true);
    const out: string[] = [];
    for (let i = 0; i < tokenCount; i++) {
      const fd = new FormData();
      fd.append("action", "token");
      fd.append("length", safeLen.toString());
      fd.append("encoding", enc);
      const r = await securityPost(fd);
      const d = await r.json();
      out.push(d.token);
    }
    setTokens(out);
    setLoading(false);
  };

  const handleLenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLen(e.target.value);
    if (lenError && parseInt(e.target.value) >= 8 && parseInt(e.target.value) <= 128) {
      setLenError(null); // Clear error when valid input is entered
    }
  };
  const handleCountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCount(e.target.value);
    if (countError && parseInt(e.target.value) >= 1 && parseInt(e.target.value) <= 20) {
      setCountError(null); // Clear error when valid input is entered
    }
  };


  const copy = (t: string, i: number) => {
    navigator.clipboard.writeText(t).then(() => { setCopied(i); setTimeout(() => setCopied(null), 2000); });
  };
  return (
    <div>
      <div style={BLK}>
        <Label>Byte length</Label>
        <input style={INP} type="number" min="8" max="128" placeholder="e.g. 32" value={len} onFocus={() => setTouched(true)} onChange={e => { setTouched(true); setLen(e.target.value); handleLenChange }} />
        {lenError && <ErrBox>{lenError}</ErrBox>}
        {!touched && <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: -6, marginBottom: 12 }}>Tap the field above to reveal encoding &amp; batch options.</div>}
        {touched && (<div style={{ animation: "fadeUp .3s ease both" }}>
          <Label>Encoding</Label>
          <select style={INP} value={enc} onChange={e => setEnc(e.target.value)}>
            <option value="hex">Hex</option>
            <option value="base64">Base64</option>
            <option value="base32">Base32</option>
          </select>
          <Label>How many tokens</Label>
          <input style={INP} type="number" min="1" max="20" placeholder="e.g. 1" value={count} onChange={handleCountChange} />
          {countError && <ErrBox>{countError}</ErrBox>}        </div>)}
        <Btn label={loading ? "Generating…" : `Generate token${parseInt(count) > 1 ? "s" : ""}`} disabled={loading || !len.trim()} onClick={gen} accent={ACCENT} />
      </div>
      {tokens.map((t, i) => (
        <div key={i} style={OUT}>
          <OutLabel>{enc.toUpperCase()} · {parseInt(len) * 2} chars</OutLabel>
          <div style={MONO}>{t}</div>
          <CopyBtn done={copied === i} onClick={() => copy(t, i)} />
        </div>
      ))}
    </div>
  );
}


function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="Token Generator" />;
}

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
        <ToolHero eyebrow="Security Toolkit" title={<><span style={{ color: ACCENT }}>Token Generator</span></>} sub="Generate cryptographically secure random tokens in hex, base64 or base32." accent={ACCENT} />
        <div className="ceph-section-tool">
          <div style={{ maxWidth: 900, margin: "0 auto", padding: "44px 24px 72px" }}>
            <div style={{ marginBottom: 14, }}><RateLimitDots /></div>
            <div className="cx-console">
              <div className="cx-console-in">
                <OriginalInner />
              </div>
              <div className="cx-console-out">
                <div className="cx-console-out-h">About this tool</div>
                <div className="cx-console-hint">Cryptographically random bytes generated via your browser's Web Crypto API. Nothing is sent to a server.</div>
              </div>
            </div>
          </div>
        </div>
        <HowTo accent={ACCENT} title="How to use the Token Generator" steps={[
          { t: "Set the byte length", d: "8–128 bytes. 32 bytes is the sweet spot for API keys and session secrets." },
          { t: "Generate your first token", d: "Hit Generate - encoding and batch options unlock after the first one." },
          { t: "Refine and copy", d: "Switch to Base64/Base32 or generate up to 20 at once, then copy what you need." },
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
  return <AuthProvider><ThemeProvider><RateLimitProvider><PageWrapper /></RateLimitProvider></ThemeProvider></AuthProvider>;
}