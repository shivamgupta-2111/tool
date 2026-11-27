"use client";
// components/FileDropAssist.tsx
// Two upload helpers for every page that has a file drop area:
//   • Paste to upload - Ctrl+V / ⌘V pastes a copied file or screenshot.
//   • Full-page drop  - dragging a file anywhere on the page shows a drop
//                        target; releasing it uploads the file.
// The file is handed to the page's own <input type="file">, so each tool's
// existing upload logic runs unchanged. Styles: globals.css (.fd-*)

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { APP_ID } from "./appId";
import { Icon } from "./icons";
import { TOOL_INDEX, toolIdFor } from "./navTools";

/** The page's upload input (header/footer never contain one). */
function findInput(): HTMLInputElement | null {
  return document.querySelector<HTMLInputElement>('main input[type="file"], .ceph-content input[type="file"]')
    ?? document.querySelector<HTMLInputElement>('input[type="file"]');
}

/** Does the file match the input's accept="" list? */
function accepts(input: HTMLInputElement, file: File): boolean {
  const accept = (input.accept || "").split(",").map(a => a.trim().toLowerCase()).filter(Boolean);
  if (!accept.length) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  return accept.some(a =>
    a === "*/*" ||
    (a.startsWith(".") && name.endsWith(a)) ||
    (a.endsWith("/*") && type.startsWith(a.slice(0, -1))) ||
    a === type,
  );
}

/** Give the file to the page exactly as if the user had picked it. */
function deliver(input: HTMLInputElement, file: File) {
  const dt = new DataTransfer();
  dt.items.add(file);
  input.files = dt.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function isTyping(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "TEXTAREA") return true;
  if (tag === "INPUT") {
    const t = (el as HTMLInputElement).type;
    return !["button", "checkbox", "radio", "range", "file", "submit", "color"].includes(t);
  }
  return (el as HTMLElement).isContentEditable;
}

const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");

/** Pages that take a file upload. Every other page is left alone. */
const UPLOAD_PAGES = new Set(["reducy", "conv-image", "conv-document", "conv-audio", "meta", "ocr", "lock", "pdf-sig", "watermark"]);

export default function FileDropAssist() {
  const pathname = usePathname() ?? "/";
  const [dragging, setDragging] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const id = toolIdFor(APP_ID, pathname);
  const toolName = id ? TOOL_INDEX[id]?.label : undefined;
  const enabled = !!id && UPLOAD_PAGES.has(id);

  useEffect(() => {
    if (!enabled) return;
    const flash = (msg: string) => {
      setNote(msg);
      if (noteTimer.current) clearTimeout(noteTimer.current);
      noteTimer.current = setTimeout(() => setNote(null), 3200);
    };

    const handle = (file: File) => {
      const input = findInput();
      if (!input) { flash("Remove the current file first, then add a new one."); return; }
      if (!accepts(input, file)) { flash(`“${file.name}” isn't a supported file type here.`); return; }
      deliver(input, file);
    };

    // ── Paste ──
    const onPaste = (e: ClipboardEvent) => {
      if (isTyping(document.activeElement)) return;
      const files = Array.from(e.clipboardData?.files ?? []);
      if (!files.length) return;
      e.preventDefault();
      handle(files[0]);
    };

    // ── Full-page drag & drop ──
    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); // stops the browser from opening the file
      const ready = !!findInput();
      if (e.dataTransfer) e.dataTransfer.dropEffect = ready ? "copy" : "none";
      setDragging(ready);
      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setDragging(false), 160);
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation(); // the page-wide target handles it; avoid double uploads
      setDragging(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) handle(file);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDragging(false); };

    document.addEventListener("paste", onPaste);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop, true); // capture: runs before the drop zone's own handler
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("paste", onPaste);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop, true);
      window.removeEventListener("keydown", onKey);
      if (hideTimer.current) clearTimeout(hideTimer.current);
      if (noteTimer.current) clearTimeout(noteTimer.current);
    };
  }, [enabled]);

  return (
    <>
      {dragging && (
        <div className="fd-overlay" aria-hidden="true">
          <div className="fd-box">
            <span className="fd-ic"><Icon name="upload" size={30} stroke={1.6} /></span>
            <span className="fd-title">Drop to upload</span>
            <span className="fd-sub">{toolName ? `Release anywhere to add your file to ${toolName}` : "Release anywhere to add your file"}</span>
          </div>
        </div>
      )}
      <div className="fd-note" role="status" aria-live="polite" data-show={note ? "true" : "false"}>
        {note && <><Icon name="info" size={16} /><span>{note}</span></>}
      </div>
    </>
  );
}

/** "or paste with Ctrl V" - shown inside each drop area. */
export function PasteHint() {
  const [mac, setMac] = useState(false);
  useEffect(() => { setMac(/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)); }, []);
  return (
    <div className="fd-hint">
      or paste with <kbd>{mac ? "⌘" : "Ctrl"}</kbd><kbd>V</kbd>
    </div>
  );
}
