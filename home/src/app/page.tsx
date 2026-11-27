"use client";
import { useState, useEffect, useRef } from "react";
import { ThemeProvider, useTheme } from "./components/theme";
import { AuthProvider, useAuth } from "./components/auth";
import LoginPopup from "./components/login";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { ToolHero, FaqBlock, HowTo } from "./components/shell";
import FAQS from "./data/faqs.json";
import PromoSection from "./components/PromoSection";
import { URLS as URL } from "./config";
import { Icon } from "./components/icons";
import { NAV_GROUPS, SECURITY_GROUPS, SECURITY_TOOLS } from "./components/navTools";
import { SearchBox, Highlight, NoResults, score } from "./components/ToolSearch";
import type { IconName } from "./components/icons";

const ACCENT = "#E8631A";
const A2 = "#ff9500";

const TOOLS = [
  { name: "Reducy", icon: "compress" as IconName, keywords: "compress shrink reduce smaller size image video audio grayscale font whatsapp email", emoji: "🗜️", desc: "Compress images, video & audio. Smart share.", accent: "#E8631A", href: URL.reducy, cat: "compress", tag: "Multi-format" },
  { name: "OCR", icon: "scan" as IconName, keywords: "text extract scan recognise recognize image to text screenshot receipt", emoji: "🔍", desc: "Extract text from any image instantly.", accent: "#22c55e", href: URL.ocr, cat: "extract", tag: "Image → Text" },
  { name: "Meta Remover", icon: "eraser" as IconName, keywords: "metadata exif gps location privacy strip clean author", emoji: "🧹", desc: "Strip EXIF, GPS & hidden metadata from any file.", accent: "#ef4444", href: URL.meta, cat: "privacy", tag: "Privacy" },
  { name: "PDF Edit", icon: "fileEdit" as IconName, keywords: "pdf rotate resize header footer reorder pages edit", emoji: "✏️", desc: "Rotate, resize, header & footer, reorder pages.", accent: "#8b5cf6", href: URL.pdfEdit, cat: "pdf", tag: "4 operations" },
  { name: "PDF Split", icon: "split" as IconName, keywords: "pdf split extract pages range separate", emoji: "✂️", desc: "Split by range, extract pages, split every N.", accent: "#0ea5e9", href: URL.pdfSplit, cat: "pdf", tag: "4 modes" },
  { name: "PDF Merge", icon: "merge" as IconName, keywords: "pdf merge combine join", emoji: "🔗", desc: "Combine multiple PDFs. Drag to reorder.", accent: "#22c55e", href: URL.pdfMerge, cat: "pdf", tag: "Up to 20 PDFs" },
  { name: "Form Builder", icon: "form" as IconName, keywords: "form fill pdf fields survey", emoji: "📋", desc: "Build forms & fill PDF forms visually.", accent: "#f59e0b", href: URL.formBuilder, cat: "forms", tag: "8 field types" },
  { name: "Digital Sign", icon: "pen" as IconName, keywords: "signature sign esign document", emoji: "✍️", desc: "Draw, type or upload your signature on any doc.", accent: "#6366f1", href: URL.digitalSign, cat: "forms", tag: "3 methods" },
  { name: "Convertor", icon: "convert" as IconName, keywords: "convert format image audio video document data", emoji: "🔄", desc: "Audio, image, document & data format conversion.", accent: "#0ea5e9", href: URL.convertor, cat: "convert", tag: "42+ formats" },
  { name: "Security", icon: "shield" as IconName, keywords: "security crypto encryption password token hash rsa", emoji: "🔒", desc: "Tokens, hashes, encryption, RSA, passwords & more.", accent: "#ef4444", href: URL.security, cat: "security", tag: `${SECURITY_TOOLS.length} tools` },
];

const CATS = [
  { id: "all", label: "All" },
  { id: "compress", label: "Compress" },
  { id: "extract", label: "Extract" },
  { id: "privacy", label: "Privacy" },
  { id: "pdf", label: "PDF" },
  { id: "forms", label: "Forms & Sign" },
  { id: "convert", label: "Convert" },
  { id: "security", label: "Security" },
];

