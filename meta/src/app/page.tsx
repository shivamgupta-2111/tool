"use client";

import { useRef, useState, useEffect } from "react";
import { ThemeProvider, useTheme } from "./components/theme";
import { Icon } from "./components/icons";
import { AuthProvider, useAuth } from "./components/auth";
import { RateLimitProvider, RateLimitPopup, GuestLimitPopup, RateLimitDots, useRateLimit } from "./components/RateLimit";
import LoginPopup from "./components/login";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { ToolHero, FaqBlock, HowTo, Tip } from "./components/shell";
import FAQS from "./data/faqs.json";
import { PasteHint } from "./components/FileDropAssist";

const ACCENT = "#E8631A";
const A2 = "#ff7a2e";

// ── Types ─────────────────────────────────────────────────────────────────────
interface MetaField { value: string; dangerous: boolean; strippable: boolean; category: string; }
interface Analysis { mock: boolean; fileName: string; fileType: string; fileSize: number; fields: Record<string, MetaField>; dangerCount: number; strippableCount: number; totalCount: number; }
type Stage = "idle" | "analyzing" | "analyzed" | "stripping" | "done";
type Filter = "all" | "dangerous" | "safe";

const CAT_ORDER = ["Location", "Timestamp", "Document", "Software", "Camera", "Tags", "Image", "Audio", "Video", "File", "Other"];
const CAT_STYLE: Record<string, { bg: string; color: string }> = {
  Location: { bg: "rgba(239,68,68,0.12)", color: "#E87722" },
  Timestamp: { bg: "rgba(249,115,22,0.12)", color: "#f97316" },
  Document: { bg: "rgba(234,179,8,0.12)", color: "#eab308" },
  Software: { bg: "rgba(168,85,247,0.12)", color: "#a855f7" },
  Camera: { bg: "rgba(59,130,246,0.12)", color: "#3b82f6" },
  Tags: { bg: "rgba(20,184,166,0.12)", color: "#14b8a6" },
  Image: { bg: "rgba(99,102,241,0.12)", color: "#6366f1" },
  Audio: { bg: "rgba(236,72,153,0.12)", color: "#ec4899" },
  Video: { bg: "rgba(34,197,94,0.12)", color: "#22c55e" },
  File: { bg: "rgba(128,128,128,0.08)", color: "var(--text-muted)" },
  Other: { bg: "rgba(128,128,128,0.08)", color: "var(--text-muted)" },
};
const DANGER_WHY: Record<string, string> = {
  GPSLatitude: "Reveals exact latitude where captured",
  GPSLongitude: "Reveals exact longitude where captured",
  GPSAltitude: "Reveals your elevation at capture time",
  GPSCity: "Reveals city name from GPS data",
  GPSCountry: "Reveals country from GPS coordinates",
  GPSSpeed: "Reveals speed when the file was captured",
  GPSCoordinates: "Reveals precise coordinates embedded in file",
  DateTimeOriginal: "Reveals exact date and time of capture",
  DateTimeDigitized: "Reveals when file was digitised",
  LastModified: "Reveals last edit time on your device",
  CreationTime: "Reveals when this recording was started",
  ModificationTime: "Reveals when file was last changed",
  CreationDate: "Reveals when document was first created",
  ModDate: "Reveals last time document was saved",
  LastPrinted: "Reveals when you last printed this",
  Author: "Reveals your real name embedded by software",
  LastAuthor: "Reveals who last edited this document",
  Company: "Reveals your organisation name",
  Subject: "Reveals internal subject / classification",
  Keywords: "Reveals internal tags or classification labels",
  Creator: "Reveals which software and version you used",
  Producer: "Reveals OS and tool used to generate file",
  Encoder: "Reveals software used to encode or convert file",
  Software: "Reveals application name and version",
  AppVersion: "Reveals exact software version used",
  Comment: "Contains hidden notes or app-generated info",
  UserComment: "Contains app-generated notes or location info",
  RevisionNumber: "Reveals how many times this was revised",
  TotalEditTime: "Reveals total time spent editing",
};

const CANNOT_WHY: Record<string, string> = {
  FileType: "Identifies the file format - required for the file to open at all.",
  FileSize: "The physical size on disk - not metadata that can be edited out.",
  MIMEType: "Tells apps how to read the file - needed for it to function.",
  ImageWidth: "Structural pixel dimension - part of the image data itself.",
  ImageHeight: "Structural pixel dimension - part of the image data itself.",
  ColorSpace: "Defines how colours are decoded - removing it corrupts the image.",
  BitDepth: "Structural encoding detail baked into the pixel data.",
  PageCount: "Structural document property - not separate metadata.",
  Encoding: "Required for the file to be read correctly by any app.",
};
const DEFAULT_CANNOT_WHY = "This is structural file data, not removable metadata - stripping it would break the file.";



