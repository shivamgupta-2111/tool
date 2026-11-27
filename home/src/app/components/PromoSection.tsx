"use client";
// ─────────────────────────────────────────────────────────────────────────────
// PromoSection.tsx

// promo.json fields:
//   enabled          → set false to hide this section entirely

// ─────────────────────────────────────────────────────────────────────────────

import { useTheme } from "./theme";
import PROMO from "../data/promo.json";
import { URLS } from "../config";
import { Icon } from "./icons";

// Map of promo.json keys → toolkit URLs 
const TOOL_URLS: Record<string, string> = {
  NEXT_PUBLIC_REDUCY_URL: URLS.reducy,
  NEXT_PUBLIC_OCR_URL: URLS.ocr,
  NEXT_PUBLIC_META_URL: URLS.meta,
  NEXT_PUBLIC_PDF_EDIT_URL: URLS.pdfEdit,
  NEXT_PUBLIC_PDF_SPLIT_URL: URLS.pdfSplit,
  NEXT_PUBLIC_PDF_MERGE_URL: URLS.pdfMerge,
  NEXT_PUBLIC_FORM_BUILDER_URL: URLS.formBuilder,
  NEXT_PUBLIC_DIGITAL_SIGN_URL: URLS.digitalSign,
  NEXT_PUBLIC_CONVERTOR_URL: URLS.convertor,
};

function resolveUrl(raw: string): string {
  return raw;
}

interface Props {
  onLoginClick?: () => void;
}

