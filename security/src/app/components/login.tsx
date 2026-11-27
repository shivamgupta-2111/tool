"use client";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "./auth";
import { Icon } from "./icons";

type Step = "email" | "otp" | "success";

interface Props {
  open: boolean;
  onClose: () => void;
}

const ACCENT = "#FF6B00";
const A2 = "#ff9500";

// ── Spinner ───────────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" style={{ animation: "spin .75s linear infinite" }}>
      <circle cx="9" cy="9" r="7" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2.5" />
      <path d="M9 2 a7 7 0 0 1 7 7" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

// ── OTP input: 6 boxes ────────────────────────────────────────────────────────
function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = Array.from({ length: 6 }, () => useRef<HTMLInputElement>(null));

  const digits = value.split("").concat(Array(6).fill("")).slice(0, 6);

  const handleKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[i]) {
        const next = digits.map((d, j) => (j === i ? "" : d)).join("");
        onChange(next);
      } else if (i > 0) {
        refs[i - 1]?.current?.focus();
        const next = digits.map((d, j) => (j === i - 1 ? "" : d)).join("");
        onChange(next);
      }
    }
  };

  const handleChange = (i: number, v: string) => {
    const ch = v.replace(/\D/g, "").slice(-1);
    const next = digits.map((d, j) => (j === i ? ch : d)).join("");
    onChange(next);
    if (ch && i < 5) refs[i + 1]?.current?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(pasted.padEnd(6, "").slice(0, 6));
    const nextIdx = Math.min(pasted.length, 5);
    refs[nextIdx]?.current?.focus();
  };

  return (
    <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={refs[i]}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={d}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKey(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          style={{
            width: 44, height: 52, borderRadius: 10, textAlign: "center",
            fontSize: 22, fontWeight: 700,
            background: "var(--input-bg)",
            border: `1.5px solid ${d ? ACCENT + "80" : "var(--border-strong)"}`,
            color: "var(--text)",
            outline: "none",
            transition: "border-color .2s",
            caretColor: ACCENT,
          }}
          onFocus={e => (e.currentTarget.style.borderColor = ACCENT)}
          onBlur={e => (e.currentTarget.style.borderColor = d ? ACCENT + "80" : "var(--border-strong)")}
        />
      ))}
    </div>
  );
}

