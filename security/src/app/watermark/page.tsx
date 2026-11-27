"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { ThemeProvider } from "../components/theme";
import { Icon } from "../components/icons";
import { AuthProvider, useAuth } from "../components/auth";
import { RateLimitProvider, RateLimitPopup, GuestLimitPopup, RateLimitDots, useRateLimit } from "../components/RateLimit";
import LoginPopup from "../components/login";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { ToolHero, FaqBlock, HowTo } from "../components/shell";
import FAQS from "../data-faqs/watermark.json";
import { securityPost } from "@/lib/securityFetch";
import { PasteHint } from "../components/FileDropAssist";

const ACCENT = "#0ea5e9";

// ── Styles ────────────────────────────────────────────────────
const BLK: React.CSSProperties = {
  background: "var(--tool-surface)", border: "1px solid var(--tool-border)",
  borderRadius: 14, padding: 20, marginBottom: 14,
};
const INP: React.CSSProperties = {
  width: "100%", background: "var(--input-bg)", border: "1px solid var(--input-border)",
  borderRadius: 8, padding: "9px 12px", color: "var(--text)", fontSize: 13.5,
  fontFamily: "'Inter',sans-serif", outline: "none", marginBottom: 12,
  WebkitBoxShadow: "0 0 0 1000px var(--input-bg) inset",
  WebkitTextFillColor: "var(--text)",
};

function Lbl({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: .5, marginBottom: 6, fontFamily: "'Inter',sans-serif" }}>{children}</div>;
}

// ── Types ─────────────────────────────────────────────────────
interface WMark {
  id: string;
  text: string;
  color: string;      // hex
  opacity: number;    // 0.05 – 0.60
  fontSize: number;   // 18 – 96
  angle: number;      // -90 – 90
  x: number;          // 0 – 100 (%)
  y: number;          // 0 – 100 (%)
  tiled: boolean;
}

const PRESET_COLORS = [
  { label: "Red", hex: "#ef4444" },
  { label: "Gray", hex: "#6b7280" },
  { label: "Blue", hex: "#3b82f6" },
  { label: "Black", hex: "#1a1a1a" },
  { label: "Green", hex: "#22c55e" },
];

let _uid = 0;
function uid() { return String(++_uid); }
function fmtSize(b: number) { return b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`; }

function makeWM(): WMark {
  return { id: uid(), text: "CONFIDENTIAL", color: "#ef4444", opacity: 0.15, fontSize: 48, angle: -30, x: 50, y: 50, tiled: false };
}

// ── Live Canvas Preview ───────────────────────────────────────
function Preview({ marks, file }: { marks: WMark[]; file: File | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);

  // Load the real uploaded image (if it is one) so the preview shows the actual file
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) { setImg(null); return; }
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => setImg(el);
    el.onerror = () => setImg(null);
    el.src = url;
    return () => { URL.revokeObjectURL(url); };
  }, [file]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const W = canvas.width;
    const H = canvas.height;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    if (img) {
      // Draw the real uploaded image, scaled to cover the canvas
      const scale = Math.max(W / img.width, H / img.height);
      const iw = img.width * scale, ih = img.height * scale;
      ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
    } else {
      // No image yet (or a PDF) - simulated document so the layout is still visible
      ctx.fillStyle = "#f3f4f6";
      ctx.fillRect(32, 32, W - 64, 14);
      for (let i = 0; i < 10; i++) {
        const lineW = i % 3 === 2 ? W * 0.55 : W - 64;
        ctx.fillStyle = i === 0 ? "#e5e7eb" : "#f3f4f6";
        ctx.fillRect(32, 56 + i * 22, lineW, 10);
      }
      if (file && !file.type.startsWith("image/")) {
        ctx.fillStyle = "#9ca3af";
        ctx.font = "500 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("PDF selected - showing example layout for preview", W / 2, H - 18);
      }
    }

    // Watermarks
    for (const wm of marks) {
      if (!wm.text.trim()) continue;
      ctx.save();
      ctx.globalAlpha = wm.opacity;
      ctx.fillStyle = wm.color;
      ctx.font = `bold ${wm.fontSize * 0.55}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (wm.tiled) {
        const step = wm.fontSize * 2.5;
        for (let tx = -step; tx < W + step; tx += step) {
          for (let ty = -step; ty < H + step; ty += step) {
            ctx.save();
            ctx.translate(tx, ty);
            ctx.rotate((wm.angle * Math.PI) / 180);
            ctx.fillText(wm.text, 0, 0);
            ctx.restore();
          }
        }
      } else {
        const px = (wm.x / 100) * W;
        const py = (wm.y / 100) * H;
        ctx.translate(px, py);
        ctx.rotate((wm.angle * Math.PI) / 180);
        ctx.fillText(wm.text, 0, 0);
      }
      ctx.restore();
    }
  }, [marks, img, file]);

  useEffect(() => { draw(); }, [draw]);

  return (
    <div style={{ border: "1px solid var(--tool-border)", borderRadius: 10, overflow: "hidden", marginBottom: 14, background: "#fff" }}>
      <div style={{ padding: "9px 14px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text)", fontFamily: "'Inter',sans-serif" }}>Live Preview</span>
        {file && <span style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "'Inter',sans-serif" }}>{file.name}</span>}
      </div>
      <canvas ref={canvasRef} width={560} height={280}
        style={{ display: "block", width: "100%", height: "auto" }} />
    </div>
  );
}

