"use client";
// components/ToolSearch.tsx
// Reusable tool search: a search box, a matcher and a match highlighter.
// Styles live in globals.css (.ts-*).

import { Fragment, useEffect, useRef } from "react";
import { Icon } from "./icons";

// ── Matching ────────────────────────────────────────────────────────────────
// Lower-case and strip accents.
function basic(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// For matching: also treat "converter"/"convertor" as the same word.
export function norm(s: string): string {
  return basic(s).replace(/convert(er|or)s?/g, "convert");
}

export function terms(query: string): string[] {
  return norm(query).split(/[\s,]+/).filter(Boolean);
}

/**
 * Scores how well `fields` match `query`. 0 = no match.
 * Every search word must appear somewhere; hits in the first field (the
 * tool name) score higher, and a name that starts with the query scores highest.
 */
export function score(query: string, fields: (string | undefined)[]): number {
  const ts = terms(query);
  if (!ts.length) return 1;
  const name = norm(fields[0] ?? "");
  const rest = norm(fields.slice(1).filter(Boolean).join(" "));
  let total = 0;
  for (const t of ts) {
    if (name.includes(t)) total += name.startsWith(t) || name.includes(` ${t}`) ? 4 : 3;
    else if (rest.includes(t)) total += 1;
    else return 0;
  }
  return total;
}

// ── Highlight matched words ────────────────────────────────────────────────
export function Highlight({ text, query }: { text: string; query: string }) {
  const ts = basic(query).split(/[\s,]+/).filter(Boolean);
  if (!ts.length) return <>{text}</>;
  const n = basic(text);
  if (n.length !== text.length) return <>{text}</>; // index mapping must line up
  const marks = new Array(text.length).fill(false);
  for (const t of ts) {
    let i = n.indexOf(t);
    while (i !== -1) { for (let k = i; k < i + t.length; k++) marks[k] = true; i = n.indexOf(t, i + t.length); }
  }
  const out: React.ReactNode[] = [];
  let i = 0;
  while (i < text.length) {
    const on = marks[i];
    let j = i;
    while (j < text.length && marks[j] === on) j++;
    const chunk = text.slice(i, j);
    out.push(on ? <mark key={i} className="ts-hl">{chunk}</mark> : <Fragment key={i}>{chunk}</Fragment>);
    i = j;
  }
  return <>{out}</>;
}

// ── Search box ─────────────────────────────────────────────────────────────
interface SearchBoxProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Shown under the box, e.g. "4 of 26 tools". */
  status?: string;
  /** Called on Enter - typically opens the first result. */
  onEnter?: () => void;
  accent?: string;
  className?: string;
}

export function SearchBox({ value, onChange, placeholder = "Search tools…", status, onEnter, accent, className }: SearchBoxProps) {
  const ref = useRef<HTMLInputElement>(null);

  // Press "/" anywhere to jump to the search box
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      ref.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`ts${className ? ` ${className}` : ""}`} style={accent ? ({ "--t": accent } as React.CSSProperties) : undefined}>
      <div className="ts-box">
        <span className="ts-ic"><Icon name="search" size={18} /></span>
        <input
          ref={ref}
          type="search"
          className="ts-input"
          value={value}
          placeholder={placeholder}
          aria-label="Search tools"
          autoComplete="off"
          spellCheck={false}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Escape") { onChange(""); }
            if (e.key === "Enter" && onEnter) { e.preventDefault(); onEnter(); }
          }}
        />
        {value ? (
          <button type="button" className="ts-clear" aria-label="Clear search" onClick={() => { onChange(""); ref.current?.focus(); }}>
            <Icon name="close" size={14} stroke={2.2} />
          </button>
        ) : (
          <kbd className="ts-kbd" aria-hidden="true">/</kbd>
        )}
      </div>
      <div className="ts-status" aria-live="polite">{status ?? ""}</div>
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────
export function NoResults({ query, suggestions, onPick }: { query: string; suggestions: string[]; onPick: (s: string) => void }) {
  return (
    <div className="ts-empty">
      <span className="ts-empty-ic"><Icon name="search" size={22} /></span>
      <div className="ts-empty-t">No tools match “{query}”</div>
      <div className="ts-empty-d">Check the spelling or try one of these:</div>
      <div className="ts-sugg">
        {suggestions.map(s => (
          <button key={s} type="button" onClick={() => onPick(s)}>{s}</button>
        ))}
      </div>
    </div>
  );
}
