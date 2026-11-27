"use client";
// components/RelatedTools.tsx
// A row of three related tools, shown above the footer on every tool page.
// Styles: globals.css (.rt-*); the icon tile reuses .nav-ic from the header.

import { usePathname } from "next/navigation";
import { URLS } from "../config";
import { APP_ID } from "./appId";
import { Icon } from "./icons";
import { RELATED, TOOL_INDEX, toolIdFor } from "./navTools";

export default function RelatedTools() {
  const pathname = usePathname() ?? "/";
  const id = toolIdFor(APP_ID, pathname);
  const ids = id ? RELATED[id] : undefined;
  if (!ids) return null;
  const tools = ids.map(k => TOOL_INDEX[k]).filter(Boolean);

  return (
    <section className="rt" aria-labelledby="rt-heading">
      <div className="rt-in">
        <div className="rt-head">
          <div>
            <div className="rt-eyebrow">Keep going</div>
            <h2 id="rt-heading" className="rt-h">Related tools</h2>
          </div>
          <a className="rt-all" href={`${URLS.home.replace(/\/$/, "")}/#tools`}>
            All tools <Icon name="arrow" size={15} />
          </a>
        </div>
        <div className="rt-grid">
          {tools.map(t => (
            <a key={t.label} href={t.href} className="rt-card" style={{ "--t": t.accent } as React.CSSProperties}>
              <span className="nav-ic"><Icon name={t.icon} size={19} /></span>
              <span className="rt-tx">
                <span className="rt-name">{t.label}</span>
                <span className="rt-desc">{t.desc}</span>
              </span>
              <span className="rt-go"><Icon name="arrow" size={16} /></span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
