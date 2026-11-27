"use client";
import { useState, useEffect, useRef } from "react";
import { ThemeProvider } from "../components/theme";
import { Icon } from "../components/icons";
import { AuthProvider, useAuth } from "../components/auth";
import { RateLimitProvider, RateLimitPopup, GuestLimitPopup, RateLimitDots, useRateLimit } from "../components/RateLimit";
import LoginPopup from "../components/login";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { ToolHero, FaqBlock, PwInput, HowTo } from "../components/shell";
import FAQS from "../data-faqs/lock.json";
import { securityPost } from "@/lib/securityFetch";
import { PasteHint } from "../components/FileDropAssist";

const ACCENT = "#ef4444";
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

function ErrBox({ children }: { children: React.ReactNode }) {
  return <div style={{ background: "rgba(239,68,68,.07)", border: "1px solid rgba(239,68,68,.2)", borderRadius: 10, padding: "12px 16px", marginBottom: 14, fontSize: 13.5, color: "var(--red)", fontFamily: "'Inter',sans-serif" }}><span style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><Icon name="alert" size={15} /><span>{children}</span></span></div>;
}

function OriginalInner() {
  const { consume } = useRateLimit();
  const fmtSize = (b: number) => b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`;
  const [file, setFile] = useState<File | null>(null);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ url: string; name: string } | null>(null);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [mock, setMock] = useState(false);
  const ref = useRef<HTMLInputElement>(null);



  const lock = async () => {
    if (!file || !pw) return;
    if (pw !== confirm) { setError("Passwords do not match."); return; }
    if (!consume()) return;
    setLoading(true); setError("");
    const fd = new FormData();
    fd.append("action", "lock"); fd.append("file", file); fd.append("password", pw);
    const r = await securityPost(fd);
    if (r.headers.get("content-type")?.includes("application/pdf")) {
      const blob = await r.blob();
      setDone({ url: URL.createObjectURL(blob), name: `${file.name.replace(/\.pdf$/i, "")}_locked.pdf` });
      setMock(r.headers.get("X-Mock-Mode") === "true");
    } else {
      const d = await r.json(); setError(d.error || "Lock failed.");
    }
    setLoading(false);
  };
  // In your component, add this function:
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const allowedExtensions = ['.pdf', '.docx', '.xlsx', '.xls', '.txt', '.rar', '.zip', '.7z'];
      const fileExtension = selectedFile.name.toLowerCase().split('.').pop();

      if (fileExtension && allowedExtensions.includes('.' + fileExtension)) {
        setFile(selectedFile);
        setError("");
      } else {
        setError("Only PDF, DOCX, Excel and Zip files are allowed.");
        setFile(null);
      }
    }
  };

  // Update your drag handlers:
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDrag(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      if (droppedFile.name.toLowerCase().endsWith('.docx')) {
        setFile(droppedFile);
        setError("");
      } else {
        setError("Only PDF, DOCX, Excel and Zip files are allowed.");
        setFile(null);
      }
    }
  };
  return (
    <div>
      {error && <ErrBox>{error}</ErrBox>}
      {!file ? (
        <div style={{ border: `1.5px dashed ${drag ? ACCENT : "var(--border-strong)"}`, borderRadius: 16, padding: "44px 24px", textAlign: "center" as const, cursor: "pointer", background: drag ? ACCENT + "0d" : "var(--drop-bg)", marginBottom: 14, transition: "all .22s" }}
          onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={handleDrop}  // This was missing
          onClick={() => ref.current?.click()}>
          {/* <input ref={ref} type="file" accept=".pdf" style={{ display: "none" }} onChange={e => { if (e.target.files?.[0]) setFile(e.target.files[0]); }} /> */}
          <input ref={ref} type="file" accept=".pdf,.docx,.xlsx,.xls,.txt,.rar, .zip, .7z" style={{ display: "none" }} onChange={handleFileChange} />
          <div style={{ marginBottom: 14, display: "flex", justifyContent: "center", color: ACCENT }}><Icon name="upload" size={40} stroke={1.5} /></div>
          <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Drop a PDF to lock</div>
          <div style={{ fontSize: 13, color: "var(--text-sub)" }}>PDF files only</div>
          <PasteHint />
        </div>
      ) : (
        <div style={{ ...BLK, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: "var(--surface)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name="file" size={22} /></div>
          {/* <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{fmtSize(file.size)}</div>
          </div> */}

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{file.name}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{fmtSize(file.size)}</div>
          </div>
          <button onClick={() => { setFile(null); setDone(null); setError(""); }} style={{ fontSize: 12, fontWeight: 600, color: ACCENT, background: ACCENT + "10", border: `1px solid ${ACCENT}28`, borderRadius: 6, padding: "5px 12px", cursor: "pointer", flexShrink: 0, fontFamily: "'Inter',sans-serif" }}>Change</button>
        </div>
      )}
      {file && !done && (
        <div style={BLK}>
          <Label>Set password</Label>
          <PwInput style={INP} value={pw} onChange={e => setPw(e.target.value)} placeholder="Choose a strong password" />
          {pw !== "" && (<div style={{ animation: "fadeUp .3s ease both" }}>
            <Label>Confirm password</Label>
            <PwInput style={INP} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repeat password" />
          </div>)}
          <Btn label={loading ? "Locking…" : "Lock PDF"} disabled={loading || !file || !pw || !confirm} onClick={lock} accent={ACCENT} />
        </div>
      )}
      {done && (
        <div style={{ background: "var(--done-bg)", border: "1px solid var(--done-border)", borderRadius: 14, padding: 22, marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <span style={{ width: 30, height: 30, borderRadius: 8, background: "#22c55e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name="check" size={18} stroke={2.6} /></span>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>PDF locked successfully</div>
              <div style={{ fontSize: 12.5, color: "var(--text-sub)" }}>{done.name}</div>
            </div>
          </div>
          <a href={done.url} download={done.name}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", padding: 12, borderRadius: 9, background: "linear-gradient(135deg,#22c55e,#16a34a)", color: "#fff", fontSize: 14, fontWeight: 700, textDecoration: "none", marginBottom: 10 }}>
            <Icon name="download" size={16} /> Download {done.name}
          </a>
          <button onClick={() => { setFile(null); setDone(null); setPw(""); setConfirm(""); setError(""); }} style={{ width: "100%", padding: 11, borderRadius: 9, border: "1px solid var(--border-strong)", background: "var(--surface)", color: "var(--text-sub)", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Lock another PDF</button>
        </div>
      )}
    </div>
  );
}


function FaqSection() {
  return <FaqBlock faqs={FAQS} accent={ACCENT} about="Lock Document" />;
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
        <ToolHero eyebrow="Security Toolkit" title={<><span style={{ color: ACCENT }} >Lock Document</span></>} sub="Password-protect PDF files with AES-256 encryption." accent={ACCENT} />
        <div className="ceph-section-tool">
          <div style={{ maxWidth: 900, margin: "0 auto", padding: "44px 24px 72px" }}>
            <div style={{ marginBottom: 14 }}><RateLimitDots /></div>
            <div className="cx-console">
              <div className="cx-console-in">
                <OriginalInner />
              </div>
              <div className="cx-console-out">
                <div className="cx-console-out-h">About this tool</div>
                <div className="cx-console-hint">Your file is encrypted client-side before anything happens - the plaintext file never leaves your device.</div>
              </div>
            </div>
          </div>
        </div>
        <HowTo accent={ACCENT} title="How to use File Lock" steps={[
          { t: "Drop your PDF", d: "The password fields appear once a file is chosen." },
          { t: "Set and confirm a password", d: "The confirm field unlocks after you type the first one - no typos allowed." },
          { t: "Lock and download", d: "Your protected copy downloads instantly; the original stays untouched." },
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