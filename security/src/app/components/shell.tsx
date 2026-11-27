"use client";
import { useEffect, useRef, useState } from "react";
import Breadcrumbs from "./Breadcrumbs";

/* ─── Apple ────────── */

export function ToolHero({
  eyebrow,
  title,
  sub,
  accent,
  status = "Live · Free",
}: {
  eyebrow: string;
  title: React.ReactNode;
  sub: string;
  accent?: string;
  status?: string;
}) {
  const style = accent
    ? ({
      "--accent": accent,
      "--accent-bg": `${accent}12`,
      "--accent-border": `${accent}4d`,
      "--hero-grad": `${accent}26`,
      "--hero-grad-dark": `${accent}47`,
    } as React.CSSProperties)
    : undefined;
  return (
    <div style={style}>
      <section className="cx-hero">
        <Breadcrumbs />
        <div className="cx-eyebrow">
          <span aria-hidden style={{ width: 22, height: 1, background: "var(--accent)" }} />
          {eyebrow}
          <span aria-hidden style={{ width: 22, height: 1, background: "var(--accent)" }} />
        </div>
        <h1 className="cx-title">{title}</h1>
        <p className="cx-sub">{sub}</p>

      </section>
    </div>
  );
}

export function FaqBlock({
  faqs,
  accent,
  about,
}: {
  faqs: { q: string; a: string }[];
  accent?: string;
  about?: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const style = accent ? ({ "--accent": accent } as React.CSSProperties) : undefined;
  return (
    <section className="ceph-section-faq" style={style}>
      <div className="cx-frame" style={{ background: "transparent" }}>
        <div style={{ maxWidth: 860, margin: "0 auto", padding: "72px 24px 84px" }}>
          <div className="cx-faq-head">FAQ</div>
          <h2 className="cx-faq-title">Common questions{about ? ` about ${about}` : ""}</h2>
          {faqs.map((faq, i) => (
            <div key={i} className="cx-faq-item">
              <button
                className="cx-faq-q"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? null : i)}
              >
                <span className="cx-faq-idx">{String(i + 1).padStart(2, "0")}</span>
                <span className="cx-faq-qt">{faq.q}</span>
                <span className="cx-faq-x">+</span>
              </button>
              {open === i && <p className="cx-faq-a">{faq.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}


/* ─── PwInput - password field with show/hide eye toggle ────── */
export function PwInput({
  value,
  onChange,
  placeholder,
  style,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  style?: React.CSSProperties;
}) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <input
        style={{ ...style, width: "100%", paddingRight: 44 }}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
      <button
        type="button"
        onClick={() => setShow(v => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        title={show ? "Hide password" : "Show password"}
        style={{
          position: "absolute", right: 6, top: "50%", marginTop: -20,
          width: 30, height: 28, minHeight: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "none", border: "none", cursor: "pointer",
          color: show ? "var(--accent)" : "var(--text-muted)",
          padding: 0,
        }}
      >
        {show ? (
          /* eye-off */
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          /* eye */
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}


/* ─── LiveFeed - live-updating mono ticker strip ─────────────── */
export function LiveFeed({
  label = "LIVE",
  lines,
  gen,
  interval = 2200,
  accent,
}: {
  label?: string;
  lines?: string[];
  gen?: () => string | Promise<string>;
  interval?: number;
  accent?: string;
}) {
  const [txt, setTxt] = useState(lines ? lines[0] : "");
  const idx = useRef(0);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        if (gen) {
          const v = await gen();
          if (alive) setTxt(v);
        } else if (lines && lines.length) {
          idx.current = (idx.current + 1) % lines.length;
          if (alive) setTxt(lines[idx.current]);
        }
      } catch { /* ignore */ }
    };
    tick();
    const id = setInterval(tick, interval);
    return () => { alive = false; clearInterval(id); };

  }, []);

  const style = accent ? ({ "--accent": accent } as React.CSSProperties) : undefined;
  return (
    <div className="cx-live" style={style} aria-live="off">
      <span className="cx-live-dot" />
      <span className="cx-live-label">{label}</span>
      <span className="cx-live-txt">{txt}</span>
      <span className="cx-live-cursor" />
    </div>
  );
}


/* ─── HowTo - numbered "how to use" steps ────────────────────── */
export function HowTo({
  steps,
  accent,
  title = "How to use it",
}: {
  steps: { t: string; d: string }[];
  accent?: string;
  title?: string;
}) {
  const style = accent ? ({ "--accent": accent } as React.CSSProperties) : undefined;
  return (
    <section className="ceph-section-alt" style={style}>
      <div style={{ maxWidth: 1040, margin: "0 auto", padding: "72px 24px 80px" }}>
        <div className="cx-faq-head" style={{ textAlign: "center" }}>Guide</div>
        <h2 className="cx-faq-title" style={{ textAlign: "center", marginBottom: 40 }}>{title}</h2>
        <div className="cx-steps">
          {steps.map((s, i) => (
            <div key={i} className="cx-step">
              <div className="cx-step-n">{i + 1}</div>
              <div className="cx-step-t">{s.t}</div>
              <div className="cx-step-d">{s.d}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
