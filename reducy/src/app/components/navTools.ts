// components/navTools.ts
// Single source of truth for tool navigation - used by the Header mega-menu,
// the Footer and the Security tools panel on the home page.

import { URLS } from "../config";
import type { IconName } from "./icons";

export interface NavTool {
  label: string;
  desc: string;
  href: string;
  icon: IconName;
  accent: string;
  tag?: string;
  /** Extra words people might search for (not shown). */
  keywords?: string;
}

export interface NavGroup {
  label: string;
  items: NavTool[];
}

// Security sub-pages live under the Security app. If the Security app runs with
// BASE_PATH=/security, make sure URLS.security in config.ts includes "/security".
const sec = (path: string) => `${URLS.security.replace(/\/$/, "")}/${path}`;

export const SECURITY_GROUPS: NavGroup[] = [
  {
    label: "Generators",
    items: [
      { label: "Token Generator", desc: "Secure random tokens in hex, base64 or base32.", href: sec("token"), keywords: "random secret api key session string", icon: "spark", accent: "#E8631A", tag: "Hex · B64 · B32" },
      { label: "Password Generator", desc: "Strong passwords with a live strength checker.", href: sec("password"), keywords: "pass passphrase strength strong random", icon: "password", accent: "#f59e0b", tag: "+ Checker" },
      { label: "UUID Generator", desc: "UUID v1, v4 or v5 - single or batches of 50.", href: sec("uuid"), keywords: "guid unique id identifier", icon: "id", accent: "#0ea5e9", tag: "v1 · v4 · v5" },
      { label: "ULID Generator", desc: "Sortable, timestamp-prefixed 26-char IDs.", href: sec("ulid"), keywords: "unique id identifier sortable timestamp", icon: "sort", accent: "#14b8a6", tag: "Sortable" },
    ],
  },
  {
    label: "Cryptography",
    items: [
      { label: "Hash Text", desc: "MD5, SHA-1/256/512, SHA-3 and BLAKE2b digests.", href: sec("hash"), keywords: "sha sha256 md5 checksum digest blake", icon: "hash", accent: "#6366f1", tag: "7 algorithms" },
      { label: "HMAC Generator", desc: "Message signatures with SHA-256, SHA-512, SHA-1, MD5.", href: sec("hmac"), keywords: "signature sign mac sha256 webhook", icon: "badge", accent: "#8b5cf6", tag: "4 algorithms" },
      { label: "Encrypt & Decrypt", desc: "AES-256-GCM with PBKDF2 password-derived keys.", href: sec("encrypt"), keywords: "decrypt aes cipher encryption secret", icon: "lock", accent: "#22c55e", tag: "AES-256" },
      { label: "RSA Key Pair", desc: "1024, 2048 or 4096-bit key pairs in PEM format.", href: sec("rsa"), keywords: "key keypair public private pem ssh", icon: "key", accent: "#ec4899", tag: "Up to 4096-bit" },
    ],
  },
  {
    label: "Document security",
    items: [
      { label: "Lock PDF", desc: "Password-protect any PDF with AES-256.", href: sec("lock"), keywords: "protect password pdf encrypt secure", icon: "fileLock", accent: "#ef4444", tag: "AES-256 PDF" },
      { label: "PDF Signature Checker", desc: "Inspect signatures, encryption and PDF metadata.", href: sec("pdf-sig"), keywords: "signature verify certificate pdf", icon: "fileCheck", accent: "#22c55e", tag: "Inspect" },
      { label: "Add Watermark", desc: "Layered text watermarks for PDFs, images and video.", href: sec("watermark"), keywords: "stamp brand logo text overlay pdf image video", icon: "droplet", accent: "#0ea5e9", tag: "Multi-layer" },
    ],
  },
];

export const SECURITY_TOOLS: NavTool[] = SECURITY_GROUPS.flatMap(g => g.items);