const STATS = [
  { n: "10", l: "Tools" },
  { n: "42+", l: "Formats" },
  { n: "0", l: "Data Stored" },
  { n: "Free", l: "Always" },
];

const PRINCIPLES = [
  { icon: "🚫", t: "Zero Data Stored", d: "Files processed in memory and discarded immediately after." },
  { icon: "🔒", t: "No Account Needed", d: "Every tool works instantly. No email required to start." },
  { icon: "⚡", t: "Fast by Default", d: "Browser-native processing where possible." },
  { icon: "🍁", t: "Canadian Privacy", d: "PIPEDA-aligned across every Apple product." },
  { icon: "🌍", t: "Open to Everyone", d: "Free, worldwide, no paywalls, no restrictions." },
];

// ── Search index: the 10 apps + every individual tool inside them ─────────────
interface SearchItem {
  key: string; name: string; desc: string; href: string; icon: IconName; accent: string;
  cat: string; where: string; tag?: string; keywords?: string; isSecurityApp?: boolean;
}
const SUB_TOOLS = NAV_GROUPS
  .find(g => g.label === "Extract & Convert")!.items
  .filter(t => t.label !== "OCR"); // OCR is already a top-level app
const SEARCH_INDEX: SearchItem[] = [
  ...TOOLS.map(t => ({
    key: `app-${t.name}`, name: t.name, desc: t.desc, href: t.href, icon: t.icon, accent: t.accent,
    cat: t.cat, where: "App", tag: t.tag, keywords: t.keywords, isSecurityApp: t.cat === "security",
  })),
  ...SUB_TOOLS.map(t => ({
    key: `conv-${t.label}`, name: t.label, desc: t.desc, href: t.href, icon: t.icon, accent: t.accent,
    cat: "convert", where: "Convertor", keywords: t.keywords,
  })),
  ...SECURITY_GROUPS.flatMap(g => g.items.map(t => ({
    key: `sec-${t.label}`, name: t.label, desc: t.desc, href: t.href, icon: t.icon, accent: t.accent,
    cat: "security", where: `Security · ${g.label}`, tag: t.tag, keywords: t.keywords,
  }))),
];
const SUGGESTIONS = ["PDF", "Password", "Compress", "JSON", "Encrypt", "PNG"];

const PRINCIPLE_ICONS: Record<string, IconName> = {
  "Zero Data Stored": "trash", "No Account Needed": "user", "Fast by Default": "bolt",
  "Canadian Privacy": "shield", "Open to Everyone": "globe",
};

function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="the Apple Toolkit" />;
}

