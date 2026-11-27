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
import FAQS from "../data-faqs/data.json";

const ACCENT = "#22c55e";
const A2 = "#16a34a";

// reverse is right below it. The swap button flips between them instantly.
const CONVERSIONS = [
  { from: "json", to: "yaml", label: "JSON → YAML", emoji: "📋" },
  { from: "yaml", to: "json", label: "YAML → JSON", emoji: "📋" },
  { from: "json", to: "toml", label: "JSON → TOML", emoji: "⚙️" },
  { from: "toml", to: "json", label: "TOML → JSON", emoji: "⚙️" },
  { from: "json", to: "xml", label: "JSON → XML", emoji: "🏷️" },
  { from: "xml", to: "json", label: "XML → JSON", emoji: "🏷️" },
  { from: "json", to: "csv", label: "JSON → CSV", emoji: "📊" },
  { from: "csv", to: "json", label: "CSV → JSON", emoji: "📊" },
  { from: "md", to: "html", label: "Markdown → HTML", emoji: "✍️" },
  { from: "html", to: "md", label: "HTML → Markdown", emoji: "✍️" },
];

const EXAMPLES: Record<string, string> = {
  json: `{\n  "name": "Apple",\n  "version": "2.0",\n  "products": ["CPS", "Cloud", "Toolkit"],\n  "meta": {\n    "founded": 2022,\n    "country": "Canada"\n  }\n}`,
  yaml: `name: Apple\nversion: "2.0"\nproducts:\n  - CPS\n  - Cloud\n  - Toolkit\nmeta:\n  founded: 2022\n  country: Canada`,
  csv: `name,version,country\nApple,2.0,Canada`,
  md: `# Apple Toolkit\n\n**Free** utility tools for everyone.\n\n## Features\n- OCR extraction\n- Metadata remover\n- File convertor`,
  html: `<h1>Apple Toolkit</h1>\n<p>Free utility tools for everyone.</p>\n<h2>Features</h2>\n<li>OCR extraction</li>\n<li>Metadata remover</li>\n<li>File convertor</li>`,
  xml: `<root>\n  <name>Apple</name>\n  <version>2.0</version>\n  <country>Canada</country>\n</root>`,
  toml: `name = "Apple"\nversion = "2.0"\n\n[meta]\nfounded = 2022\ncountry = "Canada"`,
};

function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="Data Convertor" />;
}

