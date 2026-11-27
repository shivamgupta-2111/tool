"use client";

import { useRef, useState, useEffect } from "react";
import { ThemeProvider, useTheme } from "./components/theme";
import { Icon } from "./components/icons";
import { AuthProvider, useAuth } from "./components/auth";
import { RateLimitProvider, RateLimitPopup, GuestLimitPopup, RateLimitDots, useRateLimit } from "./components/RateLimit";
import LoginPopup from "./components/login";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { ToolHero, FaqBlock, HowTo } from "./components/shell";
import FAQS from "./data/faqs.json";
import { PasteHint } from "./components/FileDropAssist";

const ACCENT = "#E8631A";
const A2 = "#ff7a2e";

type Stage = "idle" | "extracting" | "done" | "error";
type ExportType = "txt" | "docx";
interface OCRResult { mock: boolean; text: string; wordCount: number; charCount: number; fileName: string; }

const ACCEPT = "image/*";

// Allowed MIME types - images only (all common + GIF + WEBP + TIFF + BMP + SVG + HEIC)
const ALLOWED_MIME_PREFIXES = ["image/"];
// Extra safety: block known dangerous/useless extensions regardless of MIME
const BLOCKED_EXTENSIONS = [
  ".bat", ".cmd", ".exe", ".sh", ".bash", ".zsh", ".ps1", ".vbs", ".js", ".ts",
  ".mjs", ".cjs", ".py", ".rb", ".php", ".pl", ".jar", ".class", ".com", ".scr",
  ".pif", ".hta", ".wsf", ".wsh", ".reg", ".dll", ".so", ".dylib", ".apk", ".ipa",
  ".msi", ".deb", ".rpm", ".dmg", ".iso", ".img", ".bin", ".run", ".appimage",
  ".zip", ".rar", ".7z", ".tar", ".gz", ".bz2", ".xz", ".cab", ".lzma",
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".odt", ".ods", ".odp",
  ".txt", ".rtf", ".csv", ".json", ".xml", ".yaml", ".yml", ".html", ".htm",
  ".css", ".sql", ".db", ".sqlite", ".mp3", ".mp4", ".wav", ".avi", ".mov", ".mkv",
  ".flac", ".ogg", ".aac", ".wma", ".wmv", ".m4v", ".m4a", ".flv", ".webm",
];

function isFileAllowed(file: File): boolean {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  const ext = "." + name.split(".").pop();
  if (BLOCKED_EXTENSIONS.includes(ext)) return false;
  if (!ALLOWED_MIME_PREFIXES.some(p => mime.startsWith(p))) return false;
  // Double-check: must actually be image/* MIME
  if (!mime.startsWith("image/")) return false;
  return true;
}
const SUPPORTED = [
  { icon: "🖼️", label: "JPG / JPEG", desc: "Most common format" },
  { icon: "🖼️", label: "PNG", desc: "Lossless with transparency" },
  { icon: "🌐", label: "WEBP", desc: "Modern web format" },
  { icon: "🎞️", label: "GIF", desc: "Animated or static" },
  { icon: "🖼️", label: "TIFF / TIF", desc: "High-resolution scans" },
  { icon: "🖼️", label: "BMP", desc: "Windows bitmap" },
  { icon: "🖼️", label: "HEIC / HEIF", desc: "iPhone photos" },
  { icon: "🖼️", label: "SVG", desc: "Vector graphics" },
];

