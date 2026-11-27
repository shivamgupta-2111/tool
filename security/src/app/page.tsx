"use client";
import { useState, useEffect } from "react";
import { ThemeProvider } from "./components/theme";
import { AuthProvider, useAuth } from "./components/auth";
import LoginPopup from "./components/login";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { ToolHero, FaqBlock, HowTo } from "./components/shell";
import FAQS from "./data-faqs/home.json";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchBox, Highlight, NoResults, score } from "./components/ToolSearch";
import { SECURITY_TOOLS } from "./components/navTools";
import { Icon, type IconName } from "./components/icons";

const ACCENT = "#ef4444";
const A2 = "#f87171";

const TOOLS = [
  { href: "/token", emoji: "🎲", label: "Token Generator", desc: "Cryptographically secure random tokens in hex, base64 or base32.", accent: "#E8631A", tag: "Hex/B64/B32" },
  { href: "/hash", emoji: "", label: "Hash Text", desc: "MD5, SHA-1, SHA-256, SHA-512, SHA-3, Blake2b - instant client-side.", accent: "#6366f1", tag: "7 algorithms" },
  { href: "/uuid", emoji: "🆔", label: "UUID Generator", desc: "Generate UUID v1, v4 or v5 - single or batch up to 50.", accent: "#0ea5e9", tag: "v1/v4/v5" },
  { href: "/ulid", emoji: "⚡", label: "ULID Generator", desc: "Lexicographically sortable identifiers - 26 chars, timestamp-prefixed.", accent: "#f59e0b", tag: "Sortable IDs" },
  { href: "/encrypt", emoji: "🔐", label: "Encrypt & Decrypt", desc: "AES-256-CFB symmetric encryption with PBKDF2 key derivation.", accent: "#22c55e", tag: "AES-256" },
  { href: "/hmac", emoji: "🔏", label: "HMAC Generator", desc: "Generate HMAC authentication signatures with SHA-256, SHA-512, SHA-1 or MD5.", accent: "#8b5cf6", tag: "4 algorithms" },
  { href: "/rsa", emoji: "🗝️", label: "RSA Key Pair", desc: "Generate 1024, 2048 or 4096-bit RSA key pairs in PEM format.", accent: "#ec4899", tag: "Up to 4096-bit" },
  { href: "/password", emoji: "🔑", label: "Password Generator", desc: "Generate strong passwords + real-time strength analyser with entropy score.", accent: "#E8631A", tag: "+ Checker" },
  { href: "/lock", emoji: "🔒", label: "Lock Document", desc: "Password-protect any PDF with AES-256 encryption.", accent: "#ef4444", tag: "AES-256 PDF" },
  { href: "/pdf-sig", emoji: "📋", label: "PDF Signature Checker", desc: "Inspect signatures, encryption status, page count and metadata.", accent: "#22c55e", tag: "Inspect" },
  { href: "/watermark", emoji: "🏷️", label: "Add Watermark", desc: "Multiple watermarks per page - each with colour, opacity, angle, tiled.", accent: "#0ea5e9", tag: "Multi-layer" },
];

// Extra search words, taken from the shared tool list (matched by page slug)
const KEYWORDS: Record<string, string> = Object.fromEntries(
  SECURITY_TOOLS.map(t => [t.href.split("/").pop() ?? "", `${t.keywords ?? ""} ${t.tag ?? ""}`]),
);
const SUGGESTIONS = ["Password", "Hash", "PDF", "Encrypt", "UUID"];
const ICON_BY_SLUG: Record<string, IconName> = Object.fromEntries(
  SECURITY_TOOLS.map(t => [t.href.split("/").pop() ?? "", t.icon]),
);

function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="the Apple Security Toolkit" />;
}

