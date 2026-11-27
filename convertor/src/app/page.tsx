"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { ThemeProvider } from "./components/theme";
import { AuthProvider, useAuth } from "./components/auth";
import LoginPopup from "./components/login";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { ToolHero, FaqBlock, HowTo } from "./components/shell";
import FAQS from "./data-faqs/home.json";
import { useRouter } from "next/navigation";
import { SearchBox, Highlight, NoResults, score } from "./components/ToolSearch";
import { Icon, type IconName } from "./components/icons";

const ACCENT = "#6366f1";
const A2 = "#818cf8";
const isMobile = typeof window !== 'undefined' && window.innerWidth < 768; // Adjust breakpoint if needed

const TOOLS = [
  { href: "/image", emoji: "🖼️", label: "Image Convertor", accent: "#6366f1", desc: "Convert between JPG, PNG, WEBP, SVG, GIF, BMP, TIFF, ICO and AVIF.", formats: ["JPG", "PNG", "WEBP", "SVG", "GIF", "BMP", "TIFF", "ICO", "AVIF"], badge: "9 formats" },
  { href: "/document", emoji: "📄", label: "Document Convertor", accent: "#0ea5e9", desc: "PDF ↔ DOCX ↔ XLSX ↔ PPTX ↔ TXT ↔ HTML. Includes HTML to PDF.", formats: ["PDF", "DOCX", "XLSX", "PPTX", "TXT", "HTML", "CSV", "RTF"], badge: "9 formats" },
  { href: "/audio", emoji: "🎵", label: "Audio & Video", accent: "#E8631A", desc: "Convert between MP3, WAV, AAC, OGG, FLAC, MP4, MOV, AVI, WEBM and more.", formats: ["MP3", "MP4", "WAV", "AAC", "OGG", "FLAC", "MOV", "AVI", "WEBM"], badge: "17 formats" },
  { href: "/data", emoji: "{ }", label: "Data & Print", accent: "#22c55e", desc: "Convert JSON ↔ YAML ↔ TOML ↔ XML ↔ CSV. Render Markdown to HTML.", formats: ["JSON", "YAML", "TOML", "XML", "CSV", "Markdown"], badge: "7 formats" },
];

const STATS = [["4", "Convertors"], ["42+", "Formats"], ["0", "Data Stored"], ["∞", "Free Forever"]];

const KEYWORDS: Record<string, string> = {
  "/image": "photo picture image jpeg",
  "/document": "word excel powerpoint document office",
  "/audio": "music sound song video movie m4a mkv",
  "/data": "markdown md print spreadsheet",
};
const SUGGESTIONS = ["PNG", "MP3", "PDF", "JSON", "MP4"];
const ICONS: Record<string, IconName> = { "/image": "image", "/document": "doc", "/audio": "wave", "/data": "braces" };

function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="the Apple Convertor" />;
}

function Inner() {
  const { user } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const results = !searching ? TOOLS : TOOLS
    .map(t => ({ t, s: score(query, [t.label, t.desc, t.badge, t.formats.join(" "), KEYWORDS[t.href]]) }))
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
        <ToolHero eyebrow="Apple Toolkit / Convertor" accent={ACCENT}
          title={<>Convert anything.<br />Instantly.</>}
          sub="Audio, video, images, documents, data formats - pick a convertor, drop your file, download in seconds."
          status="4 convertors · Live" />
        <div className="cx-frame" style={{ background: "transparent" }}>
          <div className="cx-stats" style={{ "--stat-cols": STATS.length } as React.CSSProperties}>
            {STATS.map(([v, l]) => (
              <div key={l} className="cx-stat">
                <div className="cx-stat-v">{v}</div>
                <div className="cx-stat-l">{l}</div>
              </div>
            ))}
          </div>
        </div>
        <br></br>
        {/* CONVERTOR TILES */}
        <section className="ceph-section-tool">
          <div className="cx-frame" style={{ background: "transparent" }}>
            <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 24px 0" }}>
              <div style={{ maxWidth: 560, margin: "0 auto" }}>
                <SearchBox
                  value={query}
                  onChange={setQuery}
                  accent={ACCENT}
                  placeholder="Search by name or format - e.g. PNG, MP3, PDF, JSON"
                  status={searching ? `${results.length} of ${TOOLS.length} convertors` : undefined}
                  onEnter={() => { if (results[0]) router.push(results[0].href); }}
                />
              </div>
              {searching && results.length === 0 && (
                <div style={{ paddingTop: 20, paddingBottom: 80 }}>
                  <NoResults query={query.trim()} suggestions={SUGGESTIONS} onPick={setQuery} />
                </div>
              )}
            </div>

            <div hidden={searching && results.length === 0} style={{
              maxWidth: 1100,
              margin: "0 auto",
              padding: "20px 24px 80px",
              display: searching && results.length === 0 ? "none" : "grid",
              gridTemplateColumns: isMobile ? "repeat(1, 1fr)" : "repeat(2, 1fr)", // Switch to 1 column on mobile
              gap: 20
            }}>
              {results.map(t => (
                <Link key={t.href} href={t.href} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 14, padding: 32, textDecoration: "none", display: "block", transition: "all .25s", position: "relative", overflow: "hidden" }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = "translateY(-4px)"; el.style.borderColor = `${t.accent}30`; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = "none"; el.style.borderColor = "var(--border)"; }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                    <div style={{ width: 56, height: 56, borderRadius: 14, background: "var(--surface)", border: "1px solid var(--border-strong)", display: "flex", alignItems: "center", justifyContent: "center", color: t.accent }}><Icon name={ICONS[t.href] ?? "convert"} size={24} /></div>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 14, color: t.accent, background: `${t.accent}18`, border: `1px solid ${t.accent}30` }}>{t.badge}</span>
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", letterSpacing: -0.5, marginBottom: 10 }}><Highlight text={t.label} query={query} /></div>
                  <div style={{ fontSize: 14, color: "var(--text-sub)", lineHeight: 1.7, marginBottom: 20 }}><Highlight text={t.desc} query={query} /></div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 20 }}>
                    {t.formats.map(f => <span key={f} style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", background: "var(--surface)", borderRadius: 5, padding: "3px 8px", border: "1px solid var(--border)", ...(searching && score(query, [f]) > 0 ? { color: t.accent, borderColor: `${t.accent}60`, background: `${t.accent}14` } : {}) }}>{f}</span>)}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: t.accent }}>Open convertor →</div>
                </Link>
              ))}
            </div>

          </div>
        </section>

        <HowTo accent={ACCENT} title="How to use the Convertor" steps={[
          { t: "Choose a convertor", d: "Image, audio, document or data - pick the tile that matches your file below." },
          { t: "Drop your file", d: "Drag it in and choose the target format from the list." },
          { t: "Convert and download", d: "Hit Convert and save the result - most files finish in under two seconds." },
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
            <div style={{ fontSize: 12.5, color: "var(--text-sub)", marginTop: 1 }}>Signed in to Apple Convertor.</div>
          </div>
          <button onClick={() => setShowWelcome(false)} style={{ marginLeft: 8, width: 28, height: 28, borderRadius: "50%", border: "1px solid var(--border)", background: "var(--surface)", cursor: "pointer", fontSize: 15, color: "var(--text-muted)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }} aria-label="Dismiss"><Icon name="close" size={14} /></button>
        </div>
      )}
    </main>
  );
}

export default function ConvertorHome() {
  return <AuthProvider><ThemeProvider><Inner /></ThemeProvider></AuthProvider>;
}