// Home page with the Security panel opened (works from any tool app).
export const ALL_SECURITY_URL = `${URLS.home.replace(/\/$/, "")}/#security-tools`;

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Compress & Edit",
    items: [
      { label: "Reducy", desc: "Compress images, video & audio", href: URLS.reducy, icon: "compress", accent: "#E8631A" },
      { label: "PDF Edit", desc: "Rotate, resize, header & footer", href: URLS.pdfEdit, icon: "fileEdit", accent: "#8b5cf6" },
      { label: "PDF Merge", desc: "Combine multiple PDFs", href: URLS.pdfMerge, icon: "merge", accent: "#22c55e" },
      { label: "PDF Split", desc: "Split by page, range or keyword", href: URLS.pdfSplit, icon: "split", accent: "#0ea5e9" },
    ],
  },
  {
    label: "Extract & Convert",
    items: [
      { label: "OCR", desc: "Extract text from images & docs", href: URLS.ocr, icon: "scan", accent: "#22c55e" },
      { label: "Image Convertor", desc: "JPG ↔ PNG ↔ WEBP ↔ SVG", href: `${URLS.convertor}/image`, icon: "image", accent: "#0ea5e9", keywords: "jpg jpeg png webp svg gif bmp tiff ico avif photo picture" },
      { label: "Document Convertor", desc: "PDF ↔ DOCX ↔ XLSX ↔ HTML", href: `${URLS.convertor}/document`, icon: "doc", accent: "#6366f1", keywords: "pdf docx word xlsx excel pptx powerpoint txt html rtf" },
      { label: "Audio & Video Convertor", desc: "MP3 ↔ WAV ↔ MP4 ↔ MOV ↔ WEBM", href: `${URLS.convertor}/audio`, icon: "wave", accent: "#E8631A", keywords: "mp3 wav aac ogg flac m4a mp4 mov avi webm mkv music sound video" },
      { label: "Data Convertor", desc: "JSON ↔ YAML ↔ XML ↔ CSV", href: `${URLS.convertor}/data`, icon: "braces", accent: "#f59e0b", keywords: "json yaml toml xml csv markdown md html print" },
    ],
  },
  {
    label: "Privacy & Forms",
    items: [
      { label: "Meta Remover", desc: "Strip EXIF, GPS & author tags", href: URLS.meta, icon: "eraser", accent: "#ef4444" },
      { label: "Form Builder", desc: "Build & fill PDF forms", href: URLS.formBuilder, icon: "form", accent: "#f59e0b" },
      { label: "Digital Sign", desc: "Sign any document visually", href: URLS.digitalSign, icon: "pen", accent: "#6366f1" },
    ],
  },
];

// ── Page registry: every tool page, used by breadcrumbs and "Related tools" ──
export type AppId = "home" | "convertor" | "meta" | "ocr" | "security" | "reducy";

export const APP_LABELS: Record<Exclude<AppId, "home">, string> = {
  convertor: "Convertor",
  meta: "Meta Remover",
  ocr: "OCR",
  security: "Security",
  reducy: "Reducy",
};

const byLabel = (label: string): NavTool => {
  const all = [...NAV_GROUPS.flatMap(g => g.items), ...SECURITY_TOOLS];
  const t = all.find(x => x.label === label);
  if (!t) throw new Error(`Unknown tool: ${label}`);
  return t;
};

/** Every tool, keyed by a stable id. */
export const TOOL_INDEX: Record<string, NavTool> = {
  reducy: byLabel("Reducy"),
  pdfEdit: byLabel("PDF Edit"),
  pdfMerge: byLabel("PDF Merge"),
  pdfSplit: byLabel("PDF Split"),
  ocr: byLabel("OCR"),
  "conv-image": byLabel("Image Convertor"),
  "conv-document": byLabel("Document Convertor"),
  "conv-audio": byLabel("Audio & Video Convertor"),
  "conv-data": byLabel("Data Convertor"),
  meta: byLabel("Meta Remover"),
  formBuilder: byLabel("Form Builder"),
  digitalSign: byLabel("Digital Sign"),
  convertor: { label: "Convertor", desc: "Audio, image, document & data formats", href: URLS.convertor, icon: "convert", accent: "#0ea5e9" },
  security: { label: "Security", desc: "Tokens, hashes, encryption, RSA & more", href: URLS.security, icon: "shield", accent: "#ef4444" },
  ...Object.fromEntries(SECURITY_TOOLS.map(t => [t.href.split("/").pop() ?? "", t])),
};

/** Which page of which app is this?  e.g. ("security", "/hash") -> "hash" */
export function toolIdFor(app: AppId, pathname: string): string | null {
  const slug = pathname.replace(/\/+$/, "").split("/").pop() ?? "";
  if (app === "home") return null;
  if (app === "meta" || app === "ocr" || app === "reducy") return app;
  if (!slug) return app; // landing page of Convertor / Security
  if (app === "convertor") return TOOL_INDEX[`conv-${slug}`] ? `conv-${slug}` : null;
  return TOOL_INDEX[slug] ? slug : null;
}

/** Three hand-picked related tools for each page. */
export const RELATED: Record<string, [string, string, string]> = {
  // Security
  token: ["password", "uuid", "hmac"],
  password: ["token", "encrypt", "lock"],
  uuid: ["ulid", "token", "hash"],
  ulid: ["uuid", "token", "hash"],
  hash: ["hmac", "encrypt", "token"],
  hmac: ["hash", "rsa", "token"],
  encrypt: ["lock", "rsa", "password"],
  rsa: ["encrypt", "hmac", "token"],
  lock: ["watermark", "pdf-sig", "meta"],
  "pdf-sig": ["lock", "watermark", "meta"],
  watermark: ["lock", "pdf-sig", "meta"],
  security: ["meta", "convertor", "ocr"],
  // Convertor
  "conv-image": ["reducy", "meta", "ocr"],
  "conv-document": ["ocr", "pdfMerge", "pdfEdit"],
  "conv-audio": ["reducy", "conv-image", "conv-data"],
  "conv-data": ["conv-document", "hash", "conv-image"],
  convertor: ["reducy", "ocr", "meta"],
  // Single-tool apps
  reducy: ["conv-image", "meta", "conv-audio"],
  meta: ["watermark", "conv-image", "lock"],
  ocr: ["conv-document", "conv-image", "meta"],
};