function Inner() {
  const { user } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const results = !searching ? TOOLS : TOOLS
    .map(t => ({ t, s: score(query, [t.label, t.desc, t.tag, KEYWORDS[t.href.split("/").pop() ?? ""]]) }))
    .filter(r => r.s > 0)
    .sort((x, y) => y.s - x.s)
    .map(r => r.t);
  const [showWelcome, setShowWelcome] = useState(false);
  const [prevUser, setPrevUser] = useState<typeof user>(null);
  useEffect(() => { if (user && !prevUser) setShowWelcome(true); setPrevUser(user ?? null); }, [user]);
  useEffect(() => { if (!showWelcome) return; const t = setTimeout(() => setShowWelcome(false), 5000); return () => clearTimeout(t); }, [showWelcome]);

  return (
    <main className="ceph-page">
      <Header onLoginClick={() => setLoginOpen(true)} />
      <div className="ceph-orbs" />
      <div className="ceph-content">

        {/* HERO */}
        <ToolHero eyebrow="Security" accent={ACCENT}
          title={<>Your security,<br /><span style={{ color: ACCENT }} >Your browser.</span></>}
          sub="11 cryptographic and privacy tools - tokens, hashes, encryption, RSA, passwords, PDF security and watermarking. Everything runs locally."
          status="11 tools · Live" />

        {/* TOOL TILES */}

        <section className="ceph-section-tool">
          <div className="cx-frame" style={{ background: "transparent" }}>
            <div style={{ padding: "56px 48px 14px", textAlign: "center" }}>
              <h2 className="cx-faq-title" style={{ marginBottom: 20 }}>Pick a tool.</h2>
              <div style={{ maxWidth: 560, margin: "0 auto", textAlign: "left" }}>
                <SearchBox
                  value={query}
                  onChange={setQuery}
                  accent={ACCENT}
                  placeholder={`Search ${TOOLS.length} security tools - e.g. password, SHA-256, PDF`}
                  status={searching ? `${results.length} of ${TOOLS.length} tools` : undefined}
                  onEnter={() => { if (results[0]) router.push(results[0].href); }}
                />
              </div>
            </div>
            {searching && results.length === 0 && (
              <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 24px 100px" }}>
                <NoResults query={query.trim()} suggestions={SUGGESTIONS} onPick={setQuery} />
              </div>
            )}
            <div hidden={searching && results.length === 0} style={{ maxWidth: 1200, margin: "0 auto", padding: "0 24px 100px", display: searching && results.length === 0 ? "none" : "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 16 }}>
              {results.map(t => (
                <Link key={t.href} href={t.href} style={{
                  background: "var(--card)", border: "1px solid var(--border)", borderRadius: 14, padding: 26,
                  textDecoration: "none", display: "block", transition: "all .25s", position: "relative", overflow: "hidden",
                }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = "translateY(-3px)"; el.style.borderColor = `${t.accent}30`; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = "none"; el.style.borderColor = "var(--border)"; }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                    <div style={{ width: 50, height: 50, borderRadius: 13, background: `${t.accent}18`, border: `1px solid ${t.accent}28`, display: "flex", alignItems: "center", justifyContent: "center", color: t.accent }}><Icon name={ICON_BY_SLUG[t.href.split("/").pop() ?? ""] ?? "shield"} size={22} /></div>
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", letterSpacing: -0.3, marginBottom: 8 }}><Highlight text={t.label} query={query} /></div>
                  <div style={{ fontSize: 13.5, color: "var(--text-sub)", lineHeight: 1.65, marginBottom: 16 }}><Highlight text={t.desc} query={query} /></div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: t.accent, display: "flex", alignItems: "center", gap: 5 }}>Open tool →</div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <HowTo accent={ACCENT} title="How to use the Security Suite" steps={[
          { t: "Pick a tool below", d: "Tokens, hashes, encryption, RSA keys, password tools, file locking, PDF signatures, watermarks." },
          { t: "Enter your input", d: "Type or drop what you need processed. All cryptography runs locally via your browser\u2019s Web Crypto." },
          { t: "Get the result", d: "Copy or download the output. Nothing you enter ever leaves this tab." },
        ]} />

        <FaqSection />
        <Footer />
      </div>

      <LoginPopup open={loginOpen} onClose={() => setLoginOpen(false)} />
      {showWelcome && user && (
        <div className="cx-toast" style={{ borderColor: `${ACCENT}55` }}>
          <div style={{ width: 38, height: 38, borderRadius: "50%", background: `linear-gradient(135deg,${ACCENT},${A2})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{user.avatar}</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", letterSpacing: -.2 }}>Welcome back, {user.name.split(" ")[0]}!</div>
            <div style={{ fontSize: 12.5, color: "var(--text-sub)", marginTop: 1 }}>Signed in - all tools unlocked.</div>
          </div>
          <button onClick={() => setShowWelcome(false)} style={{ marginLeft: 8, width: 28, height: 28, borderRadius: "50%", border: "1px solid var(--border)", background: "var(--surface)", cursor: "pointer", fontSize: 15, color: "var(--text-muted)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }} aria-label="Dismiss"><Icon name="close" size={14} /></button>
        </div>
      )}
    </main>
  );
}

export default function SecurityHome() {
  return <AuthProvider><ThemeProvider><Inner /></ThemeProvider></AuthProvider>;
}
