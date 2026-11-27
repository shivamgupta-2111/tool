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
import FAQS from "../data-faqs/ulid.json";
import { securityPost } from "@/lib/securityFetch";

const ACCENT = "#f59e0b";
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
  const [count, setCount] = useState("5");
  const [ulids, setUlids] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [countError, setCountError] = useState<string | null>(null);
  const gen = async () => {
    const countValue = parseInt(count) || 0;

    if (countValue < 1 || countValue > 50) {
      setCountError("Please enter a number between 1 and 50.");
      return;
    }

    setCountError(null); // Clear error on valid input

    if (!consume()) return;
    setLoading(true);
    const fd = new FormData();
    fd.append("action", "ulid");
    fd.append("count", count);
    const r = await securityPost(fd);
    const d = await r.json();
    setUlids(d.ulids);
    setLoading(false);
  };


  const copy = () => {
    navigator.clipboard.writeText(ulids.join("\n")).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };
  return (
    <div>
      <div style={BLK}>
        <Label>Count (max 50)</Label>
        <input style={INP} type="number" min="1" max="50" value={count} onChange={e => setCount(e.target.value)} />
        {countError && <ErrBox>{countError}</ErrBox>}
        <Btn label={loading ? "Generating…" : `Generate ULID${parseInt(count) > 1 ? "s" : ""}`} disabled={loading} onClick={gen} accent={ACCENT} />
      </div>
      {ulids.length > 0 && (
        <div style={OUT}>
          <OutLabel>{ulids.length} ULID{ulids.length > 1 ? "s" : ""} - 10-char timestamp + 16-char random</OutLabel>
          <div style={MONO}>{ulids.join("\n")}</div>
          <CopyBtn done={copied} onClick={copy} label={copied ? "✓ Copied" : "Copy all"} />
        </div>
      )}

    </div>
  );
}


function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="ULID Generator" />;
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
        <ToolHero eyebrow="Apple Toolkit / Security Toolkit" title={<>ULID Generator</>} sub="Universally Unique Lexicographically Sortable Identifiers - 26 chars, 10-char timestamp prefix." accent={ACCENT} />
        <div className="ceph-section-tool">
          <div style={{ maxWidth: 900, margin: "0 auto", padding: "44px 24px 72px" }}>
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>
            <div className="cx-console">
              <div className="cx-console-in">
                <OriginalInner />
              </div>
              <div className="cx-console-out">
                <div className="cx-console-out-h">About this tool</div>
                <div className="cx-console-hint">Sortable, timestamp-prefixed IDs - the first 10 characters always encode the exact creation time.</div>
              </div>
            </div>
          </div>
        </div>
        <HowTo accent={ACCENT} title="How to use the ULID Generator" steps={[
          { t: "Pick a count", d: "Up to 50 ULIDs per batch." },
          { t: "Generate", d: "Each ULID is a 10-char timestamp + 16 random chars - they sort by creation time." },
          { t: "Check the decoder", d: "After generating, the panel below decodes the timestamp inside your first ULID." },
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