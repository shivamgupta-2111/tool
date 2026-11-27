"use client";

import { useRef, useState, useEffect } from "react";
import { ThemeProvider } from "./components/theme";
import { Icon, type IconName } from "./components/icons";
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

// ── Types ─────────────────────────────────────────────────────────────────────
type Kind = "image" | "video" | "audio" | "font";
type Preset = "balanced" | "max" | "whatsapp" | "email";
type Stage = "idle" | "compressing" | "done";

interface Result {
  url: string;
  name: string;
  before: number;
  after: number;
  mock: boolean;
}

const ACCEPT = "image/*,video/*,audio/*,.ttf,.otf,.woff,.woff2";

const PRESETS: { id: Preset; label: string; hint: string; quality: number }[] = [
  { id: "balanced", label: "Balanced", hint: "Smaller file, no visible quality loss", quality: 78 },
  { id: "max", label: "Maximum", hint: "Smallest possible size", quality: 45 },
  { id: "whatsapp", label: "WhatsApp", hint: "Fits WhatsApp's photo & video limits", quality: 70 },
  { id: "email", label: "Email", hint: "Keeps attachments under 20 MB", quality: 72 },
];

const KIND_ICON: Record<Kind, IconName> = { image: "image", video: "video", audio: "wave", font: "doc" };
const KIND_LABEL: Record<Kind, string> = { image: "Image", video: "Video", audio: "Audio", font: "Font" };

function kindOf(f: File): Kind | null {
  const t = f.type;
  const n = f.name.toLowerCase();
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("video/")) return "video";
  if (t.startsWith("audio/")) return "audio";
  if (/\.(ttf|otf|woff2?)$/.test(n) || t.startsWith("font/")) return "font";
  return null;
}

