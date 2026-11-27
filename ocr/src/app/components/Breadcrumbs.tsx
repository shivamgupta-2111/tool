"use client";
// components/Breadcrumbs.tsx
// "Home › Security › Hash Text" - shown at the top of every tool page.
// Styles: globals.css (.bc-*)

import Link from "next/link";
import { usePathname } from "next/navigation";
import { URLS } from "../config";
import { APP_ID } from "./appId";
import { APP_LABELS, TOOL_INDEX, toolIdFor } from "./navTools";

export default function Breadcrumbs() {
  const pathname = usePathname() ?? "/";
  if (APP_ID === "home") return null;

  const appLabel = APP_LABELS[APP_ID];
  const id = toolIdFor(APP_ID, pathname);
  const isLanding = id === APP_ID; // Convertor / Security landing, or a single-tool app
  const page = id && !isLanding ? TOOL_INDEX[id]?.label : null;

  return (
    <nav className="bc" aria-label="Breadcrumb">
      <ol className="bc-list">
        <li className="bc-item">
          <a className="bc-link" href={URLS.home}>Home</a>
        </li>
        <li className="bc-item" aria-hidden="true"><span className="bc-sep">›</span></li>
        <li className="bc-item">
          {page ? (
            <Link className="bc-link" href="/">{appLabel}</Link>
          ) : (
            <span className="bc-current" aria-current="page">{appLabel}</span>
          )}
        </li>
        {page && (
          <>
            <li className="bc-item" aria-hidden="true"><span className="bc-sep">›</span></li>
            <li className="bc-item">
              <span className="bc-current" aria-current="page">{page}</span>
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}