export default function PromoSection({ onLoginClick }: Props) {
  const { isDark } = useTheme();

  if (!PROMO.enabled) return null;

  const p = PROMO.product;
  const ac = p.accent;
  const ac2 = p.accent2;
  const href = resolveUrl(p.url);

  return (
    <section style={{ padding: "0 24px 96px", borderTop: "1px solid var(--border)" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", paddingTop: 80 }}>

        {/* Section label */}
        <p style={{ fontSize: 11, fontWeight: 700, color: ac, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 24 }}>
          Featured from Apple
        </p>

        {/* Card */}
        <div
          className="promo-grid"
          style={{
            background: isDark
              ? `linear-gradient(135deg, ${ac}10 0%, rgba(13,13,26,0.92) 50%, rgba(120,80,255,0.07) 100%)`
              : `linear-gradient(135deg, ${ac}08 0%, rgba(255,255,255,0.88) 50%, rgba(120,80,255,0.05) 100%)`,
            border: `1px solid ${ac}28`,
            borderRadius: 16,
            position: "relative",
            overflow: "hidden",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            minHeight: 380,
          }}
        >
          {/* ── Orb decorations ── */}
          <div style={{
            position: "absolute", top: -80, right: -80,
            width: 380, height: 380, borderRadius: "50%",
            background: `radial-gradient(circle, ${ac}28 0%, transparent 68%)`,
            pointerEvents: "none",
          }} />
          <div style={{
            position: "absolute", bottom: -60, left: "35%",
            width: 300, height: 300, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(120,80,255,0.13) 0%, transparent 68%)",
            pointerEvents: "none",
          }} />

          {/* ── LEFT: copy ── */}
          <div style={{
            padding: "52px 48px 52px 52px",
            position: "relative", zIndex: 1,
            display: "flex", flexDirection: "column", justifyContent: "center",
          }}>
            {/* Badge row */}
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
              <span style={{ display: "flex", color: ac }}><Icon name="shield" size={22} /></span>
              <span style={{
                fontSize: 11, fontWeight: 700, color: ac,
                background: `${ac}14`, border: `1px solid ${ac}28`,
                borderRadius: 14, padding: "4px 12px",
                letterSpacing: 1, textTransform: "uppercase" as const,
              }}>
                {p.badge}
              </span>
            </div>

            {/* Name */}
            <h2 style={{
              fontSize: "clamp(26px,3.5vw,44px)", fontWeight: 700,
              color: "var(--text)", letterSpacing: -1.5, lineHeight: 1.08, marginBottom: 10,
            }}>
              {p.name}
            </h2>

            {/* Tagline */}
            <div style={{
              fontSize: "clamp(15px,2vw,21px)", fontWeight: 700, marginBottom: 18,
              background: `linear-gradient(135deg, ${ac}, ${ac2})`,
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
            }}>
              {p.tagline}
            </div>

            {/* Description */}
            <p style={{
              fontSize: 14.5, color: "var(--text-sub)", lineHeight: 1.8,
              marginBottom: 32, maxWidth: 440,
            }}>
              {p.description}
            </p>

            {/* CTAs */}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" as const }}>
              <a
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noreferrer" : undefined}
                style={{
                  padding: "12px 24px", borderRadius: 10, border: "none",
                  background: `linear-gradient(135deg, ${ac}, ${ac2})`,
                  color: "#fff", fontWeight: 700, fontSize: 14,
                  textDecoration: "none", display: "inline-block",
                  transition: "opacity .2s, transform .2s",
                  boxShadow: `0 4px 18px ${ac}40`,
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.opacity = ".88";
                  (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.opacity = "1";
                  (e.currentTarget as HTMLElement).style.transform = "none";
                }}
              >
                {p.ctaPrimary}
              </a>

              <a
                href={p.ctaSecondaryHref}
                target={p.ctaSecondaryHref.startsWith("http") ? "_blank" : undefined}
                rel={p.ctaSecondaryHref.startsWith("http") ? "noreferrer" : undefined}
                style={{
                  padding: "11px 20px", borderRadius: 10,
                  border: "1px solid var(--border-strong)",
                  background: "var(--surface)",
                  color: "var(--text-sub)", fontWeight: 600, fontSize: 14,
                  textDecoration: "none", display: "inline-block",
                  transition: "border-color .2s, color .2s",
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = `${ac}55`;
                  (e.currentTarget as HTMLElement).style.color = "var(--text)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)";
                  (e.currentTarget as HTMLElement).style.color = "var(--text-sub)";
                }}
              >
                {p.ctaSecondary}
              </a>
            </div>
          </div>

          {/* ── RIGHT: features + stats ── */}
          <div
            className="promo-right"
            style={{
              padding: "52px 52px 52px 40px",
              position: "relative", zIndex: 1,
              display: "flex", flexDirection: "column", justifyContent: "center", gap: 28,
              borderLeft: "1px solid var(--border)",
            }}
          >
            {/* Feature rows */}
            <div>
              <div style={{
                fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)",
                letterSpacing: 1.2, textTransform: "uppercase" as const, marginBottom: 14,
              }}>
                {p.featuresLabel ?? "Features"}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {p.features.map((f, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "10px 14px", borderRadius: 10,
                      background: isDark ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.72)",
                      border: "1px solid var(--border)",
                      transition: "background .2s",
                    }}
                  >
                    <span style={{ display: "flex", flexShrink: 0, color: ac }}><Icon name={(["lock", "mail", "shield"] as const)[i % 3]} size={18} /></span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", lineHeight: 1.2 }}>{f.label}</div>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2 }}>{f.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats */}
            <div style={{ display: "flex", borderTop: "1px solid var(--border)", paddingTop: 24 }}>
              {p.stats.map((s, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1, textAlign: "center",
                    ...(i < p.stats.length - 1 ? { borderRight: "1px solid var(--border)" } : {}),
                  }}
                >
                  <div style={{ fontSize: 26, fontWeight: 700, color: ac, letterSpacing: -1, lineHeight: 1 }}>{s.value}</div>
                  <div style={{ fontSize: 10.5, color: "var(--text-muted)", textTransform: "uppercase" as const, letterSpacing: .8, marginTop: 5 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Responsive ── */}
          <style>{`
            @media(max-width:768px){
              .promo-grid{grid-template-columns:1fr!important;}
              .promo-right{border-left:none!important;border-top:1px solid var(--border)!important;padding:32px 28px 40px!important;}
            }
          `}</style>
        </div>
      </div>
    </section>
  );
}