function Inner() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [cat, setCat] = useState("all");
  const [loginOpen, setLoginOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [prevUser, setPrevUser] = useState<typeof user>(null);

  useEffect(() => { if (user && !prevUser) setShowWelcome(true); setPrevUser(user); }, [user]); // eslint-disable-line
  useEffect(() => { if (!showWelcome) return; const t = setTimeout(() => setShowWelcome(false), 5000); return () => clearTimeout(t); }, [showWelcome]);

  const [secOpen, setSecOpen] = useState(false);
  const secRef = useRef<HTMLDivElement>(null);

  // Open the Security panel from links like "/#security-tools" (header & footer)
  useEffect(() => {
    const fromHash = () => {
      if (window.location.hash === "#security-tools") {
        setSecOpen(true);
        setTimeout(() => secRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
      }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const toggleSecurity = () => {
    setSecOpen(open => {
      if (!open) setTimeout(() => secRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
      return !open;
    });
  };

  const pickCat = (id: string) => {
    setCat(id);
    if (id === "security") setSecOpen(true);
  };

  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const results = searching
    ? SEARCH_INDEX
      .filter(it => cat === "all" || it.cat === cat)
      .map(it => ({ it, s: score(query, [it.name, it.desc, it.tag, it.where, it.keywords]) }))
      .filter(r => r.s > 0)
      .sort((a, b) => b.s - a.s || a.it.name.localeCompare(b.it.name))
      .map(r => r.it)
    : [];
  const scopeTotal = SEARCH_INDEX.filter(it => cat === "all" || it.cat === cat).length;

  const openResult = (it: SearchItem) => {
    if (it.isSecurityApp) {
      // Show the full Security panel instead of leaving the page
      setQuery("");
      setSecOpen(true);
      setTimeout(() => secRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } else {
      window.open(it.href, "_blank", "noopener,noreferrer");
    }
  };

  const visible = cat === "all" ? TOOLS : TOOLS.filter(t => t.cat === cat);

  return (
    <main className="ceph-page">
      <div className="ceph-orbs" />
      <div className="ceph-content">
        <Header onLoginClick={() => setLoginOpen(true)} />

        {/* ── HERO ── */}
        <ToolHero eyebrow="Apple Toolkit" accent={ACCENT}
          title={<>Every file tool<br></br> <span style={{ color: "var(--accent)" }}>you'll ever need.</span></>}
          sub="Compress, convert, extract, protect - all free, private, and instant. No sign-up. No data stored."
        />
        <div className="cx-frame" style={{ background: "transparent" }}>
          <div className="cx-stats" style={{ "--stat-cols": STATS.length } as React.CSSProperties}>
            {STATS.map(st => (
              <div key={st.l} className="cx-stat">
                <div className="cx-stat-v">{st.n}</div>
                <div className="cx-stat-l">{st.l}</div>
              </div>
            ))}

          </div>
          <br></br>
        </div>

        {/* ── TOOLS ── */}
        <section id="tools" className="ceph-section ceph-section-tool" style={{ paddingTop: 72 }}>
          <div style={{ maxWidth: 1320, margin: "0 auto", padding: "0 24px 96px" }}>
            {/* Section header */}
            <div className="tk-head">
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: ACCENT, letterSpacing: 1.8, textTransform: "uppercase", marginBottom: 8 }}>The Toolkit</p>
                <h2 style={{ fontSize: "clamp(28px,4vw,44px)", fontWeight: 700, color: "var(--text)", letterSpacing: -1.5, lineHeight: 1.05 }}>
                  Pick your tool.
                </h2>
              </div>
              <SearchBox
                className="tk-search"
                value={query}
                onChange={setQuery}
                accent={ACCENT}
                placeholder={`Search ${SEARCH_INDEX.length} tools - e.g. PDF, password, PNG`}
                status={searching ? `${results.length} of ${scopeTotal} tools${cat !== "all" ? ` in ${CATS.find(c => c.id === cat)?.label}` : ""}` : undefined}
                onEnter={() => { if (results[0]) openResult(results[0]); }}
              />
            </div>
            {/* Category pills */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 28 }}>
              {CATS.map(ct => (
                <button key={ct.id} onClick={() => pickCat(ct.id)} aria-pressed={cat === ct.id}
                  style={{ padding: "7px 16px", borderRadius: 14, border: `1px solid ${cat === ct.id ? `${ACCENT}45` : "var(--border)"}`, background: cat === ct.id ? `${ACCENT}14` : "transparent", color: cat === ct.id ? ACCENT : "var(--text-muted)", fontSize: 12.5, fontWeight: 600, cursor: "pointer", transition: "all .2s", minHeight: 0 }}>
                  {ct.label}
                </button>
              ))}
            </div>

            {/* Search results */}
            {searching && (
              results.length === 0 ? (
                <NoResults query={query.trim()} suggestions={SUGGESTIONS} onPick={q => { setCat("all"); setQuery(q); }} />
              ) : (
                <div className="ts-grid">
                  {results.map(it => {
                    const inner = (
                      <>
                        <span className="nav-ic"><Icon name={it.icon} size={19} /></span>
                        <span className="ts-hit-tx">
                          <span className="ts-hit-where">{it.where}</span>
                          <span className="ts-hit-name"><Highlight text={it.name} query={query} /></span>
                          <span className="ts-hit-desc"><Highlight text={it.desc} query={query} /></span>
                        </span>
                        <span className="ts-hit-go"><Icon name={it.isSecurityApp ? "chevron" : "arrow"} size={16} /></span>
                      </>
                    );
                    const style = { "--t": it.accent } as React.CSSProperties;
                    return it.isSecurityApp ? (
                      <button key={it.key} type="button" className="ts-hit" style={style} onClick={() => openResult(it)}>{inner}</button>
                    ) : (
                      <a key={it.key} href={it.href} target="_blank" rel="noreferrer" className="ts-hit" style={style}>{inner}</a>
                    );
                  })}
                </div>
              )
            )}

            {/* Grid */}
            <div hidden={searching} style={{ display: searching ? "none" : "grid", gridTemplateColumns: "repeat(auto-fill,minmax(290px,1fr))", gap: 16 }}>
              {visible.map(tool => {
                const isSec = tool.cat === "security";
                const body = (
                  <>
                    {/* Top glow */}
                    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg,transparent,${tool.accent}50,transparent)`, opacity: 0.6 }} />
                    {/* Radial bg blob */}
                    <div style={{ position: "absolute", top: -50, right: -50, width: 180, height: 180, borderRadius: "50%", background: `radial-gradient(circle,${tool.accent}20 0%,transparent 70%)`, pointerEvents: "none" }} />

                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 18, position: "relative", width: "100%" }}>
                      <div style={{ width: 50, height: 50, borderRadius: 14, background: `${tool.accent}16`, border: `1px solid ${tool.accent}28`, display: "flex", alignItems: "center", justifyContent: "center", color: tool.accent }}>
                        <Icon name={tool.icon} size={22} />
                      </div>
                      <span style={{ fontSize: 10, fontWeight: 700, color: tool.accent, background: `${tool.accent}14`, border: `1px solid ${tool.accent}25`, borderRadius: 14, padding: "3px 10px", letterSpacing: .8, textTransform: "uppercase" }}>
                        {tool.tag}
                      </span>
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", letterSpacing: -.3, marginBottom: 7, position: "relative" }}>{tool.name}</div>
                    <div style={{ fontSize: 13.5, color: "var(--text-sub)", lineHeight: 1.7, marginBottom: 20, flex: 1, position: "relative" }}>{tool.desc}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: tool.accent, display: "flex", alignItems: "center", gap: 6, position: "relative" }}>
                      {isSec ? (
                        <>
                          {secOpen ? "Hide tools" : `View all ${SECURITY_TOOLS.length} tools`}
                          <span className="tk-chev"><Icon name="chevron" size={15} stroke={2.2} /></span>
                        </>
                      ) : (
                        <>
                          Open tool
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7h10M8 3l4 4-4 4" stroke={tool.accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </>
                      )}
                    </div>
                  </>
                );
                const style = { "--t": tool.accent } as React.CSSProperties;
                return isSec ? (
                  <button key={tool.name} type="button" className={`tk-card${secOpen ? " is-open" : ""}`} style={style}
                    aria-expanded={secOpen} aria-controls="security-tools" onClick={toggleSecurity}>
                    {body}
                  </button>
                ) : (
                  <a key={tool.name} href={tool.href} target="_blank" rel="noreferrer" className="tk-card" style={style}>
                    {body}
                  </a>
                );
              })}

              {/* ── Security tools panel ── */}
              {secOpen && visible.some(t => t.cat === "security") && (
                <div id="security-tools" ref={secRef} className="secp" role="region" aria-label="Security tools">
                  <div className="secp-head">
                    <div className="secp-title">
                      <span className="secp-badge"><Icon name="shield" size={26} /></span>
                      <div>
                        <div className="secp-eyebrow">Security suite</div>
                        <h3 className="secp-h">{SECURITY_TOOLS.length} tools to generate, encrypt and protect</h3>
                        <p className="secp-sub">Create tokens, passwords and keys, hash and encrypt text, and lock or watermark documents. Choose a tool to open it.</p>
                      </div>
                    </div>
                    <div className="secp-actions">
                      <a className="secp-hub" href={URL.security} target="_blank" rel="noreferrer">
                        Open Security hub <Icon name="external" size={14} />
                      </a>
                      <button type="button" className="secp-close" aria-label="Close security tools" onClick={() => setSecOpen(false)}>
                        <Icon name="close" size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="secp-groups">
                    {SECURITY_GROUPS.map(g => (
                      <div key={g.label} className="secp-group">
                        <div className="secp-gh">{g.label}<span>{String(g.items.length).padStart(2, "0")}</span></div>
                        <div className="secp-list">
                          {g.items.map(t => (
                            <a key={t.label} href={t.href} target="_blank" rel="noreferrer" className="secp-tool"
                              style={{ "--t": t.accent } as React.CSSProperties}>
                              <span className="nav-ic"><Icon name={t.icon} size={18} /></span>
                              <span className="secp-tx">
                                <span className="secp-name">{t.label}{t.tag && <span className="secp-tag">{t.tag}</span>}</span>
                                <span className="secp-desc">{t.desc}</span>
                              </span>
                              <span className="secp-go"><Icon name="arrow" size={16} /></span>
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── PRINCIPLES ── */}
        <section className="ceph-section ceph-section-alt">
          <div style={{ maxWidth: 1320, margin: "0 auto", padding: "80px 24px 88px" }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: ACCENT, letterSpacing: 1.8, textTransform: "uppercase", marginBottom: 10 }}>Our Principles</p>
            <h2 style={{ fontSize: "clamp(26px,3.5vw,40px)", fontWeight: 700, color: "var(--text)", letterSpacing: -1.2, marginBottom: 48, lineHeight: 1.1 }}>
              Built the Apple way.
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 32 }}>
              {PRINCIPLES.map(p => (
                <div key={p.t} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `${ACCENT}10`, border: `1px solid ${ACCENT}20`, display: "flex", alignItems: "center", justifyContent: "center", color: ACCENT }}><Icon name={PRINCIPLE_ICONS[p.t] ?? "shield"} size={20} /></div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", letterSpacing: -.2 }}>{p.t}</div>
                  <div style={{ fontSize: 13.5, color: "var(--text-sub)", lineHeight: 1.7 }}>{p.d}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <HowTo accent={ACCENT} title="How to use the Toolkit" steps={[
          { t: "Pick a tool", d: "Browse the categories below or use the menu - compress, convert, extract, protect and more." },
          { t: "Drop your file", d: "Every tool works right in your browser. Drag in a file or paste your text - no account needed." },
          { t: "Download the result", d: "Get your processed file instantly. Nothing is stored - refresh and it\u2019s gone." },
        ]} />

        <FaqSection />
        <PromoSection onLoginClick={() => setLoginOpen(true)} />
        <Footer />
      </div>

      <LoginPopup open={loginOpen} onClose={() => setLoginOpen(false)} />

      {showWelcome && user && (
        <div className="cx-toast" style={{ borderColor: `${ACCENT}55` }}>
          <div style={{ width: 38, height: 38, borderRadius: "50%", background: `linear-gradient(135deg,${ACCENT},${A2})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{user.avatar}</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", letterSpacing: -.2 }}>Welcome back, {user.name.split(" ")[0]}!</div>
            <div style={{ fontSize: 12.5, color: "var(--text-sub)", marginTop: 1 }}>You&apos;re signed in - all tools unlocked.</div>
          </div>
          <button onClick={() => setShowWelcome(false)} style={{ marginLeft: 8, width: 28, height: 28, borderRadius: "50%", border: "1px solid var(--border)", background: "var(--surface)", cursor: "pointer", fontSize: 15, color: "var(--text-muted)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }} aria-label="Dismiss"><Icon name="close" size={14} /></button>
        </div>
      )}

      <style>{`
        @keyframes shimmer { 0%{background-position:0% 50%} 100%{background-position:200% 50%} }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </main>
  );
}

export default function HomePage() {
  return (
    <AuthProvider><ThemeProvider><Inner /></ThemeProvider></AuthProvider>
  );
}