function fmtSize(b: number) { if (b < 1024) return `${b} B`; if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`; return `${(b / 1048576).toFixed(2)} MB`; }

// ── Small building blocks ─────────────────────────────────────────────────────
function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8 }}>{children}</div>;
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      style={{
        fontFamily: "'Inter',sans-serif", fontSize: 12.5, fontWeight: 600,
        padding: "7px 14px", borderRadius: 8, cursor: "pointer", transition: "all .18s",
        border: on ? `1px solid ${ACCENT}50` : "1px solid var(--filter-border)",
        background: on ? `${ACCENT}10` : "var(--filter-bg)",
        color: on ? ACCENT : "var(--filter-color)",
      }}
    >
      {children}
    </button>
  );
}

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "10px 0", background: "none", border: "none", cursor: "pointer", textAlign: "left", fontFamily: "'Inter',sans-serif" }}
    >
      <span style={{ width: 36, height: 20, borderRadius: 20, flexShrink: 0, position: "relative", transition: "background .18s", background: on ? ACCENT : "var(--chk-off)" }}>
        <span style={{ position: "absolute", top: 2, left: on ? 18 : 2, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left .18s", boxShadow: "0 1px 3px rgba(0,0,0,.25)" }} />
      </span>
      <span>
        <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: "var(--text)" }}>{label}</span>
        {sub && <span style={{ display: "block", fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{sub}</span>}
      </span>
    </button>
  );
}

function MockWarn({ children }: { children: React.ReactNode }) {
  return <div style={{ background: "rgba(234,179,8,.07)", border: "1px solid rgba(234,179,8,.2)", borderRadius: 10, padding: "11px 14px", marginBottom: 16, fontSize: 12.5, color: "var(--yellow)", display: "flex", gap: 8, alignItems: "flex-start", fontFamily: "'Inter',sans-serif", lineHeight: 1.55 }}><Icon name="alert" size={15} /><span><b>Demo mode</b> - {children}</span></div>;
}

// ── FAQ ───────────────────────────────────────────────────────────────────────
function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} />;
}

// ── Inner (needs all contexts) ────────────────────────────────────────────────
function Inner() {
  const { user } = useAuth();
  const { consume, setAuthed } = useRateLimit();

  const [loginOpen, setLoginOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [prevUser, setPrevUser] = useState<typeof user>(null);

  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Options
  const [preset, setPreset] = useState<Preset>("balanced");
  const [quality, setQuality] = useState(78);
  const [grayscale, setGrayscale] = useState(false);
  const [maxWidth, setMaxWidth] = useState(0);
  const [format, setFormat] = useState<"keep" | "jpg" | "webp">("keep");
  const [resolution, setResolution] = useState<0 | 1080 | 720 | 480>(0);
  const [removeAudio, setRemoveAudio] = useState(false);
  const [bitrate, setBitrate] = useState(128);
  const [mono, setMono] = useState(false);
  const [subset, setSubset] = useState(false);

  const kind = file ? kindOf(file) : null;

  // Sync auth state → rate limiter
  useEffect(() => { setAuthed(!!user); }, [user]);

  // Welcome banner on login
  useEffect(() => {
    if (user && !prevUser) setShowWelcome(true);
    setPrevUser(user);
  }, [user]);
  useEffect(() => {
    if (!showWelcome) return;
    const t = setTimeout(() => setShowWelcome(false), 5000);
    return () => clearTimeout(t);
  }, [showWelcome]);

  // Free the download link when it is replaced or the page closes
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  const reset = () => { setFile(null); setStage("idle"); setResult(null); setError(""); };

  const pick = (f: File) => {
    if (!kindOf(f)) { setError("Reducy works with images, video, audio and font files (TTF, OTF, WOFF)."); return; }
    setFile(f); setStage("idle"); setResult(null); setError("");
  };

  const choosePreset = (p: Preset) => {
    setPreset(p);
    setQuality(PRESETS.find(x => x.id === p)!.quality);
    if (p === "whatsapp") { setMaxWidth(1600); setResolution(720); setBitrate(96); }
    if (p === "email") { setMaxWidth(1920); setResolution(1080); setBitrate(128); }
    if (p === "max") { setMaxWidth(1280); setResolution(480); setBitrate(64); }
    if (p === "balanced") { setMaxWidth(0); setResolution(0); setBitrate(128); }
  };

  const compress = async () => {
    if (!file || !kind) return;
    if (!consume()) return;
    setStage("compressing"); setError("");
    const options = { preset, quality, grayscale, maxWidth, format, resolution, removeAudio, bitrate, mono, subset };
    const fd = new FormData(); fd.append("file", file); fd.append("options", JSON.stringify(options));
    try {
      const r = await fetch("/api/compress", { method: "POST", body: fd });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error ?? "Compression failed."); }
      const blob = await r.blob();
      const cd = r.headers.get("content-disposition") ?? "";
      const name = decodeURIComponent(cd.match(/filename\*=UTF-8''([^;]+)/)?.[1] ?? "") || cd.match(/filename="?([^"]+)"?/)?.[1] || `reducy_${file.name}`;
      const mock = r.headers.get("X-Mock-Mode") === "true";
      const after = mock ? Number(r.headers.get("X-Compressed-Size") ?? blob.size) : blob.size;
      setResult({ url: URL.createObjectURL(blob), name, before: file.size, after, mock });
      setStage("done");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error"); setStage("idle");
    }
  };

  const download = () => { if (!result) return; const a = document.createElement("a"); a.href = result.url; a.download = result.name; a.click(); };

  const saved = result ? Math.max(0, Math.round((1 - result.after / result.before) * 100)) : 0;
  const busy = stage === "compressing";

  const SELECT: React.CSSProperties = { width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid var(--input-border)", background: "var(--input-bg)", color: "var(--text)", fontSize: 13.5, fontFamily: "'Inter',sans-serif" };

  return (
    <main className="ceph-page">

      <Header onLoginClick={() => setLoginOpen(true)} />

      {/* Rate limit popups */}
      <GuestLimitPopup onLoginClick={() => setLoginOpen(true)} />
      <RateLimitPopup />

      <div className="ceph-orbs" />

      <div className="ceph-content">

        {/* ── HERO ── */}
        <ToolHero eyebrow="Reducy" accent={ACCENT}
          title={<>Smaller files.<br /> <span style={{ color: "var(--accent)" }}>Same quality.</span></>}
          sub="Compress images, video, audio and fonts in one place - with ready-made presets for WhatsApp and email, plus grayscale and resize options." />

        {/* ── TOOL ── */}
        <div className="ceph-section ceph-section-tool">
          <div style={{ maxWidth: 840, margin: "0 auto", padding: "0 24px 80px" }}>

            <br></br><br></br>

            {/* Rate limit dots */}
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>

            {/* Error */}
            {error && (
              <div style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "13px 16px", marginBottom: 14, fontSize: 13.5, color: "var(--red)", lineHeight: 1.5, fontFamily: "'Inter',sans-serif", display: "flex", gap: 8, alignItems: "flex-start" }}>
                <Icon name="alert" size={15} /><span>{error}</span>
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
                onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); }}
                onClick={() => inputRef.current?.click()}
              >
                <input ref={inputRef} type="file" accept={ACCEPT} style={{ display: "none" }} onChange={e => { if (e.target.files?.[0]) pick(e.target.files[0]); e.target.value = ""; }} />
                <div style={{ marginBottom: 14, display: "flex", justifyContent: "center", color: ACCENT }}><Icon name="compress" size={40} stroke={1.5} /></div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Drop a file to compress</div>
                <div style={{ fontSize: 13, color: "var(--text-sub)", marginBottom: 20, lineHeight: 1.65 }}>
                  Images, video, audio and fonts - up to 200 MB<br />
                  <span style={{ color: "var(--text-muted)" }}>JPG, PNG, WEBP, HEIC · MP4, MOV, WEBM · MP3, WAV, AAC · TTF, OTF, WOFF</span>
                </div>
                <button style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5, fontWeight: 700, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}30`, padding: "9px 22px", borderRadius: 8, cursor: "pointer" }}>
                  Browse file
                </button>
                <PasteHint />
              </div>
            ) : (
              <div style={{ border: "1px solid var(--border-strong)", borderRadius: 16, padding: "22px 24px", marginBottom: 14, background: "var(--tool-surface)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 50, height: 50, borderRadius: 11, background: "var(--surface)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: ACCENT }}><Icon name={kind ? KIND_ICON[kind] : "file"} size={22} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{fmtSize(file.size)} · {kind ? KIND_LABEL[kind] : "Unknown"}</div>
                  </div>
                  <button
                    onClick={reset}
                    style={{ fontSize: 12, fontWeight: 600, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}28`, borderRadius: 6, padding: "5px 12px", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0, fontFamily: "'Inter',sans-serif" }}
                  >
                    Change file
                  </button>
                </div>
              </div>
            )}

            {/* ── OPTIONS ── */}
            {file && kind && stage !== "done" && (
              <div style={{ background: "var(--tool-surface)", border: "1px solid var(--tool-border)", borderRadius: 16, padding: "22px 24px", marginBottom: 14 }}>
                {kind !== "font" ? (
                  <>
                    <Label>Preset</Label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                      {PRESETS.map(p => <Chip key={p.id} on={preset === p.id} onClick={() => choosePreset(p.id)}>{p.label}</Chip>)}
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 20 }}>{PRESETS.find(p => p.id === preset)?.hint}</div>

                    {kind !== "audio" && (
                      <div style={{ marginBottom: 18 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                          <Label>Quality</Label>
                          <span style={{ fontSize: 13, fontWeight: 700, color: ACCENT, fontVariantNumeric: "tabular-nums" }}>{quality}%</span>
                        </div>
                        <input type="range" min={10} max={100} step={1} value={quality} onChange={e => setQuality(Number(e.target.value))} aria-label="Quality" style={{ width: "100%", accentColor: ACCENT }} />
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "var(--text-muted)", marginTop: 2 }}>
                          <span>Smaller file</span><span>Better quality</span>
                        </div>
                      </div>
                    )}

                    {kind === "image" && (
                      <>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14, marginBottom: 8 }}>
                          <div>
                            <Label>Max width</Label>
                            <select value={maxWidth} onChange={e => setMaxWidth(Number(e.target.value))} style={SELECT} aria-label="Max width">
                              <option value={0}>Keep original</option>
                              <option value={2560}>2560 px</option>
                              <option value={1920}>1920 px</option>
                              <option value={1600}>1600 px</option>
                              <option value={1280}>1280 px</option>
                              <option value={800}>800 px</option>
                            </select>
                          </div>
                          <div>
                            <Label>Output format</Label>
                            <select value={format} onChange={e => setFormat(e.target.value as "keep" | "jpg" | "webp")} style={SELECT} aria-label="Output format">
                              <option value="keep">Same as original</option>
                              <option value="jpg">JPG</option>
                              <option value="webp">WEBP (smallest)</option>
                            </select>
                          </div>
                        </div>
                        <Toggle on={grayscale} onChange={setGrayscale} label="Grayscale" sub="Convert to black & white - often much smaller" />
                      </>
                    )}

                    {kind === "video" && (
                      <>
                        <div style={{ marginBottom: 8 }}>
                          <Label>Resolution</Label>
                          <select value={resolution} onChange={e => setResolution(Number(e.target.value) as 0 | 1080 | 720 | 480)} style={SELECT} aria-label="Resolution">
                            <option value={0}>Keep original</option>
                            <option value={1080}>1080p (Full HD)</option>
                            <option value={720}>720p (HD)</option>
                            <option value={480}>480p (SD)</option>
                          </select>
                        </div>
                        <Toggle on={removeAudio} onChange={setRemoveAudio} label="Remove audio" sub="Silent video - saves a little more space" />
                        <Toggle on={grayscale} onChange={setGrayscale} label="Grayscale" sub="Convert the video to black & white" />
                      </>
                    )}

                    {kind === "audio" && (
                      <>
                        <div style={{ marginBottom: 8 }}>
                          <Label>Bitrate</Label>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            {[320, 192, 128, 96, 64].map(b => <Chip key={b} on={bitrate === b} onClick={() => setBitrate(b)}>{b} kbps</Chip>)}
                          </div>
                        </div>
                        <Toggle on={mono} onChange={setMono} label="Mono" sub="One channel - ideal for voice notes and podcasts" />
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <Label>Font compression</Label>
                    <div style={{ fontSize: 13.5, color: "var(--text-sub)", lineHeight: 1.65, marginBottom: 8 }}>
                      Converts your font to <b style={{ color: "var(--text)" }}>WOFF2</b>, the smallest web font format - supported by every modern browser.
                    </div>
                    <Toggle on={subset} onChange={setSubset} label="Latin characters only" sub="Drops other alphabets for an even smaller file" />
                  </>
                )}
              </div>
            )}

            {/* ── COMPRESS BUTTON ── */}
            {file && kind && stage !== "done" && (
              <button
                disabled={busy}
                onClick={compress}
                style={{
                  width: "100%", padding: "15px", borderRadius: 10, border: "none",
                  background: `linear-gradient(135deg, ${ACCENT}, ${A2})`,
                  color: "#fff", fontSize: 15, fontWeight: 700, cursor: busy ? "not-allowed" : "pointer",
                  fontFamily: "'Inter',sans-serif", transition: "opacity .2s, transform .2s",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 18,
                  opacity: busy ? 0.6 : 1,
                }}
              >
                {busy
                  ? <><Icon name="loader" size={16} spin /> Compressing…</>
                  : <><Icon name="compress" size={17} /> Compress {kind === "font" ? "font" : kind}</>
                }
              </button>
            )}

            {/* ── DONE ── */}
            {stage === "done" && result && (
              <div style={{ background: "var(--done-bg)", border: "1px solid var(--done-border)", borderRadius: 14, padding: "24px 20px" }}>
                {result.mock && (
                  <MockWarn>no compression server is connected yet, so the new size below is an estimate and the download is your original file.</MockWarn>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
                  <span style={{ width: 30, height: 30, borderRadius: 8, background: "#22c55e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name="check" size={18} stroke={2.6} /></span>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", marginBottom: 3 }}>{saved}% smaller{result.mock ? " (estimated)" : ""}</div>
                    <div style={{ fontSize: 13, color: "var(--text-sub)" }}>{result.name}</div>
                  </div>
                </div>

                {/* Before / after */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
                  {[
                    { l: "Before", v: fmtSize(result.before), c: "var(--text)" },
                    { l: result.mock ? "After (estimate)" : "After", v: fmtSize(result.after), c: "#22c55e" },
                  ].map(s => (
                    <div key={s.l} style={{ background: "var(--stat-bg)", border: "1px solid var(--stat-border)", borderRadius: 12, padding: "14px 16px", textAlign: "center" }}>
                      <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1, marginBottom: 6, color: s.c, fontVariantNumeric: "tabular-nums" }}>{s.v}</div>
                      <div style={{ fontSize: 10.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.8 }}>{s.l}</div>
                    </div>
                  ))}
                </div>
                <div style={{ height: 8, borderRadius: 8, background: "var(--border)", overflow: "hidden", marginBottom: 20 }} aria-hidden="true">
                  <div style={{ height: "100%", width: `${Math.max(4, 100 - saved)}%`, borderRadius: 8, background: "linear-gradient(135deg, #22c55e, #16a34a)", transition: "width .6s ease" }} />
                </div>

                <button
                  onClick={download}
                  style={{ width: "100%", padding: "13px 20px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #22c55e, #16a34a)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "'Inter',sans-serif", marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "opacity .18s" }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = ".86"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
                >
                  <Icon name="download" size={16} /> Download - {result.name}
                </button>
                <button
                  onClick={reset}
                  style={{ width: "100%", padding: "11px 20px", borderRadius: 10, border: "1px solid var(--border-strong)", background: "var(--surface)", color: "var(--text-sub)", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", transition: "all .18s" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-accent)"; (e.currentTarget as HTMLElement).style.color = "var(--text)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-sub)"; }}
                >
                  Compress another file
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── HOW TO + FAQ ── */}
        <HowTo accent={ACCENT} title="How to use Reducy" steps={[
          { t: "Add your file", d: "Drop, browse or paste an image, video, audio clip or font file." },
          { t: "Pick a preset", d: "Balanced, Maximum, WhatsApp or Email - or fine-tune quality, size and grayscale yourself." },
          { t: "Download", d: "See how much smaller it got, then download the compressed copy. Your original stays untouched." },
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
export default function ReducyPage() {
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