// ── Main LoginPopup ───────────────────────────────────────────────────────────
export default function LoginPopup({ open, onClose }: Props) {
  const { login } = useAuth();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [devOtp, setDevOtp] = useState(""); // shown in dev only
  const [resendSecs, setResend] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);

  // Reset on open
  useEffect(() => {
    if (open) {
      setStep("email"); setEmail(""); setAgreed(false);
      setOtp(""); setError(""); setDevOtp(""); setResend(0);
      setTimeout(() => emailRef.current?.focus(), 80);
    }
  }, [open]);

  // Resend countdown
  useEffect(() => {
    if (resendSecs <= 0) return;
    const t = setTimeout(() => setResend(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendSecs]);

  // Auto-submit when all 6 digits entered
  useEffect(() => {
    if (otp.replace(/\s/g, "").length === 6 && step === "otp" && !loading) {
      handleVerify();
    }
  }, [otp]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  // ── Send OTP ──────────────────────────────────────────────────────────────
  async function handleSend() {
    setError("");
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address."); return;
    }
    if (!agreed) { setError("Please agree to the Terms & Conditions."); return; }
    setLoading(true);
    try {
      const res = await fetch("http://localhost:3004/api/auth/send-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed to send code."); return; }
      if (data._devOtp) { setDevOtp(data._devOtp); setOtp(data._devOtp); } // auto-fill boxes in dev
      setStep("otp");
      setResend(60);
    } catch {
      setError("Network error. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  // ── Verify OTP ────────────────────────────────────────────────────────────
  async function handleVerify() {
    setError(""); setLoading(true);
    try {
      const res = await fetch("http://localhost:3004/api/auth/verify-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: otp.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Incorrect code."); setLoading(false); return; }
      login(data.user);
      setStep("success");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  // ── Resend ────────────────────────────────────────────────────────────────
  async function handleResend() {
    if (resendSecs > 0) return;
    setOtp(""); setError(""); setDevOtp("");
    setLoading(true);
    try {
      const res = await fetch("http://localhost:3004/api/auth/send-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed to resend."); return; }
      if (data._devOtp) { setDevOtp(data._devOtp); setOtp(data._devOtp); } // auto-fill boxes in dev
      setResend(60);
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <>
      {/* ── Backdrop ── */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 9998,
          background: "var(--overlay)",
          backdropFilter: "var(--backdrop-blur)",
          WebkitBackdropFilter: "var(--backdrop-blur)",
          animation: "fadeIn .2s ease both",
        }}
      />

      {/* ── Modal ── */}
      <div
        role="dialog" aria-modal="true" aria-label="Sign in"
        style={{
          position: "fixed", inset: 0, zIndex: 9999,
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 16, pointerEvents: "none",
        }}
      >
        <div
          style={{
            pointerEvents: "all",
            background: "var(--modal-bg)",
            border: "1px solid var(--border-accent)",
            borderRadius: 16,
            padding: "32px 32px 28px",
            width: "100%", maxWidth: 420,
            boxShadow: "var(--shadow-lg)",
            animation: "scaleIn .2s ease both",
            position: "relative",
          }}
        >
          {/* Close */}
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              position: "absolute", top: 16, right: 16,
              width: 32, height: 32, borderRadius: "50%",
              border: "1px solid var(--border)",
              background: "var(--surface)",
              cursor: "pointer", fontSize: 16,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "var(--text-muted)",
            }}
          ><Icon name="close" size={16} /></button>

          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
            <img src="https://apple.com/assets/apple_logo/Apple_orange.png" alt="Apple" style={{ height: 24 }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", letterSpacing: -.2 }}>Apple</div>
              <div style={{ fontSize: 9, fontWeight: 700, color: ACCENT, letterSpacing: 1.1 }}>TOOLKIT</div>
            </div>
          </div>

          {/* ── STEP: email ── */}
          {step === "email" && (
            <div style={{ animation: "slideIn .22s ease both" }}>
              <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", letterSpacing: -.5, marginBottom: 6 }}>
                Sign in
              </h2>
              <p style={{ fontSize: 13.5, color: "var(--text-sub)", marginBottom: 24, lineHeight: 1.6 }}>
                We'll send a one-time code to your email. No password needed.
              </p>

              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", letterSpacing: .6, textTransform: "uppercase", marginBottom: 6, display: "block" }}>
                Email address
              </label>
              <input
                ref={emailRef}
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSend()}
                style={{
                  width: "100%", padding: "12px 14px", borderRadius: 10,
                  background: "var(--input-bg)",
                  border: "1.5px solid var(--input-border)",
                  color: "var(--text)", fontSize: 14, outline: "none",
                  transition: "border-color .2s",
                  marginBottom: 18,
                }}
                onFocus={e => (e.currentTarget.style.borderColor = ACCENT)}
                onBlur={e => (e.currentTarget.style.borderColor = "var(--input-border)")}
              />

              {/* T&C */}
              <label
                style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer", marginBottom: 22 }}
              >
                <div
                  onClick={() => setAgreed(a => !a)}
                  style={{
                    width: 18, height: 18, borderRadius: 5, flexShrink: 0, marginTop: 1,
                    border: `1.5px solid ${agreed ? ACCENT : "var(--border-strong)"}`,
                    background: agreed ? ACCENT : "var(--input-bg)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all .18s", cursor: "pointer",
                  }}
                >
                  {agreed && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4l3 3 5-6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span style={{ fontSize: 13, color: "var(--text-sub)", lineHeight: 1.55 }}>
                  I agree to the{" "}
                  <a href="#" style={{ color: ACCENT, fontWeight: 600 }}
                    onMouseEnter={e => (e.currentTarget.style.textDecoration = "underline")}
                    onMouseLeave={e => (e.currentTarget.style.textDecoration = "none")}
                  >Terms & Conditions</a>{" "}
                  and{" "}
                  <a href="#" style={{ color: ACCENT, fontWeight: 600 }}
                    onMouseEnter={e => (e.currentTarget.style.textDecoration = "underline")}
                    onMouseLeave={e => (e.currentTarget.style.textDecoration = "none")}
                  >Privacy Policy</a>.
                </span>
              </label>

              {error && (
                <div style={{ fontSize: 13, color: "var(--red)", marginBottom: 14, display: "flex", alignItems: "center", gap: 6 }}>
                  <Icon name="alert" size={15} /> {error}
                </div>
              )}

              <button
                onClick={handleSend}
                disabled={loading}
                style={{
                  width: "100%", padding: "13px", borderRadius: 12,
                  border: "none", cursor: loading ? "not-allowed" : "pointer",
                  background: `linear-gradient(135deg, ${ACCENT}, ${A2})`,
                  color: "#fff", fontWeight: 700, fontSize: 15,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  opacity: loading ? .7 : 1, transition: "opacity .2s",
                }}
              >
                {loading ? <><Spinner /> Sending…</> : <>Continue <Icon name="arrow" size={16} /></>}
              </button>

              <p style={{ textAlign: "center", fontSize: 12, color: "var(--text-muted)", marginTop: 18 }}>
                No account needed · No password · Free forever
              </p>
            </div>
          )}

          {/* ── STEP: otp ── */}
          {step === "otp" && (
            <div style={{ animation: "slideIn .22s ease both" }}>
              <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", letterSpacing: -.5, marginBottom: 6 }}>
                Check your email
              </h2>
              <p style={{ fontSize: 13.5, color: "var(--text-sub)", marginBottom: 8, lineHeight: 1.6 }}>
                We sent a 6-digit code to
              </p>
              <div style={{ fontSize: 14, fontWeight: 700, color: ACCENT, marginBottom: 28 }}>
                {email}
              </div>

              <OtpInput value={otp} onChange={setOtp} />

              {/* Dev hint */}
              {devOtp && (
                <div style={{
                  marginTop: 14, padding: "8px 12px", borderRadius: 8,
                  background: "rgba(255,107,0,0.08)", border: "1px solid rgba(255,107,0,0.2)",
                  fontSize: 12, color: ACCENT, textAlign: "center", fontFamily: "monospace",
                }}>
                  Dev mode · OTP <strong>{devOtp}</strong>
                </div>
              )}

              {error && (
                <div style={{ fontSize: 13, color: "var(--red)", margin: "14px 0 0", display: "flex", alignItems: "center", gap: 6 }}>
                  <Icon name="alert" size={15} /> {error}
                </div>
              )}

              <button
                onClick={handleVerify}
                disabled={loading || otp.trim().length < 6}
                style={{
                  width: "100%", padding: "13px", borderRadius: 12, marginTop: 20,
                  border: "none", cursor: (loading || otp.trim().length < 6) ? "not-allowed" : "pointer",
                  background: `linear-gradient(135deg, ${ACCENT}, ${A2})`,
                  color: "#fff", fontWeight: 700, fontSize: 15,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  opacity: (loading || otp.trim().length < 6) ? .5 : 1, transition: "opacity .2s",
                }}
              >
                {loading ? <><Spinner /> Verifying…</> : "Verify & sign in"}
              </button>

              {/* Resend + Back */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 16 }}>
                <button
                  onClick={() => { setStep("email"); setOtp(""); setError(""); }}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "var(--text-muted)" }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ display: "inline-flex", transform: "rotate(180deg)" }}><Icon name="arrow" size={14} /></span> Back</span>
                </button>
                <button
                  onClick={handleResend}
                  disabled={resendSecs > 0}
                  style={{
                    background: "none", border: "none",
                    cursor: resendSecs > 0 ? "not-allowed" : "pointer",
                    fontSize: 13,
                    color: resendSecs > 0 ? "var(--text-muted)" : ACCENT,
                    fontWeight: 600,
                  }}
                >
                  {resendSecs > 0 ? `Resend in ${resendSecs}s` : "Resend code"}
                </button>
              </div>
            </div>
          )}

          {/* ── STEP: success ── */}
          {step === "success" && (
            <div style={{ textAlign: "center", animation: "scaleIn .2s ease both" }}>
              <div style={{
                width: 72, height: 72, borderRadius: "50%",
                background: `linear-gradient(135deg, ${ACCENT}, ${A2})`,
                display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 20px", color: "#fff",
                boxShadow: `0 12px 36px ${ACCENT}40`,
              }}>
                <Icon name="check" size={32} stroke={2.4} />
              </div>
              <h2 style={{ fontSize: 24, fontWeight: 700, color: "var(--text)", letterSpacing: -.5, marginBottom: 8 }}>
                You're in!
              </h2>
              <p style={{ fontSize: 14, color: "var(--text-sub)", lineHeight: 1.65, marginBottom: 28 }}>
                Welcome to Apple Toolkit. All tools are ready.
              </p>
              <button
                onClick={onClose}
                style={{
                  padding: "12px 32px", borderRadius: 12,
                  border: "none", cursor: "pointer",
                  background: `linear-gradient(135deg, ${ACCENT}, ${A2})`,
                  color: "#fff", fontWeight: 700, fontSize: 15,
                }}
              >
                Start using tools →
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
