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
import FAQS from "../data-faqs/rsa.json";
import { securityPost } from "@/lib/securityFetch";

const ACCENT = "#ec4899";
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

function ErrBox({ children }: { children: React.ReactNode }) {
  return <div style={{ background: "rgba(239,68,68,.07)", border: "1px solid rgba(239,68,68,.2)", borderRadius: 10, padding: "12px 16px", marginBottom: 14, fontSize: 13.5, color: "var(--red)", fontFamily: "'Inter',sans-serif" }}><span style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><Icon name="alert" size={15} /><span>{children}</span></span></div>;
}

function OriginalInner() {
  const { consume } = useRateLimit();
  const [bits, setBits] = useState("2048");
  const [result, setResult] = useState<{ private_key: string; public_key: string; bits: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [mock, setMock] = useState(false);
  const [copied, setCopied] = useState<"priv" | "pub" | null>(null);
  const [fp, setFp] = useState("");
  useEffect(() => {
    if (!result) { setFp(""); return; }
    (async () => {
      try {
        const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(result.public_key));
        const hex = Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, "0"));
        setFp("SHA256:" + hex.slice(0, 12).join(":"));
      } catch { setFp(""); }
    })();
  }, [result]);
  const gen = async () => {
    if (!consume()) return;
    setLoading(true);
    const fd = new FormData();
    fd.append("action", "rsa"); fd.append("bits", bits);
    const r = await securityPost(fd);
    const d = await r.json(); setResult(d); setMock(d.mock); setLoading(false);
  };

  const copy = (text: string, k: "priv" | "pub") => {
    navigator.clipboard.writeText(text).then(() => { setCopied(k); setTimeout(() => setCopied(null), 2000); });
  };

  return (
    <div>
      <div style={BLK}>
        <Label>Key size</Label>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {["1024", "2048", "4096"].map(b => (
            <button key={b} onClick={() => setBits(b)}
              style={{
                flex: 1, padding: "11px", borderRadius: 8, border: "1px solid", cursor: "pointer", fontFamily: "'Inter',sans-serif", fontSize: 13, fontWeight: 700, transition: "all .18s",
                borderColor: bits === b ? ACCENT + "50" : "var(--border-strong)",
                background: bits === b ? ACCENT + "18" : "var(--surface)",
                color: bits === b ? ACCENT : "var(--text-sub)"
              }}>
              {b}-bit
            </button>
          ))}
        </div>
        <Btn label={loading ? "Generating…" : "Generate RSA Key Pair"} disabled={loading} onClick={gen} accent={ACCENT} />
      </div>
      {result && fp && (
        <div style={{ animation: "fadeUp .3s ease both", margin: "0 0 12px", padding: "13px 18px", borderRadius: 16, background: "var(--accent-bg)", border: "1px solid var(--accent-border)", fontSize: 12.5, color: "var(--text-sub)", fontFamily: "'JetBrains Mono',monospace", overflowWrap: "anywhere" }}>
          Public-key fingerprint&nbsp; <strong style={{ color: ACCENT }}>{fp}</strong>
        </div>
      )}
      {result && (<>
        {[{ k: "pub" as const, label: "Public Key", val: result.public_key }, { k: "priv" as const, label: "Private Key", val: result.private_key }].map(({ k, label, val }) => (
          <div key={k} style={{ ...OUT, marginBottom: 12 }}>
            <OutLabel>{label} - {result.bits}-bit RSA</OutLabel>
            <div style={{ ...MONO, maxHeight: 180, overflowY: "auto" }}>{val}</div>
            <CopyBtn done={copied === k} onClick={() => copy(val, k)} label={copied === k ? "✓ Copied" : "Copy"} />
          </div>
        ))}
      </>)}
    </div>
  );
}


function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="RSA Key Pair" />;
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
        <ToolHero eyebrow="Security Toolkit" title={<><span style={{ color: ACCENT }} >RSA Key Pair</span></>} sub="Generate RSA public and private key pairs in PEM format - 1024, 2048 or 4096-bit." accent={ACCENT} />
        <div className="ceph-section-tool">
          <div style={{ maxWidth: 900, margin: "0 auto", padding: "44px 24px 72px" }}>
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>
            <div className="cx-console">
              <div className="cx-console-in">
                <OriginalInner />
              </div>
              <div className="cx-console-out">
                <div className="cx-console-out-h">About this tool</div>
                <div className="cx-console-hint">2048/4096-bit keypairs generated locally. Save your private key now - nothing is stored after you leave.</div>
              </div>
            </div>
          </div>
        </div>
        <HowTo accent={ACCENT} title="How to use the RSA Generator" steps={[
          { t: "Pick a key size", d: "2048-bit is the practical default; 4096 for long-term keys." },
          { t: "Generate the pair", d: "You get a public key to share and a private key to guard - plus a live fingerprint." },
          { t: "Save both keys", d: "Copy them now. Nothing is stored - refresh and they\u2019re gone forever." },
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