function Inner() {
  const { user } = useAuth();
  const { consume, setAuthed } = useRateLimit();
  const [loginOpen, setLoginOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [prevUser, setPrevUser] = useState<typeof user>(null);
  const [active, setActive] = useState(CONVERSIONS[0]);
  const [input, setInput] = useState(EXAMPLES["json"] ?? "");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => { setAuthed(!!user); }, [user]); // eslint-disable-line
  useEffect(() => { if (user && !prevUser) setShowWelcome(true); setPrevUser(user ?? null); }, [user]); // eslint-disable-line
  useEffect(() => { if (!showWelcome) return; const t = setTimeout(() => setShowWelcome(false), 5000); return () => clearTimeout(t); }, [showWelcome]);

  const switchConv = (c: typeof CONVERSIONS[0]) => { setActive(c); setInput(EXAMPLES[c.from] ?? ""); setOutput(""); setError(""); };

  // Toggle between the two boxes: flips the conversion direction, and if

  const swapDirection = () => {
    const reversed = CONVERSIONS.find(c => c.from === active.to && c.to === active.from);
    if (!reversed) return;
    const nextInput = output.trim() || input;
    setActive(reversed);
    setInput(nextInput);
    setOutput("");
    setError("");
  };

  const convert = async () => {
    if (!input.trim() || !consume()) return;
    setLoading(true); setError(""); setOutput("");
    const fd = new FormData();
    fd.append("type", "data");
    fd.append("payload", JSON.stringify({ text: input, from: active.from, to: active.to }));
    try {
      const r = await fetch("/api/convert", { method: "POST", body: fd });
      if (!r.ok) { const j = await r.json(); throw new Error(j.error ?? "Failed"); }
      const d = await r.json();
      setOutput(d.result);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Error"); }
    finally { setLoading(false); }
  };

  const download = () => {
    if (!output) return;
    const blob = new Blob([output], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `output.${active.to}`; a.click();
  };

  const copy = () => {
    navigator.clipboard.writeText(output).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  const TA: React.CSSProperties = {
    width: "100%", minHeight: 340, background: "transparent", border: "none", outline: "none",
    resize: "vertical", fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
    fontSize: 12.5, lineHeight: 1.8, color: "var(--text)", padding: 16,
    WebkitTextFillColor: "var(--text)",
  };

  return (
    <main className="ceph-page">
      <Header onLoginClick={() => setLoginOpen(true)} />

      <GuestLimitPopup onLoginClick={() => setLoginOpen(true)} />
      <RateLimitPopup />
      <div className="ceph-orbs" />
      <div className="ceph-content">
        <ToolHero eyebrow="Apple Toolkit / Convertor" title={<>Data Convertor</>} sub="JSON ⇄ YAML ⇄ TOML ⇄ XML ⇄ CSV. Markdown ⇄ HTML. Every conversion works both directions — paste, convert, or swap to flip." accent={ACCENT} />

        <div className="ceph-section-tool">
          <div style={{ maxWidth: 880, margin: "0 auto", padding: "44px 24px 72px" }}>
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>

            <br></br>

            {error && <div style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "13px 16px", marginBottom: 14, fontSize: 13.5, color: "var(--red)", fontFamily: "'Inter',sans-serif" }}>{error}</div>}

            <div style={{ background: "var(--tool-surface)", border: "1px solid var(--tool-border)", borderRadius: 12, padding: "16px 18px", marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .8, marginBottom: 12 }}>Select conversion</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {CONVERSIONS.map(c => (
                  <button key={`${c.from}-${c.to}`} onClick={() => switchConv(c)}
                    style={{ fontFamily: "'Inter',sans-serif", fontSize: 12.5, fontWeight: 600, padding: "7px 8px", borderRadius: 8, cursor: "pointer", border: `1px solid ${active.from === c.from && active.to === c.to ? `${ACCENT}40` : "var(--border-strong)"}`, background: active.from === c.from && active.to === c.to ? `${ACCENT}10` : "var(--surface)", color: active.from === c.from && active.to === c.to ? ACCENT : "var(--text-sub)", transition: "all .18s", display: "flex", alignItems: "center", gap: 6 }}>
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 44px 1fr", gap: 0, alignItems: "stretch", marginBottom: 14 }}>
              <div style={{ background: "var(--tool-surface)", border: "1px solid var(--tool-border)", borderRadius: "12px 0 0 12px", borderRight: "none", overflow: "hidden" }}>
                <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .8 }}>Input — {active.from.toUpperCase()}</span>
                </div>
                <textarea
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder={`Paste ${active.from.toUpperCase()} here…`}
                  spellCheck={false}
                  style={TA}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                <button
                  onClick={swapDirection}
                  title={`Swap to ${active.to.toUpperCase()} → ${active.from.toUpperCase()}`}
                  aria-label="Swap conversion direction"
                  style={{
                    width: 36, height: 36, borderRadius: "50%", border: `1px solid ${ACCENT}55`,
                    background: "var(--modal-bg)", color: ACCENT, fontSize: 16, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    boxShadow: "var(--shadow-sm)", transition: "transform .2s, background .2s",
                    zIndex: 2, flexShrink: 0,
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "rotate(180deg) scale(1.08)"; (e.currentTarget as HTMLElement).style.background = `${ACCENT}12`; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "none"; (e.currentTarget as HTMLElement).style.background = "var(--modal-bg)"; }}
                >⇄</button>
              </div>

              <div style={{ background: "var(--tool-surface)", border: "1px solid var(--tool-border)", borderRadius: "0 12px 12px 0", borderLeft: "none", overflow: "hidden" }}>
                <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .8 }}>Output — {active.to.toUpperCase()}</span>
                  {output && <span style={{ fontSize: 11, color: "#22c55e", fontWeight: 600 }}>✓ Ready</span>}
                </div>
                <textarea
                  value={output}
                  readOnly
                  placeholder={`${active.to.toUpperCase()} output will appear here…`}
                  spellCheck={false}
                  style={TA}
                />
              </div>
            </div>

            <button disabled={!input.trim() || loading} onClick={convert}
              style={{ width: "100%", padding: "14px", borderRadius: 10, border: "none", background: `linear-gradient(135deg,${ACCENT},${A2})`, color: "#fff", fontSize: 14.5, fontWeight: 700, cursor: !input.trim() || loading ? "not-allowed" : "pointer", fontFamily: "'Inter',sans-serif", opacity: !input.trim() || loading ? 0.35 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 14, transition: "opacity .2s" }}>
              {loading ? <><Icon name="loader" size={16} spin /> Converting…</> : <>{"{ }"} {active.label}</>}
            </button>

            {output && (
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                <button onClick={copy}
                  style={{ flex: 1, padding: "11px", borderRadius: 9, border: `1px solid ${copied ? "rgba(34,197,94,.3)" : "var(--border-strong)"}`, background: copied ? "rgba(34,197,94,.1)" : "var(--tool-surface)", color: copied ? "var(--green)" : "var(--text-sub)", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", transition: "all .18s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  {copied ? "Copied!" : "Copy output"}
                </button>
                <button onClick={download}
                  style={{ flex: 1, padding: "11px", borderRadius: 9, border: "1px solid var(--border-strong)", background: "var(--tool-surface)", color: "var(--text-sub)", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <Icon name="download" size={16} /> Download .{active.to}
                </button>
                <button onClick={() => setOutput("")}
                  style={{ padding: "11px 14px", borderRadius: 9, border: "1px solid var(--border-strong)", background: "var(--tool-surface)", color: "var(--text-sub)", fontSize: 14, cursor: "pointer", fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center" }} aria-label="Clear output" title="Clear output"><Icon name="trash" size={16} /></button>
              </div>
            )}
          </div>
        </div>

        <HowTo accent={ACCENT} title="How to use the Data Convertor" steps={[
          { t: "Pick a conversion", d: "JSON, YAML, TOML, XML, CSV, or Markdown ⇄ HTML — every pair works both ways." },
          { t: "Paste or edit your input", d: "Use the built-in example or paste your own data." },
          { t: "Convert", d: "Runs entirely in this request — nothing is stored." },
          { t: "Swap to flip direction", d: "Hit the ⇄ button to reverse the conversion, using your output as the new input." },
        ]} />

        <FaqSection />
        <Footer />
      </div>
      <LoginPopup open={loginOpen} onClose={() => setLoginOpen(false)} />
      {showWelcome && user && (
        <div className="cx-toast" style={{ borderColor: `${ACCENT}55` }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: `linear-gradient(135deg,#22c55e,#16a34a)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{user.avatar}</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", letterSpacing: -.2 }}>Welcome back, {user.name.split(" ")[0]}!</div>
            <div style={{ fontSize: 12.5, color: "var(--text-sub)", marginTop: 1 }}>Signed in — 3 more operations unlocked.</div>
          </div>
          <button onClick={() => setShowWelcome(false)} style={{ marginLeft: 8, width: 28, height: 28, borderRadius: "50%", border: "1px solid var(--border)", background: "var(--surface)", cursor: "pointer", fontSize: 14, color: "var(--text-muted)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }} aria-label="Dismiss"><Icon name="close" size={14} /></button>
        </div>
      )}
    </main>
  );
}

export default function DataPage() {
  return <AuthProvider><ThemeProvider><RateLimitProvider><Inner /></RateLimitProvider></ThemeProvider></AuthProvider>;
}