// ── Single watermark card ─────────────────────────────────────
function WMarkCard({ wm, onChange, onRemove, idx }: {
  wm: WMark;
  onChange: (id: string, patch: Partial<WMark>) => void;
  onRemove: (id: string) => void;
  idx: number;
}) {
  const [open, setOpen] = useState(true);

  const set = (k: keyof WMark, v: WMark[keyof WMark]) => onChange(wm.id, { [k]: v });

  return (
    <div style={{ border: `1px solid var(--tool-border)`, borderRadius: 12, marginBottom: 10, overflow: "hidden", background: "var(--tool-surface)" }}>
      {/* Card header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", cursor: "pointer", borderBottom: open ? "1px solid var(--border)" : "none" }}
        onClick={() => setOpen(o => !o)}>
        <div style={{ width: 26, height: 26, borderRadius: "50%", background: `${ACCENT}18`, border: `1px solid ${ACCENT}35`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: ACCENT, flexShrink: 0 }}>{idx + 1}</div>
        <span style={{ flex: 1, fontSize: 13.5, fontWeight: 600, color: "var(--text)", fontFamily: "'Inter',sans-serif" }}>
          {wm.text || "(empty)"} - <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>{wm.tiled ? "Tiled" : `${wm.x}%, ${wm.y}%`}</span>
        </span>
        {/* Colour swatch */}
        <span style={{ width: 16, height: 16, borderRadius: 4, background: wm.color, border: "1px solid var(--border)", flexShrink: 0 }} />
        <button onClick={e => { e.stopPropagation(); onRemove(wm.id); }}
          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-faint)", fontSize: 20, lineHeight: 1, padding: 0, flexShrink: 0, transition: "color .18s" }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--red)"}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--text-faint)"}>×</button>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ transition: "transform .22s", transform: open ? "rotate(180deg)" : "none", flexShrink: 0 }}>
          <path d="M2 4.5l4 4 4-4" stroke="var(--text-muted)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {open && (
        <div style={{ padding: "16px 16px 4px" }}>
          {/* Text */}
          <Lbl>Watermark text</Lbl>
          <input style={INP} value={wm.text} onChange={e => set("text", e.target.value)} placeholder="e.g. CONFIDENTIAL" />

          {/* Colour presets + custom */}
          <Lbl>Colour</Lbl>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
            {PRESET_COLORS.map(c => (
              <button key={c.hex} onClick={() => set("color", c.hex)}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 11px", borderRadius: 7, border: `1px solid ${wm.color === c.hex ? c.hex + "60" : "var(--border-strong)"}`, background: wm.color === c.hex ? c.hex + "18" : "var(--surface)", cursor: "pointer", fontFamily: "'Inter',sans-serif", fontSize: 12, fontWeight: 600, color: wm.color === c.hex ? c.hex : "var(--text-sub)", transition: "all .18s" }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: c.hex, flexShrink: 0 }} />
                {c.label}
              </button>
            ))}
            <label style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 11px", borderRadius: 7, border: "1px solid var(--border-strong)", background: "var(--surface)", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "var(--text-sub)", fontFamily: "'Inter',sans-serif" }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: wm.color, border: "1px solid var(--border)", flexShrink: 0 }} />
              Custom
              <input type="color" value={wm.color} onChange={e => set("color", e.target.value)} style={{ width: 0, height: 0, opacity: 0, position: "absolute" }} />
            </label>
          </div>

          {/* Sliders row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div>
              <Lbl>Font size: {wm.fontSize}px</Lbl>
              <input type="range" min={18} max={96} value={wm.fontSize} onChange={e => set("fontSize", Number(e.target.value))}
                style={{ width: "100%", accentColor: ACCENT, cursor: "pointer" }} />
            </div>
            <div>
              <Lbl>Opacity: {Math.round(wm.opacity * 100)}%</Lbl>
              <input type="range" min={5} max={60} value={Math.round(wm.opacity * 100)} onChange={e => set("opacity", Number(e.target.value) / 100)}
                style={{ width: "100%", accentColor: ACCENT, cursor: "pointer" }} />
            </div>
            <div>
              <Lbl>Angle: {wm.angle}°</Lbl>
              <input type="range" min={-90} max={90} value={wm.angle} onChange={e => set("angle", Number(e.target.value))}
                style={{ width: "100%", accentColor: ACCENT, cursor: "pointer" }} />
            </div>
          </div>

          {/* Tiled toggle */}
          <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer", marginBottom: 12 }}>
            <input type="checkbox" checked={wm.tiled} onChange={e => set("tiled", e.target.checked)} style={{ accentColor: ACCENT, width: 15, height: 15, cursor: "pointer" }} />
            <span style={{ fontSize: 13, color: "var(--text)", fontFamily: "'Inter',sans-serif" }}>Tile across entire page</span>
          </label>

          {/* Position - only when not tiled */}
          {!wm.tiled && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <Lbl>Horizontal: {wm.x}%</Lbl>
                <input type="range" min={0} max={100} value={wm.x} onChange={e => set("x", Number(e.target.value))}
                  style={{ width: "100%", accentColor: ACCENT, cursor: "pointer" }} />
              </div>
              <div>
                <Lbl>Vertical: {wm.y}%</Lbl>
                <input type="range" min={0} max={100} value={wm.y} onChange={e => set("y", Number(e.target.value))}
                  style={{ width: "100%", accentColor: ACCENT, cursor: "pointer" }} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Inner ─────────────────────────────────────────────────────
function OriginalInner() {
  const { consume } = useRateLimit();

  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [marks, setMarks] = useState<WMark[]>([makeWM()]);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ url: string; name: string; mock: boolean } | null>(null);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const addMark = () => setMarks(p => [...p, makeWM()]);
  const removeMark = (id: string) => setMarks(p => p.filter(m => m.id !== id));
  const updateMark = (id: string, patch: Partial<WMark>) =>
    setMarks(p => p.map(m => m.id === id ? { ...m, ...patch } : m));

  const pickFile = (f: File) => { setFile(f); setDone(null); setError(""); };

  // ── Mock watermark using canvas ────────────────────────────
  const mockApply = async (): Promise<{ url: string; name: string }> => {
    return new Promise((resolve, reject) => {
      if (!file) return reject("no file");
      const img = new Image();
      const blobUrl = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 800;
        canvas.height = img.naturalHeight || 1100;
        const ctx = canvas.getContext("2d")!;
        // Draw source image
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        // Draw all watermarks
        for (const wm of marks) {
          if (!wm.text.trim()) continue;
          ctx.save();
          ctx.globalAlpha = wm.opacity;
          ctx.fillStyle = wm.color;
          ctx.font = `bold ${wm.fontSize}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          if (wm.tiled) {
            const step = wm.fontSize * 2.5;
            for (let tx = -step; tx < canvas.width + step; tx += step) {
              for (let ty = -step; ty < canvas.height + step; ty += step) {
                ctx.save();
                ctx.translate(tx, ty);
                ctx.rotate((wm.angle * Math.PI) / 180);
                ctx.fillText(wm.text, 0, 0);
                ctx.restore();
              }
            }
          } else {
            const px = (wm.x / 100) * canvas.width;
            const py = (wm.y / 100) * canvas.height;
            ctx.translate(px, py);
            ctx.rotate((wm.angle * Math.PI) / 180);
            ctx.fillText(wm.text, 0, 0);
          }
          ctx.restore();
        }
        URL.revokeObjectURL(blobUrl);
        canvas.toBlob(blob => {
          if (!blob) return reject("canvas failed");
          const ext = file.name.split(".").pop() ?? "png";
          const name = `${file.name.replace(/\.[^.]+$/, "")}_watermarked.${ext}`;
          resolve({ url: URL.createObjectURL(blob), name });
        }, file.type.startsWith("image/") ? file.type : "image/png");
      };
      img.onerror = () => {
        // PDF or non-image - can't render in canvas, return placeholder
        URL.revokeObjectURL(blobUrl);
        const blob = new Blob(["PDF watermark requires backend"], { type: "text/plain" });
        resolve({ url: URL.createObjectURL(blob), name: file.name.replace(/\.[^.]+$/, "") + "_watermarked.txt" });
      };
      img.src = blobUrl;
    });
  };

  const apply = async () => {
    if (!file) return;
    if (!consume()) return;
    setLoading(true);
    setError("");

    // Try real backend first
    try {
      const fd = new FormData();
      fd.append("action", "watermark");
      fd.append("file", file);
      fd.append("watermarks", JSON.stringify(marks.map(({ text, color, opacity, fontSize, angle, x, y, tiled }) =>
        ({ text, color, opacity, font_size: fontSize, angle, x, y, tiled }))));

      const r = await securityPost(fd);

      if (r.ok && (r.headers.get("content-type") ?? "").startsWith("image/") ||
        r.ok && (r.headers.get("content-type") ?? "").startsWith("application/")) {
        const blob = await r.blob();
        const ext = file.name.split(".").pop() ?? "png";
        const name = `${file.name.replace(/\.[^.]+$/, "")}_watermarked.${ext}`;
        setDone({ url: URL.createObjectURL(blob), name, mock: false });
        setLoading(false);
        return;
      }
    } catch { /* fall through to mock */ }

    // Mock fallback - client-side canvas composite
    try {
      const result = await mockApply();
      setDone({ ...result, mock: true });
    } catch (e) {
      setError("Failed to apply watermark. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div>
      {/* ── FILE DROP ZONE ── */}
      {!file ? (
        <div
          onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) pickFile(e.dataTransfer.files[0]); }}
          onClick={() => fileRef.current?.click()}
          style={{ border: `1.5px dashed ${drag ? ACCENT : "var(--border-strong)"}`, borderRadius: 16, padding: "52px 24px", textAlign: "center", cursor: "pointer", transition: "all .22s", background: drag ? ACCENT + "0d" : "var(--drop-bg)", marginBottom: 14 }}>
          <input ref={fileRef} type="file" accept="image/*,.pdf" style={{ display: "none" }}
            onChange={e => { if (e.target.files?.[0]) pickFile(e.target.files[0]); }} />
          <div style={{ marginBottom: 14, display: "flex", justifyContent: "center", color: ACCENT }}><Icon name="upload" size={40} stroke={1.5} /></div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Drop a file to watermark</div>
          <div style={{ fontSize: 13.5, color: "var(--text-sub)", marginBottom: 20, lineHeight: 1.65 }}>

          </div>
          <button style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5, fontWeight: 700, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}30`, padding: "9px 22px", borderRadius: 8, cursor: "pointer" }}>
            Browse file
          </button>
                <PasteHint />
        </div>
      ) : (
        <div style={{ ...BLK, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: "var(--surface)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>
            <Icon name={file.type.startsWith("image/") ? "image" : "file"} size={22} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{fmtSize(file.size)}</div>
          </div>
          <button onClick={() => { setFile(null); setDone(null); setError(""); }}
            style={{ fontSize: 12, fontWeight: 600, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}28`, borderRadius: 6, padding: "5px 12px", cursor: "pointer", flexShrink: 0, fontFamily: "'Inter',sans-serif" }}>
            Change
          </button>
        </div>
      )}

      {/* ── ERRORS ── */}
      {error && (
        <div style={{ background: "rgba(239,68,68,.07)", border: "1px solid rgba(239,68,68,.2)", borderRadius: 10, padding: "12px 16px", marginBottom: 14, fontSize: 13.5, color: "var(--red)", fontFamily: "'Inter',sans-serif" }}>
          {error}
        </div>
      )}

      {/* ── LIVE PREVIEW ── */}
      <Preview marks={marks} file={file} />

      {/* ── WATERMARK CARDS ── */}
      <div style={{ marginBottom: 6 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 1.2 }}>
            Watermarks - {marks.length} layer{marks.length > 1 ? "s" : ""}
          </div>
          <button onClick={addMark}
            style={{ fontSize: 12.5, fontWeight: 700, color: ACCENT, background: `${ACCENT}10`, border: `1px solid ${ACCENT}30`, borderRadius: 7, padding: "5px 14px", cursor: "pointer", fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", gap: 5 }}>
            + Add watermark
          </button>
        </div>
        {marks.map((wm, i) => (
          <WMarkCard key={wm.id} wm={wm} idx={i} onChange={updateMark} onRemove={removeMark} />
        ))}
      </div>

      {/* ── APPLY BUTTON ── */}
      <button
        disabled={!file || loading}
        onClick={apply}
        style={{ width: "100%", padding: "14px", borderRadius: 10, border: "none", background: !file || loading ? "var(--surface)" : `linear-gradient(135deg,${ACCENT},${ACCENT}cc)`, color: !file || loading ? "var(--text-muted)" : "#fff", fontSize: 14.5, fontWeight: 700, cursor: !file || loading ? "not-allowed" : "pointer", opacity: !file || loading ? .4 : 1, fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, marginBottom: 14, marginTop: 4, transition: "opacity .2s" }}>
        {loading
          ? <><Icon name="loader" size={16} spin /> Applying {marks.length} watermark{marks.length > 1 ? "s" : ""}…</>
          : <>Apply {marks.length} watermark{marks.length > 1 ? "s" : ""}</>
        }
      </button>

      {/* ── RESULT ── */}
      {done && (
        <div style={{ background: "var(--done-bg)", border: "1px solid var(--done-border)", borderRadius: 14, padding: 22, marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <span style={{ width: 30, height: 30, borderRadius: 8, background: "#22c55e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name="check" size={18} stroke={2.6} /></span>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>Watermark applied</div>
              <div style={{ fontSize: 12.5, color: "var(--text-sub)" }}>
                {done.name}
                {done.mock && <span style={{ color: "var(--yellow)", marginLeft: 8 }}>(client-side preview - install Python backend for PDF support)</span>}
              </div>
            </div>
          </div>
          <a href={done.url} download={done.name}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", padding: 13, borderRadius: 9, background: "linear-gradient(135deg,#22c55e,#16a34a)", color: "#fff", fontSize: 14, fontWeight: 700, textDecoration: "none", marginBottom: 10, fontFamily: "'Inter',sans-serif" }}>
            <Icon name="download" size={16} /> Download {done.name}
          </a>
          <button onClick={() => { setFile(null); setDone(null); setError(""); }}
            style={{ width: "100%", padding: 11, borderRadius: 9, border: "1px solid var(--border-strong)", background: "var(--surface)", color: "var(--text-sub)", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", transition: "all .18s" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--text)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--text-sub)"; }}>
            Watermark another file
          </button>
        </div>
      )}
    </div>
  );
}

// ── FAQ ───────────────────────────────────────────────────────
function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="Add Watermark" />;
}

// ── Page wrapper ──────────────────────────────────────────────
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
        <ToolHero eyebrow="Security Toolkit" title={<><span style={{ color: ACCENT }} >Add Watermark</span></>} sub="Add multiple watermarks to any image or PDF. Each layer has its own text, colour, opacity, angle and position." accent={ACCENT} />
        <div className="ceph-section-tool">
          <div style={{ maxWidth: 900, margin: "0 auto", padding: "44px 24px 72px" }}>
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>
            <div>
              <div className="cx-console-in">
                <OriginalInner />
              </div>

            </div>
          </div>
        </div>
        <HowTo accent={ACCENT} title="How to use the Watermark Tool" steps={[
          { t: "Upload an image or PDF", d: "The watermark controls appear once your file is loaded." },
          { t: "Design the mark", d: "Set the text, colour, size, angle and opacity - or tile it across the page." },
          { t: "Preview and export", d: "The live canvas shows exactly what you\u2019ll get. Download when it looks right." },
        ]} />
        <FaqSection />
        <Footer />
      </div>
      <LoginPopup open={loginOpen} onClose={() => setLoginOpen(false)} />
      {showWelcome && user && (
        <div className="cx-toast" style={{ borderColor: `${ACCENT}55` }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: `linear-gradient(135deg,${ACCENT},${ACCENT}cc)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{user.avatar}</div>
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
  return (
    <AuthProvider><ThemeProvider><RateLimitProvider>
      <PageWrapper />
    </RateLimitProvider></ThemeProvider></AuthProvider>
  );
}
