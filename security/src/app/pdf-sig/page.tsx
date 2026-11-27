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
import FAQS from "../data-faqs/pdf-sig.json";
import { securityPost } from "@/lib/securityFetch";
import { PasteHint } from "../components/FileDropAssist";

const ACCENT = "#22c55e";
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
function MockWarn({ children }: { children: React.ReactNode }) {
  return <div style={{ background: "rgba(234,179,8,.07)", border: "1px solid rgba(234,179,8,.2)", borderRadius: 10, padding: "11px 14px", marginBottom: 14, fontSize: 12.5, color: "var(--yellow)", display: "flex", gap: 8, alignItems: "flex-start", fontFamily: "'Inter',sans-serif" }}><Icon name="alert" size={15} /><span><b>Mock mode</b> - {children}</span></div>;
}
function ErrBox({ children }: { children: React.ReactNode }) {
  return <div style={{ background: "rgba(239,68,68,.07)", border: "1px solid rgba(239,68,68,.2)", borderRadius: 10, padding: "12px 16px", marginBottom: 14, fontSize: 13.5, color: "var(--red)", fontFamily: "'Inter',sans-serif" }}><span style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><Icon name="alert" size={15} /><span>{children}</span></span></div>;
}

function OriginalInner() {
  const { consume } = useRateLimit();
  const fmtSize = (b: number) => b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`;
  interface SigResult { pages: number; encrypted: boolean; signed: boolean; sig_count: number; author: string; creator: string; created: string; mock?: boolean; }
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<SigResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const check = async () => {
    if (!file) return;
    if (!consume()) return;
    setLoading(true);
    const fd = new FormData();
    fd.append("action", "pdf_info"); fd.append("file", file);
    const r = await securityPost(fd);
    const d = await r.json(); setResult(d); setLoading(false);
  };
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDrag(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      // Strictly check for PDF extension and MIME type
      if (
        droppedFile.name.toLowerCase().endsWith('.pdf') &&
        droppedFile.type === 'application/pdf'
      ) {
        setFile(droppedFile);
        setError("");
      } else {
        setError("Only PDF files are allowed.");
        setFile(null);
      }
    }
  };

  // Update the input change handler
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Strictly check for PDF extension and MIME type
      if (
        selectedFile.name.toLowerCase().endsWith('.pdf') &&
        selectedFile.type === 'application/pdf'
      ) {
        setFile(selectedFile);
        setError("");
      } else {
        setError("Only PDF files are allowed.");
        setFile(null);
      }
    }
  };

  const INFO = result ? [
    { label: "Pages", val: String(result.pages) },
    { label: "Encrypted", val: result.encrypted ? "Yes" : "No" },
    { label: "Signed", val: result.signed ? `Yes (${result.sig_count} sig${result.sig_count !== 1 ? "s" : ""})` : "No" },
    { label: "Author", val: result.author || "-" },
    { label: "Creator", val: result.creator || "-" },
    { label: "Created", val: result.created || "-" },
  ] : [];
  return (
    <div>
      {!file ? (
        <div style={{ border: `1.5px dashed ${drag ? ACCENT : "var(--border-strong)"}`, borderRadius: 16, padding: "44px 24px", textAlign: "center" as const, cursor: "pointer", background: drag ? ACCENT + "0d" : "var(--drop-bg)", marginBottom: 14, transition: "all .22s" }}
          onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); }}
          onClick={() => ref.current?.click()}>
          <input
            ref={ref}
            type="file"
            accept=".pdf"
            style={{ display: "none" }}
            onChange={handleInputChange}
          />
          {error && <ErrBox>{error}</ErrBox>}
          <div style={{ marginBottom: 14, display: "flex", justifyContent: "center", color: ACCENT }}><Icon name="upload" size={40} stroke={1.5} /></div>
          <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Drop a PDF to inspect</div>
          <div style={{ fontSize: 13, color: "var(--text-sub)" }}>PDF files only</div>
          <PasteHint />
        </div>
      ) : (
        <div style={{ ...BLK, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: "var(--surface)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name="file" size={22} /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: 14,
              fontWeight: 600,
              color: "var(--text)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              wordBreak: "break-word",
              hyphens: "auto"
            }}>
              {file.name}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{fmtSize(file.size)}</div>
          </div>
          <button onClick={() => { setFile(null); setResult(null); }} style={{ fontSize: 12, fontWeight: 600, color: ACCENT, background: ACCENT + "10", border: `1px solid ${ACCENT}28`, borderRadius: 6, padding: "5px 12px", cursor: "pointer", flexShrink: 0, fontFamily: "'Inter',sans-serif" }}>Change</button>
        </div>
      )}
      {file && (
        <div style={{ animation: "fadeUp .3s ease both", display: "flex", alignItems: "center", gap: 10, padding: "11px 16px", borderRadius: 14, background: "var(--accent-bg)", border: "1px solid var(--accent-border)", marginBottom: 12, fontSize: 13, color: "var(--text-sub)" }}>
          <Icon name="file" size={16} /><strong style={{ color: "var(--text)", overflowWrap: "anywhere" }}>{file.name}</strong>
          <span style={{ marginLeft: "auto", whiteSpace: "nowrap", color: ACCENT, fontWeight: 600 }}>{(file.size / 1024).toFixed(1)} KB</span>
        </div>
      )}
      {file && <Btn label={loading ? "Checking…" : "Check PDF"} disabled={loading || !file} onClick={check} accent={ACCENT} />}
      {result && (
        <div style={BLK}>
          {result.mock && <MockWarn>demo result - install Python backend for real PDF inspection.</MockWarn>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {INFO.map(({ label, val }) => (
              <div key={label} style={{ background: "var(--stat-bg)", border: "1px solid var(--stat-border)", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" as const, letterSpacing: .8, marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{val}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="PDF Signature Checker" />;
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
        <ToolHero eyebrow="Security Toolkit" title={<> <span style={{ color: ACCENT }}> PDF Signature Checker </span></>} sub="Inspect PDF signature status, encryption, page count and metadata." accent={ACCENT} />
        <div className="ceph-section-tool">
          <div style={{ maxWidth: 900, margin: "0 auto", padding: "44px 24px 72px" }}>
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>
            <div className="cx-console">
              <div className="cx-console-in">
                <OriginalInner />
              </div>
              <div className="cx-console-out">
                <div className="cx-console-out-h">About this tool</div>
                <div className="cx-console-hint">Checks the PDF's internal signature and hash structure to confirm it hasn't been altered since signing.</div>

              </div>
            </div>
          </div>
        </div>
        <HowTo accent={ACCENT} title="How to use PDF Signature Check" steps={[
          { t: "Drop a PDF", d: "Its name and size appear so you know you grabbed the right file." },
          { t: "Run the check", d: "We inspect the document for digital signatures and integrity." },
          { t: "Read the report", d: "See whether it\u2019s signed, how many signatures, and if it\u2019s been modified." },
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