function fmtSize(b: number) { if (b < 1024) return `${b} B`; if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`; return `${(b / 1048576).toFixed(2)} MB`; }
function fileEmoji(t: string) { if (t.startsWith("image/")) return "🖼️"; if (t.startsWith("video/")) return "🎬"; if (t.startsWith("audio/")) return "🎵"; if (t === "application/pdf") return "📄"; if (t.includes("word") || t.includes("document")) return "📝"; return "📁"; }

function CatBadge({ cat }: { cat: string }) {
  const s = CAT_STYLE[cat] ?? CAT_STYLE.Other;
  return <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", padding: "2px 6px", borderRadius: 3, background: s.bg, color: s.color }}>{cat}</span>;
}

function Check({ on, disabled }: { on: boolean; disabled?: boolean }) {
  return (
    <div style={{ width: 18, height: 18, borderRadius: 5, border: `1.5px solid ${on ? ACCENT : "var(--chk-off)"}`, background: on ? ACCENT : "transparent", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", transition: "all .18s", opacity: disabled ? 0.3 : 1 }}>
      {on && <svg width="11" height="9" viewBox="0 0 11 9" fill="none"><path d="M1 4L4 7L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </div>
  );
}

// ── FAQ - home-tool style ─────────────────────────────────────────────────────
function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} />;
}

// ── Inner (needs all contexts) ────────────────────────────────────────────────
function Inner() {
  const { isDark } = useTheme();
  const { user } = useAuth();
  const { state, consume, setAuthed } = useRateLimit();

  const [loginOpen, setLoginOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [prevUser, setPrevUser] = useState<typeof user>(null);

  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [result, setResult] = useState<Analysis | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<Filter>("all");
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultName, setResultName] = useState("");
  const [isMock, setIsMock] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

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

  const pick = (f: File) => { setFile(f); setStage("idle"); setResult(null); setSelected(new Set()); setResultUrl(null); setError(""); setFilter("all"); };

  const analyze = async () => {
    if (!file) return;
    // Consume one rate-limit op on Analyse click (strip is part of the same op)
    if (!consume()) return;
    setStage("analyzing"); setError("");
    const fd = new FormData(); fd.append("file", file); fd.append("action", "analyze");
    try {
      const r = await fetch("/api/metadata", { method: "POST", body: fd });
      if (!r.ok) { const j = await r.json(); throw new Error(j.error ?? "Analysis failed."); }
      const d: Analysis = await r.json();
      setResult(d); setIsMock(d.mock ?? false);
      setSelected(new Set(Object.entries(d.fields).filter(([, f]) => f.dangerous && f.strippable).map(([k]) => k)));
      setStage("analyzed");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Unknown error"); setStage("idle"); }
  };

  const strip = async () => {
    if (!file || !result) return;
    // No extra consume - strip is part of the same operation as analyse
    setStage("stripping"); setError("");
    const fd = new FormData(); fd.append("file", file); fd.append("action", "strip"); fd.append("fields", JSON.stringify([...selected]));
    try {
      const r = await fetch("/api/metadata", { method: "POST", body: fd });
      if (!r.ok) { const j = await r.json(); throw new Error(j.error ?? "Strip failed."); }
      const blob = await r.blob();
      const cd = r.headers.get("content-disposition") ?? "";
      const nm = cd.match(/filename="?([^"]+)"?/)?.[1] ?? `clean_${file.name}`;
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      const url = URL.createObjectURL(blob);
      setResultUrl(url); setResultName(nm); setIsMock(r.headers.get("X-Mock-Mode") === "true"); setStage("done");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Unknown error"); setStage("analyzed"); }
  };

  const download = () => { if (!resultUrl) return; const a = document.createElement("a"); a.href = resultUrl; a.download = resultName; a.click(); };
  const toggle = (k: string) => setSelected(p => { const n = new Set(p); n.has(k) ? n.delete(k) : n.add(k); return n; });

  const strippableKeys = result ? Object.entries(result.fields).filter(([, f]) => f.strippable).map(([k]) => k) : [];
  const allStrippable = strippableKeys.length > 0 && strippableKeys.every(k => selected.has(k));
  const toggleAll = () => { const n = new Set(selected); if (allStrippable) strippableKeys.forEach(k => n.delete(k)); else strippableKeys.forEach(k => n.add(k)); setSelected(n); };

  const visibleEntries = result ? Object.entries(result.fields).filter(([, f]) => {
    if (filter === "dangerous") return f.dangerous;
    if (filter === "safe") return !f.dangerous;
    return true;
  }) : [];
  const groups: Record<string, [string, MetaField][]> = {};
  for (const [k, v] of visibleEntries) { if (!groups[v.category]) groups[v.category] = []; groups[v.category].push([k, v]); }

  return (
    <main className="ceph-page">

      <Header onLoginClick={() => setLoginOpen(true)} />

      {/* Rate limit popups */}
      <GuestLimitPopup onLoginClick={() => setLoginOpen(true)} />
      <RateLimitPopup />

      <div className="ceph-orbs" />

      <div className="ceph-content">

        {/* ── HERO ── */}
        <ToolHero eyebrow="Meta Remover" accent={ACCENT}
          title={<>Strip hidden data.<br /> <span style={{ color: "var(--accent)" }}>Stay private.</span></>}
          sub="Analyse and remove EXIF, GPS, author and timestamp metadata from any file. See exactly what you are sharing before you share it." />

        {/* ── TOOL ── */}
        <div className="ceph-section ceph-section-tool">
          <div style={{ maxWidth: 840, margin: "0 auto", padding: "0 24px 80px" }}>

            <br></br><br></br>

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
                onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); }}
                onClick={() => inputRef.current?.click()}
              >
                <input ref={inputRef} type="file" accept="*/*" style={{ display: "none" }} onChange={e => { if (e.target.files?.[0]) pick(e.target.files[0]); }} />
                <div style={{ marginBottom: 14, display: "flex", justifyContent: "center", color: ACCENT }}><Icon name="upload" size={40} stroke={1.5} /></div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Drop any file here</div>
                <div style={{ fontSize: 13, color: "var(--text-sub)", marginBottom: 20, lineHeight: 1.65 }}>
                  Image, video, audio, PDF, Word, any file type<br />
                  <span style={{ color: "var(--text-muted)" }}>We show every hidden field inside - then let you strip what you choose</span>
                </div>
                <button style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5, fontWeight: 700, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}30`, padding: "9px 22px", borderRadius: 8, cursor: "pointer" }}>
                  Browse file
                </button>
                <PasteHint />
              </div>
            ) : (
              <div style={{ border: "1px solid var(--border-strong)", borderRadius: 16, padding: "22px 24px", marginBottom: 14, background: "var(--tool-surface)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 50, height: 50, borderRadius: 11, background: "var(--surface)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name={file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : file.type.startsWith("audio/") ? "wave" : "doc"} size={22} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{fmtSize(file.size)} · {file.type || "unknown type"}</div>
                  </div>
                  <button
                    onClick={() => { setFile(null); setStage("idle"); setResult(null); setResultUrl(null); setError(""); }}
                    style={{ fontSize: 12, fontWeight: 600, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}28`, borderRadius: 6, padding: "5px 12px", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0, fontFamily: "'Inter',sans-serif" }}
                  >
                    Change file
                  </button>
                </div>
              </div>
            )}

            {/* ── ANALYZE BUTTON ── */}
            {file && stage !== "done" && (
              <button
                disabled={!file || stage === "analyzing" || stage === "stripping"}
                onClick={analyze}
                style={{
                  width: "100%", padding: "15px", borderRadius: 10, border: "none",
                  background: `linear-gradient(135deg, ${ACCENT}, #dc2626)`,
                  color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer",
                  fontFamily: "'Inter',sans-serif", transition: "opacity .2s, transform .2s",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 18,
                  opacity: (!file || stage === "analyzing" || stage === "stripping") ? 0.35 : 1,
                }}
              >
                {stage === "analyzing"
                  ? <><Icon name="loader" size={16} spin /> Analysing metadata…</>
                  : <>Analyse metadata</>
                }
              </button>
            )}

            {/* ── RESULTS ── */}
            {result && stage !== "idle" && (
              <>
                {/* Stats */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 2, marginBottom: 14 }}>
                  {[
                    { v: result.totalCount, l: "Fields", c: "var(--text)" },
                    { v: result.dangerCount, l: "Dangerous", c: ACCENT },
                    { v: result.strippableCount, l: "Strippable", c: "var(--green)" },
                    { v: selected.size, l: "Selected", c: A2 },
                  ].map(s => (
                    <div key={s.l} style={{ background: "var(--stat-bg)", border: "1px solid var(--stat-border)", borderRadius: 12, padding: "14px 16px", textAlign: "center" }}>
                      <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1, marginBottom: 4, color: s.c }}>{s.v}</div>
                      <div style={{ fontSize: 10.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.8 }}>{s.l}</div>
                    </div>
                  ))}
                </div>

                {/* Analysis panel */}
                <div style={{ background: "var(--tool-surface)", border: "1px solid var(--tool-border)", borderRadius: 16, overflow: "hidden", marginBottom: 16 }}>
                  {/* Header */}
                  <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                    <span style={{ fontSize: 14.5, fontWeight: 700, color: "var(--text)" }}>{result.fileName}</span>
                    {result.dangerCount > 0 && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: "var(--risk-color)", background: "var(--risk-bg)", border: "1px solid var(--risk-border)", borderRadius: 5, padding: "3px 9px" }}>
                        {result.dangerCount} privacy risk{result.dangerCount !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>

                  {/* Filter tabs */}
                  <div style={{ display: "flex", gap: 6, padding: "14px 20px 8px" }}>
                    {(["all", "dangerous", "safe"] as Filter[]).map(f => (
                      <button key={f}
                        onClick={() => setFilter(f)}
                        style={{
                          fontFamily: "'Inter',sans-serif", fontSize: 12, fontWeight: 600,
                          padding: "5px 14px", borderRadius: 7, cursor: "pointer",
                          border: filter === f
                            ? (f === "dangerous" ? `1px solid ${ACCENT}50` : "1px solid var(--filter-on-bd)")
                            : "1px solid var(--filter-border)",
                          background: filter === f
                            ? (f === "dangerous" ? `${ACCENT}10` : "var(--filter-on-bg)")
                            : "var(--filter-bg)",
                          color: filter === f
                            ? (f === "dangerous" ? "var(--risk-color)" : "var(--text)")
                            : "var(--filter-color)",
                          transition: "all .18s",
                        }}
                      >
                        {f === "all" ? `All (${result.totalCount})` : f === "dangerous" ? `Dangerous (${result.dangerCount})` : `Safe (${result.totalCount - result.dangerCount})`}
                      </button>
                    ))}
                  </div>

                  {/* Table header */}
                  <div style={{ display: "grid", gridTemplateColumns: "22px 1fr auto", gap: 10, padding: "10px 20px", margin: "6px 20px 0", background: "var(--stat-bg)", borderRadius: 8, fontFamily: "'Inter',sans-serif" }}>
                    <span />
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.8 }}>Field &amp; value</span>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.8, textAlign: "right" }}>Action</span>
                  </div>

                  {/* Fields */}
                  <div style={{ padding: "0 20px 4px" }}>
                    {CAT_ORDER.filter(cat => groups[cat]?.length).map(cat => (
                      <div key={cat} style={{ marginBottom: 2 }}>
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1.2, textTransform: "uppercase", padding: "12px 0 5px", display: "block" }}>{cat}</span>
                        {groups[cat].map(([key, field]) => (
                          <div
                            key={key}
                            onClick={() => field.strippable && toggle(key)}
                            style={{
                              display: "grid", gridTemplateColumns: "22px 1fr auto",
                              alignItems: "start", gap: 10, padding: "12px",
                              borderBottom: "1px solid var(--div-line)",
                              cursor: field.strippable ? "pointer" : "default",
                              transition: "background .15s",
                            }}
                            onMouseEnter={e => field.strippable && ((e.currentTarget as HTMLElement).style.background = "var(--field-hover)")}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "transparent")}
                          >
                            <Check on={selected.has(key)} disabled={!field.strippable} />
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--meta-text)", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                <span>{key}</span>
                                <CatBadge cat={field.category} />
                                {field.dangerous && <span style={{ fontSize: 9, fontWeight: 700, color: "var(--risk-color)", background: "var(--risk-bg)", border: "1px solid var(--risk-border)", padding: "1px 5px", borderRadius: 3, letterSpacing: 0.5 }}>RISK</span>}
                                {!field.strippable && <Tip text={CANNOT_WHY[key] ?? DEFAULT_CANNOT_WHY} />}
                              </div>
                              <div style={{ fontSize: 12.5, color: "var(--meta-sub)", marginTop: 3, wordBreak: "break-all", lineHeight: 1.5 }}>{field.value}</div>
                              {field.dangerous && DANGER_WHY[key] && (
                                <div style={{ fontSize: 11, color: "var(--danger-text)", marginTop: 4, display: "flex", alignItems: "flex-start", gap: 4, lineHeight: 1.5 }}>
                                  <Icon name="alert" size={13} /><span>{DANGER_WHY[key]}</span>
                                </div>
                              )}
                            </div>
                            <div style={{ textAlign: "right", flexShrink: 0 }}>
                              {field.strippable
                                ? <span style={{ fontSize: 10.5, fontWeight: 600, whiteSpace: "nowrap", color: selected.has(key) ? ACCENT : "var(--meta-faint)" }}>{selected.has(key) ? "Will strip" : "Keep"}</span>
                                : <span style={{ fontSize: 10.5, fontWeight: 600, whiteSpace: "nowrap", color: "var(--meta-faint)" }}>Cannot strip</span>
                              }
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                    {visibleEntries.length === 0 && (
                      <div style={{ padding: "24px 12px", textAlign: "center", fontSize: 13.5, color: "var(--text-muted)" }}>No fields in this category.</div>
                    )}
                  </div>

                  {/* Strip bar */}
                  {stage !== "done" && (
                    <div style={{ padding: "14px 20px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <button
                          onClick={toggleAll}
                          style={{ fontFamily: "'Inter',sans-serif", fontSize: 12.5, fontWeight: 600, color: "var(--text-sub)", background: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: 7, padding: "7px 14px", cursor: "pointer", transition: "all .18s" }}
                          onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--text)"}
                          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--text-sub)"}
                        >
                          {allStrippable ? "Deselect all" : "Select all strippable"}
                        </button>
                        <span style={{ fontSize: 12.5, color: "var(--text-muted)", fontFamily: "'Inter',sans-serif" }}>
                          {selected.size} field{selected.size !== 1 ? "s" : ""} will be removed
                        </span>
                      </div>
                      <button
                        disabled={selected.size === 0 || stage === "stripping"}
                        onClick={strip}
                        style={{
                          fontFamily: "'Inter',sans-serif", fontSize: 14, fontWeight: 700,
                          color: "#fff", background: `linear-gradient(135deg, ${ACCENT}, #dc2626)`,
                          border: "none", borderRadius: 9, padding: "10px 22px",
                          cursor: selected.size === 0 || stage === "stripping" ? "not-allowed" : "pointer",
                          opacity: selected.size === 0 || stage === "stripping" ? 0.35 : 1,
                          transition: "opacity .18s, transform .18s",
                          display: "flex", alignItems: "center", gap: 8,
                        }}
                      >
                        {stage === "stripping"
                          ? <><Icon name="loader" size={16} spin /> Stripping…</>
                          : <>Strip {selected.size} field{selected.size !== 1 ? "s" : ""}</>
                        }
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ── DONE ── */}
            {stage === "done" && resultUrl && (
              <div style={{ background: "var(--done-bg)", border: "1px solid var(--done-border)", borderRadius: 14, padding: "24px 20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                  <span style={{ fontSize: 36, lineHeight: 1 }}></span>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", marginBottom: 5 }}>Metadata stripped successfully</div>
                    <div style={{ fontSize: 13, color: "var(--text-sub)", lineHeight: 1.55 }}>
                      Removed <b style={{ color: "var(--text)" }}>{selected.size} field{selected.size !== 1 ? "s" : ""}</b> from <b style={{ color: "var(--text)" }}>{file?.name}</b>
                      {isMock && <span style={{ color: "var(--yellow)", marginLeft: 6 }}></span>}
                    </div>
                  </div>
                </div>
                <button
                  onClick={download}
                  style={{ width: "100%", padding: "13px 20px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #22c55e, #16a34a)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "'Inter',sans-serif", marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "opacity .18s" }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = ".86"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
                >
                  <Icon name="download" size={16} /> Download - {resultName}
                </button>
                <button
                  onClick={() => { setFile(null); setStage("idle"); setResult(null); setResultUrl(null); setIsMock(false); setError(""); }}
                  style={{ width: "100%", padding: "11px 20px", borderRadius: 10, border: "1px solid var(--border-strong)", background: "var(--surface)", color: "var(--text-sub)", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", transition: "all .18s" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-accent)"; (e.currentTarget as HTMLElement).style.color = "var(--text)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-sub)"; }}
                >
                  Analyse another file
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── FAQ ── */}
        <HowTo accent={ACCENT} title="How to use Meta Remover" steps={[
          { t: "Upload any file", d: "Drop a photo or document. We read its hidden metadata locally - GPS, camera, author, timestamps." },
          { t: "Review what's inside", d: "See exactly what your file would reveal about you before you share it." },
          { t: "Strip and download", d: "One click removes it all. Download the clean copy - the original stays untouched." },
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
export default function MetadataPage() {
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
