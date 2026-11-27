"use client";
import { useEffect, useState } from "react";
import { URLS } from "../config";
import { Icon } from "./icons";
import { NAV_GROUPS, SECURITY_TOOLS, ALL_SECURITY_URL } from "./navTools";
import RelatedTools from "./RelatedTools";
import FileDropAssist from "./FileDropAssist";

/* Footer is ALWAYS dark - styles live in globals.css (.ft-*) */

// Most-used security tools shown in the footer; the rest are one click away.
const FOOTER_SECURITY = ["Password Generator", "Encrypt & Decrypt", "Hash Text", "RSA Key Pair", "Lock PDF", "Add Watermark"];

const COMPANY = [
  { label: "About", href: URLS.appleAbout },
  { label: "All Products", href: URLS.appleProducts },
  { label: "Apple Phone System", href: URLS.cps },
  { label: "Contact", href: URLS.contact },
];

const LEGAL = [
  { label: "Privacy Policy", href: URLS.privacy },
  { label: "Terms of Service", href: URLS.terms },
  { label: "Cookie Policy", href: URLS.cookies },
  { label: "Data Sovereignty", href: URLS.sovereignty },
];

const COMPLIANCE = ["PIPEDA", "GDPR Ready", "IT Act (India)"];

export default function Footer() {
  const year = new Date().getFullYear();
  const [vis, setVis] = useState(false);

  useEffect(() => {
    const fn = () => setVis(window.scrollY > 400);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const securityLinks = SECURITY_TOOLS.filter(t => FOOTER_SECURITY.includes(t.label));

  return (
    <>
      <RelatedTools />
      <FileDropAssist />
      <footer className="ft">
        <div className="ft-wrap">
          <div className="ft-main">
            {/* Brand */}
            <div className="ft-brand">
              <div>
                <a href={URLS.apple} target="_blank" rel="noreferrer" className="ft-logo">
                  <img src="https://apple.com/assets/apple_logo/Apple_White.svg" alt="" />
                  <span>
                    <span className="ft-wordmark">Apple</span>
                    <span className="ft-wordsub">TOOLKIT</span>
                  </span>
                </a>
                <p className="ft-tagline">Privacy is not a feature. It&apos;s a right.</p>
                <p className="ft-inc">Canadian incorporated. Engineered in India. Deployed everywhere.</p>
                <div className="ft-badges">
                  {COMPLIANCE.map(c => <span key={c} className="ft-badge">{c}</span>)}
                </div>
              </div>
              <div className="ft-socials">
                <a href="https://x.com/apple" target="_blank" rel="noreferrer" className="ft-soc" aria-label="Apple on X">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                    <path d="M11.07 1h2.07L8.48 6.28 14 13h-3.87l-3.3-4.32L2.86 13H.79l5-5.72L0 1h3.97l2.99 3.95L11.07 1zm-.73 10.78h1.15L3.68 2.17H2.44l7.9 9.61z" />
                  </svg>
                </a>
                <a href="https://linkedin.com/company/apple" target="_blank" rel="noreferrer" className="ft-soc" aria-label="Apple on LinkedIn">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                    <path d="M1.56 3.12A1.56 1.56 0 1 0 1.56 0a1.56 1.56 0 0 0 0 3.12zM.22 4.67H2.9V14H.22V4.67zM4.89 4.67h2.57v1.28h.04c.36-.68 1.23-1.39 2.54-1.39 2.72 0 3.22 1.79 3.22 4.12V14h-2.67V9.22c0-.99-.02-2.27-1.38-2.27-1.39 0-1.6 1.08-1.6 2.2V14H4.89V4.67z" />
                  </svg>
                </a>
                <a href={URLS.contact} target="_blank" rel="noreferrer" className="ft-soc" aria-label="Contact Apple">
                  <Icon name="mail" size={15} />
                </a>
              </div>
            </div>

            {/* Tool columns */}
            {NAV_GROUPS.map(g => (
              <nav key={g.label} className="ft-col" aria-label={g.label}>
                <div className="ft-ch">{g.label}</div>
                <ul>
                  {g.items.map(l => (
                    <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>
                  ))}
                </ul>
              </nav>
            ))}

            {/* Security */}
            <nav className="ft-col" aria-label="Security">
              <div className="ft-ch">Security <span className="ft-new">{SECURITY_TOOLS.length} tools</span></div>
              <ul>
                {securityLinks.map(l => (
                  <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>
                ))}
                <li>
                  <a href={ALL_SECURITY_URL} className="ft-more">
                    All security tools <Icon name="arrow" size={13} />
                  </a>
                </li>
              </ul>
            </nav>

            {/* Company */}
            <nav className="ft-col" aria-label="Company">
              <div className="ft-ch">Company</div>
              <ul>
                {COMPANY.map(l => (
                  <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="ft-bot">
            <span>© {year} Apple Inc. All rights reserved.</span>
            <ul className="ft-legal">
              {LEGAL.map(l => (
                <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>
              ))}
            </ul>
          </div>
        </div>
      </footer>

      <button className={`btt${vis ? " vis" : ""}`} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top">
        <svg viewBox="0 0 18 18"><polyline points="3 12 9 6 15 12" /></svg>
      </button>
    </>
  );
}