function fmtSize(b: number) { if (b < 1024) return `${b} B`; if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`; return `${(b / 1048576).toFixed(2)} MB`; }
function fileEmoji(t: string) { if (t === "image/gif") return "🎞️"; if (t === "image/svg+xml") return "🌐"; if (t.startsWith("image/")) return "🖼️"; return "📁"; }

// ── FAQ - home-tool style ─────────────────────────────────────────────────────
function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} />;
}

// ── Inner ─────────────────────────────────────────────────────────────────────
function Inner() {
  const { user } = useAuth();
  const { state, consume, setAuthed } = useRateLimit();

  const [loginOpen, setLoginOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [prevUser, setPrevUser] = useState<typeof user>(null);

  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [result, setResult] = useState<OCRResult | null>(null);
  const [isMock, setIsMock] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const blobRef = useRef<string[]>([]);

  // Sync auth → rate limiter
  useEffect(() => { setAuthed(!!user); }, [user]);

  // Welcome banner on login
  useEffect(() => { if (user && !prevUser) setShowWelcome(true); setPrevUser(user); }, [user]);
  useEffect(() => { if (!showWelcome) return; const t = setTimeout(() => setShowWelcome(false), 5000); return () => clearTimeout(t); }, [showWelcome]);

  const pick = (f: File) => {
    if (!isFileAllowed(f)) {
      setFile(null);
      setStage("idle");
      setResult(null);
      setIsMock(false);
      const ext = f.name.includes(".") ? "." + f.name.split(".").pop()!.toLowerCase() : "(no extension)";
      setError(`File type not supported: ${f.name} (${ext}). Only image files are accepted - JPG, PNG, WEBP, GIF, TIFF, BMP, HEIC, SVG.`);
      return;
    }
    setFile(f); setStage("idle"); setResult(null); setError(""); setIsMock(false);
  };

  // ── Extract: consume op here only ────────────────────────────────────────
  const extract = async () => {
    if (!file) return;
    if (!consume()) return;
    setStage("extracting"); setError("");
    const fd = new FormData(); fd.append("file", file); fd.append("exportType", "json");
    try {
      const r = await fetch("/api/ocr", { method: "POST", body: fd });
      if (!r.ok) { const j = await r.json(); throw new Error(j.error ?? "Extraction failed."); }
      const d: OCRResult = await r.json();
      setResult(d); setIsMock(d.mock ?? false); setStage("done");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Unknown error"); setStage("error"); }
  };

  // Export does NOT consume - same op as extract
  const exportFile = async (type: ExportType) => {
    if (!file || !result) return;
    const fd = new FormData(); fd.append("file", file); fd.append("exportType", type);
    try {
      const r = await fetch("/api/ocr", { method: "POST", body: fd });
      if (!r.ok) { const j = await r.json(); throw new Error(j.error ?? "Export failed."); }
      const blob = await r.blob();
      const cd = r.headers.get("content-disposition") ?? "";
      const nm = cd.match(/filename="?([^"]+)"?/)?.[1] ?? `ocr_output.${type}`;
      const url = URL.createObjectURL(blob);
      blobRef.current.push(url);
      const a = document.createElement("a"); a.href = url; a.download = nm; a.click();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Export failed."); }
  };

  const copy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  return (
    <main className="ceph-page">

      <Header onLoginClick={() => setLoginOpen(true)} />

      {/* Rate limit popups */}
      <GuestLimitPopup onLoginClick={() => setLoginOpen(true)} />
      <RateLimitPopup />

      <div className="ceph-orbs" />

      <div className="ceph-content">

        {/* ── HERO ── */}
        <ToolHero eyebrow="OCR" accent={ACCENT}
          title={<>Extract text.<br /><span style={{ color: "var(--red)" }}>Instantly.</span></>}
          sub="Upload any image - JPG, PNG, WEBP, TIFF, HEIC and more. Get clean, editable text in seconds. Nothing stored, nothing sent." />

        {/* ── TOOL ── */}
        <div className="ceph-section ceph-section-tool">
          <div style={{ maxWidth: file ? 1040 : 840, margin: "0 auto", padding: "0 24px 80px", transition: "max-width .25s" }}>
            <br></br>
            <br></br>
            {/* Rate limit dots */}
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>
            {/* Error */}
            {error && (
              <div style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "13px 16px", marginBottom: 14, fontSize: 13.5, color: "var(--red)", lineHeight: 1.5, fontFamily: "'Inter',sans-serif" }}>
                {error}
              </div>
            )}

            {/* ── DROP ZONE ── */}
            {!file ? (
              <div
                style={{
                  border: `1.5px dashed ${drag ? ACCENT : "var(--border-strong)"}`,
                  borderRadius: 16, padding: "52px 24px", textAlign: "center", cursor: "pointer",
                  transition: "all .22s",
                  background: drag ? `${ACCENT}08` : "var(--tool-surface)",
                  marginBottom: 14,
                }}
                onDragOver={e => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={e => {
                  e.preventDefault(); setDrag(false);
                  const f = e.dataTransfer.files[0];
                  if (f) pick(f);
                }}
                onClick={() => inputRef.current?.click()}
              >
                <input ref={inputRef} type="file" accept={ACCEPT} style={{ display: "none" }} onChange={e => { if (e.target.files?.[0]) pick(e.target.files[0]); }} />
                <div style={{ marginBottom: 14, display: "flex", justifyContent: "center", color: ACCENT }}><Icon name="upload" size={40} stroke={1.5} /></div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Drop your file here</div>
                <div style={{ fontSize: 13, color: "var(--text-sub)", marginBottom: 20, lineHeight: 1.65 }}>
                  JPG, PNG, WEBP, GIF, TIFF, BMP, HEIC, SVG<br />
                  <span style={{ color: "var(--text-muted)" }}>Images only - all other file types are rejected</span>
                </div>
                <button style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5, fontWeight: 700, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}30`, padding: "9px 22px", borderRadius: 8, cursor: "pointer" }}>
                  Browse file
                </button>
                <PasteHint />
              </div>
            ) : (
              <div className="cx-splitpane">
                <div className="cx-split-img">
                  {file.type.startsWith("image/") ? (
                    <img src={URL.createObjectURL(file)} alt={file.name} />
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 220 }}><Icon name="image" size={44} stroke={1.4} /></div>
                  )}
                </div>
                <div className="cx-split-main">
                  <div style={{ border: "1px solid var(--border-strong)", borderRadius: 16, padding: "22px 24px", marginBottom: 14, background: "var(--tool-surface)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <div style={{ width: 50, height: 50, borderRadius: 11, background: "var(--surface)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name="image" size={22} /></div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</div>
                        <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{fmtSize(file.size)} · {file.type || "unknown"}</div>
                      </div>
                      <button
                        onClick={() => { setFile(null); setStage("idle"); setResult(null); setError(""); }}
                        style={{ fontSize: 12, fontWeight: 600, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}28`, borderRadius: 6, padding: "5px 12px", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0, fontFamily: "'Inter',sans-serif" }}
                      >
                        Change file
                      </button>
                    </div>
                  </div>

                  {/* ── EXTRACT BUTTON ── */}
                  {file && stage !== "done" && (
                    <button
                      disabled={!file || stage === "extracting"}
                      onClick={extract}
                      style={{
                        width: "100%", padding: "15px", borderRadius: 10, border: "none",
                        background: `linear-gradient(135deg, ${ACCENT}, ${A2})`,
                        color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer",
                        fontFamily: "'Inter',sans-serif", transition: "opacity .2s, transform .2s",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 18,
                        opacity: (!file || stage === "extracting") ? 0.35 : 1,
                      }}
                    >
                      {stage === "extracting"
                        ? <><Icon name="loader" size={16} spin /> Extracting text…</>
                        : <>Extract text</>
                      }
                    </button>
                  )}

                  {/* ── RESULT ── */}
                  {result && stage === "done" && (
                    <>
                      {/* Stats */}
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 14 }}>
                        {[
                          { v: result.wordCount.toLocaleString(), l: "Words" },
                          { v: result.charCount.toLocaleString(), l: "Characters" },
                          { v: result.text.split("\n").filter(l => l.trim()).length, l: "Lines" },
                        ].map(s => (
                          <div key={s.l} style={{ background: "var(--stat-bg)", border: "1px solid var(--stat-border)", borderRadius: 12, padding: "14px 16px", textAlign: "center" }}>
                            <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1, marginBottom: 4, color: ACCENT }}>{s.v}</div>
                            <div style={{ fontSize: 10.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.8 }}>{s.l}</div>
                          </div>
                        ))}
                      </div>

                      {/* Text panel */}
                      <div style={{ background: "var(--tool-surface)", border: "1px solid var(--tool-border)", borderRadius: 16, overflow: "hidden", marginBottom: 14 }}>
                        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>Extracted Text - {result.fileName}</span>
                          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Editable below</span>
                        </div>
                        <textarea
                          value={result.text}
                          onChange={e => setResult(r => r ? { ...r, text: e.target.value, wordCount: e.target.value.split(/\s+/).filter(Boolean).length, charCount: e.target.value.length } : r)}
                          spellCheck={false}
                          style={{
                            width: "100%", minHeight: 320, maxHeight: 520,
                            background: "transparent", border: "none", outline: "none",
                            resize: "vertical",
                            fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
                            fontSize: 13, lineHeight: 1.8, color: "var(--text)",
                            padding: "18px 20px", overflow: "auto",
                          }}
                        />
                      </div>

                      {/* Export actions */}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 18 }}>
                        <button
                          onClick={() => exportFile("txt")}
                          style={{ padding: "11px 14px", borderRadius: 9, border: "none", background: `linear-gradient(135deg, ${ACCENT}, ${A2})`, color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, transition: "opacity .18s" }}
                          onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = ".86"}
                          onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
                        >
                          Export .txt
                        </button>
                        <button
                          onClick={() => exportFile("docx")}
                          style={{ padding: "11px 14px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#2563eb,#3b82f6)", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, transition: "opacity .18s" }}
                          onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = ".86"}
                          onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
                        >
                          Export .docx
                        </button>
                        <button
                          onClick={copy}
                          style={{ padding: "11px 14px", borderRadius: 9, border: `1px solid ${copied ? "rgba(34,197,94,.3)" : "var(--border-strong)"}`, background: copied ? "rgba(34,197,94,.1)" : "var(--tool-surface)", color: copied ? "var(--green)" : "var(--text-sub)", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, transition: "all .18s" }}
                        >
                          {copied ? "Copied!" : "Copy text"}
                        </button>
                      </div>



                      {/* Extract another */}
                      <button
                        onClick={() => { setFile(null); setStage("idle"); setResult(null); setIsMock(false); setError(""); }}
                        style={{ width: "100%", padding: "11px 20px", borderRadius: 10, border: "1px solid var(--border-strong)", background: "var(--surface)", color: "var(--text-sub)", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", transition: "all .18s" }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-accent)"; (e.currentTarget as HTMLElement).style.color = "var(--text)"; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-sub)"; }}
                      >
                        Extract another file
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── FAQ ── */}
        <HowTo accent={ACCENT} title="How to use OCR" steps={[
          { t: "Upload an image", d: "Drop a JPG, PNG, WEBP, TIFF or HEIC - a photo of a page, a screenshot, a scanned receipt." },
          { t: "Extract the text", d: "Click Extract and the recogniser converts everything readable into clean, editable text." },
          { t: "Copy or download", d: "Copy the text straight to your clipboard or download it as a file." },
        ]} />
        <FaqSection />

        <Footer />
      </div>

      {/* Login popup */}
      <LoginPopup open={loginOpen} onClose={() => setLoginOpen(false)} />

      {/* Welcome toast */}
      {showWelcome && user && (
        <div className="cx-toast" style={{ borderColor: `${ACCENT}55` }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: `linear-gradient(135deg, ${ACCENT}, ${A2})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{user.avatar}</div>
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

// ── Root ──────────────────────────────────────────────────────────────────────
export default function OCRPage() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <RateLimitProvider>
          <Inner />
        </RateLimitProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
