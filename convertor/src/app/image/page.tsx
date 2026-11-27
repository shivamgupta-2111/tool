"use client";
import { useRef, useState, useEffect } from "react";
import { ThemeProvider } from "../components/theme";
import { Icon } from "../components/icons";
import { AuthProvider, useAuth } from "../components/auth";
import { RateLimitProvider, RateLimitPopup, GuestLimitPopup, RateLimitDots, useRateLimit } from "../components/RateLimit";
import LoginPopup from "../components/login";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { ToolHero, FaqBlock, HowTo } from "../components/shell";
import FAQS from "../data-faqs/image.json";
import { PasteHint } from "../components/FileDropAssist";

const ACCENT = "#6366f1";
const A2 = "#818cf8";
const FMTS = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "tiff", "svg", "ico", "avif"];
function fmtSize(b: number) { return b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`; }

function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="Image Convertor" />;
}

function Inner() {
  const { user } = useAuth();
  const { consume, setAuthed } = useRateLimit();
  const [loginOpen, setLoginOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [prevUser, setPrevUser] = useState<typeof user>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [to, setTo] = useState("png");
  const [drag, setDrag] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ url: string; name: string; size: number; mock: boolean } | null>(null);
  const [error, setError] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => { setAuthed(!!user); }, [user]);
  useEffect(() => { if (user && !prevUser) setShowWelcome(true); setPrevUser(user ?? null); }, [user]);
  useEffect(() => { if (!showWelcome) return; const t = setTimeout(() => setShowWelcome(false), 5000); return () => clearTimeout(t); }, [showWelcome]);

  // const pick = (f: File) => { setFile(f); setDone(null); setError(""); if (f.type.startsWith("image/")) setPreview(URL.createObjectURL(f)); };
  const pick = (f: File) => {
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (!ext || !FMTS.includes(ext)) {
      setError(`Unsupported file type: ${f.name}. Only ${FMTS.join(', ')} are allowed.`);
      setFile(null);
      setPreview(null);
      return;
    }
    setFile(f);
    setDone(null);
    setError("");
    if (f.type.startsWith("image/")) setPreview(URL.createObjectURL(f));
  };
  const convert = async () => {
    if (!file || !consume()) return;
    setLoading(true); setError(""); setDone(null);
    const fd = new FormData();
    fd.append("file", file); fd.append("type", "image"); fd.append("to", to);
    try {
      const r = await fetch("/api/convert", { method: "POST", body: fd });
      if (!r.ok) { const j = await r.json(); throw new Error(j.error ?? "Failed"); }
      const blob = await r.blob();
      const cd = r.headers.get("content-disposition") ?? "";
      const nm = cd.match(/filename="?([^"]+)"?/)?.[1] ?? `output.${to}`;
      setDone({ url: URL.createObjectURL(blob), name: nm, size: blob.size, mock: r.headers.get("X-Mock-Mode") === "true" });
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Error"); }
    finally { setLoading(false); }
  };

  return (
    <main className="ceph-page">
      <Header onLoginClick={() => setLoginOpen(true)} />
      <GuestLimitPopup onLoginClick={() => setLoginOpen(true)} />
      <RateLimitPopup />
      <div className="ceph-orbs" />
      <div className="ceph-content">
        <ToolHero eyebrow="Convertor" title={<>Image Convertor</>} sub="JPG, JPEG, PNG, WEBP, SVG, GIF, BMP, TIFF, ICO, AVIF - convert any image format instantly." accent={ACCENT} />

        <div className="ceph-section-tool">
          <div style={{ maxWidth: 880, margin: "0 auto", padding: "44px 24px 72px" }}>
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>

            <div className="cx-pipeline">
              <div className="cx-pipe-step on"><span className="n">1</span><span>Drop file</span></div>
              <span className="cx-pipe-arrow">&rarr;</span>
              <div className="cx-pipe-step"><span className="n">2</span><span>Pick format</span></div>
              <span className="cx-pipe-arrow">&rarr;</span>
              <div className="cx-pipe-step"><span className="n">3</span><span>Download</span></div>
            </div>

            {error && <div style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "13px 16px", marginBottom: 14, fontSize: 13.5, color: "var(--red)", fontFamily: "'Inter',sans-serif" }}>{error}</div>}

            {!file ? (
              <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); }}
                onClick={() => ref.current?.click()}
                style={{ border: `1.5px dashed ${drag ? ACCENT : "var(--border-strong)"}`, borderRadius: 16, padding: "52px 24px", textAlign: "center", cursor: "pointer", transition: "all .22s", background: drag ? `${ACCENT}08` : "var(--drop-bg)", marginBottom: 14 }}>
                <input ref={ref} type="file" accept="image/*" style={{ display: "none" }} onChange={e => { if (e.target.files?.[0]) pick(e.target.files[0]); }} />
                <div style={{ marginBottom: 14, display: "flex", justifyContent: "center", color: ACCENT }}><Icon name="upload" size={40} stroke={1.5} /></div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Drop an image file</div>
                <div style={{ fontSize: 13, color: "var(--text-sub)", marginBottom: 20 }}>JPG · JPEG · PNG · WEBP · GIF · BMP · TIFF · SVG · ICO · AVIF</div>
                <button style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5, fontWeight: 700, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}30`, padding: "9px 22px", borderRadius: 8, cursor: "pointer" }}>Browse image</button>
                <PasteHint />
              </div>
            ) : (
              <div style={{ border: "1px solid var(--border-strong)", borderRadius: 16, padding: "18px 22px", marginBottom: 14, background: "var(--tool-surface)", display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ width: 50, height: 50, borderRadius: 10, background: "var(--surface)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0, overflow: "hidden" }}>
                  {preview ? <img src={preview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Icon name="image" size={22} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{fmtSize(file.size)}</div>
                </div>
                <button onClick={() => { setFile(null); setPreview(null); setDone(null); setError(""); }}
                  style={{ fontSize: 12, fontWeight: 600, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}28`, borderRadius: 6, padding: "5px 12px", cursor: "pointer", flexShrink: 0, fontFamily: "'Inter',sans-serif" }}>Change</button>
              </div>
            )}

            {preview && done && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
                {[{ l: "Before", s: preview }, { l: `After (.${to})`, s: done.url }].map(p => (
                  <div key={p.l} style={{ background: "var(--tool-surface)", border: "1px solid var(--tool-border)", borderRadius: 12, overflow: "hidden" }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase", padding: "10px 14px" }}>{p.l}</div>
                    <img src={p.s} alt={p.l} style={{ width: "100%", aspectRatio: "16/10", objectFit: "contain", background: "var(--surface)", display: "block" }} />
                  </div>
                ))}
              </div>
            )}

            <div style={{ background: "var(--tool-surface)", border: "1px solid var(--tool-border)", borderRadius: 12, padding: "16px 18px", marginBottom: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .8, marginBottom: 12 }}>Convert to</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {FMTS.map(f => (
                  <button key={f} onClick={() => setTo(f)}
                    style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, fontWeight: 700, padding: "6px 14px", borderRadius: 8, cursor: "pointer", border: `1px solid ${to === f ? `${ACCENT}50` : "var(--border-strong)"}`, background: to === f ? `${ACCENT}12` : "var(--surface)", color: to === f ? ACCENT : "var(--text-sub)", textTransform: "uppercase", letterSpacing: .5, transition: "all .18s" }}>{f}</button>
                ))}
              </div>
            </div>

            <button disabled={!file || loading} onClick={convert}
              style={{ width: "100%", padding: "14px", borderRadius: 10, border: "none", background: `linear-gradient(135deg,${ACCENT},${A2})`, color: "#fff", fontSize: 14.5, fontWeight: 700, cursor: !file || loading ? "not-allowed" : "pointer", fontFamily: "'Inter',sans-serif", opacity: !file || loading ? 0.35 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 14, transition: "opacity .2s" }}>
              {loading ? <><Icon name="loader" size={16} spin /> Converting…</> : <>Convert to .{to.toUpperCase()}</>}
            </button>

            {done && (
              <div style={{ background: "var(--done-bg)", border: "1px solid var(--done-border)", borderRadius: 14, padding: "22px 20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                  <span style={{ width: 30, height: 30, borderRadius: 8, background: "#22c55e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name="check" size={18} stroke={2.6} /></span>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>Converted successfully</div>
                    <div style={{ fontSize: 12.5, color: "var(--text-sub)", marginTop: 3 }}>{done.name} · {fmtSize(done.size)}{done.mock && <span style={{ color: "var(--yellow)", marginLeft: 6 }}></span>}</div>
                  </div>
                </div>
                <button onClick={() => { const a = document.createElement("a"); a.href = done.url; a.download = done.name; a.click(); }}
                  style={{ width: "100%", padding: "12px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#22c55e,#16a34a)", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                  <Icon name="download" size={16} /> Download {done.name}
                </button>
              </div>
            )}
          </div>
        </div>

        <HowTo accent={ACCENT} title="How to use the Image Convertor" steps={[
          { t: "Drop an image", d: "JPG, JPEG, PNG, WEBP, HEIC, TIFF and more." },
          { t: "Pick the target format", d: "Choose what you need - WEBP for the web, PNG for transparency, JPG for photos." },
          { t: "Convert and download", d: "Most images finish in under a second." },
        ]} />

        <FaqSection />
        <Footer />
      </div>
      <LoginPopup open={loginOpen} onClose={() => setLoginOpen(false)} />
      {showWelcome && user && (
        <div className="cx-toast" style={{ borderColor: `${ACCENT}55` }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: `linear-gradient(135deg,#6366f1,#818cf8)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{user.avatar}</div>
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

export default function ImagePage() {
  return <AuthProvider><ThemeProvider><RateLimitProvider><Inner /></RateLimitProvider></ThemeProvider></AuthProvider>;
}
