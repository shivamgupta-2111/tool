"use client";
import { useEffect, useRef, useState } from "react";
import Breadcrumbs from "./Breadcrumbs";

/* ─── Apple Design ─── */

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


/* ─── LiveFeed ───── */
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


/* ─── small hover-tooltip popup (e.g. "why can't this be stripped") ── */
export function Tip({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  return (
    <span
      style={{ position: "relative", display: "inline-flex", alignItems: "center" }}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <span style={{ position: "relative", width: 14, height: 14 }}>
        <span style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          fontSize: 9.5,
          fontWeight: 700
        }}>*</span>
      </span>
      {show && (
        <span
          role="tooltip"
          style={{
            position: "absolute",
            top: "calc(100% + 5px)", left: "50%",
            transform: "translateX(-50%)", zIndex: 50,
            minWidth: 220, // Set a minimum width to prevent squishing
            maxWidth: 340, // Prevent it from getting too wide
            padding: "9px 12px", borderRadius: 12,
            background: "var(--modal-bg)", border: "1px solid var(--border-strong)",
            boxShadow: "var(--shadow-md)", fontSize: 11.5, fontWeight: 500,
            color: "var(--text-sub)", lineHeight: 1.5,
            fontFamily: "'Inter',sans-serif", whiteSpace: "normal",
            animation: "fadeUp .15s ease both",
          }}
        >
          {text}
        </span>
      )}
    </span>
  );
}