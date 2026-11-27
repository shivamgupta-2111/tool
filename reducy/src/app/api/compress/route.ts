// app/api/compress/route.ts
//
// POST multipart/form-data
//   file     - the file to compress
//   options  - JSON string, see CompressOptions below
//
// Response: the compressed file as the body, plus headers
//   X-Original-Size   - bytes before
//   X-Compressed-Size - bytes after (an ESTIMATE in mock mode)
//   X-Mock-Mode       - "true" when no real compression server is configured
//
// When SERVER.apiUrl is set, the request is forwarded to `${apiUrl}/compress`
// and its answer is returned as-is. Otherwise this route runs in MOCK mode:
// the file is returned unchanged and the compressed size is only estimated.

import { NextRequest, NextResponse } from "next/server";
import { SERVER } from "../../config";

const API = SERVER.apiUrl;
const MAX_BYTES = 200 * 1024 * 1024; // 200 MB

export type Kind = "image" | "video" | "audio" | "font";
export type Preset = "balanced" | "max" | "whatsapp" | "email";

export interface CompressOptions {
  preset: Preset;
  quality: number; // 10-100
  grayscale?: boolean; // image / video
  maxWidth?: number; // image: 0 = keep
  format?: "keep" | "jpg" | "webp"; // image
  resolution?: 0 | 1080 | 720 | 480; // video: 0 = keep
  removeAudio?: boolean; // video
  bitrate?: number; // audio kbps
  mono?: boolean; // audio
  subset?: boolean; // font: keep Latin characters only
}

function kindOf(file: File): Kind | null {
  const t = file.type;
  const n = file.name.toLowerCase();
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("video/")) return "video";
  if (t.startsWith("audio/")) return "audio";
  if (/\.(ttf|otf|woff2?)$/.test(n) || t.startsWith("font/")) return "font";
  return null;
}

const PRESET_RATIO: Record<Preset, number> = { balanced: 0.45, max: 0.25, whatsapp: 0.32, email: 0.5 };
const MB = 1024 * 1024;

/** Mock estimate of the compressed size - deterministic, roughly realistic. */
function estimate(size: number, kind: Kind, o: CompressOptions): number {
  if (kind === "font") {
    const r = 0.42 * (o.subset ? 0.55 : 1); // TTF/OTF -> WOFF2 is ~40% of the size
    return Math.max(1024, Math.round(size * r));
  }
  let r = PRESET_RATIO[o.preset] ?? 0.45;
  r *= 0.55 + Math.min(100, Math.max(10, o.quality)) / 220;
  if (kind === "image") {
    if (o.maxWidth && o.maxWidth > 0) r *= Math.min(1, (o.maxWidth / 3000) ** 1.4 + 0.15);
    if (o.format === "webp") r *= 0.75;
    if (o.grayscale) r *= 0.82;
  }
  if (kind === "video") {
    const res = o.resolution ?? 0;
    if (res === 720) r *= 0.6;
    if (res === 480) r *= 0.35;
    if (o.removeAudio) r *= 0.9;
    if (o.grayscale) r *= 0.88;
  }
  if (kind === "audio") {
    r = Math.min(0.9, (o.bitrate ?? 128) / 320) * (o.mono ? 0.6 : 1);
  }
  let out = Math.round(size * Math.min(0.95, Math.max(0.05, r)));
  // Presets with a hard size target
  if (o.preset === "whatsapp") out = Math.min(out, kind === "video" ? 15.5 * MB : kind === "image" ? 1 * MB : out);
  if (o.preset === "email") out = Math.min(out, 20 * MB);
  return Math.max(512, Math.min(out, size));
}

function suffixName(name: string, kind: Kind, o: CompressOptions): string {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  let ext = dot > 0 ? name.slice(dot) : "";
  if (kind === "image" && o.format === "jpg") ext = ".jpg";
  if (kind === "image" && o.format === "webp") ext = ".webp";
  if (kind === "font") ext = ".woff2";
  return `${base}-reducy${ext}`;
}

export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "Please choose a file." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Files up to 200 MB are supported." }, { status: 413 });

  const kind = kindOf(file);
  if (!kind) {
    return NextResponse.json({ error: "Reducy works with images, video, audio and font files (TTF, OTF, WOFF)." }, { status: 415 });
  }

  let options: CompressOptions;
  try {
    options = { preset: "balanced", quality: 75, ...JSON.parse((form.get("options") as string) || "{}") };
  } catch {
    return NextResponse.json({ error: "Invalid options." }, { status: 400 });
  }

  const outName = suffixName(file.name, kind, options);
  const disposition = `attachment; filename="${outName.replace(/[^\w.\- ]+/g, "_")}"; filename*=UTF-8''${encodeURIComponent(outName)}`;

  // ── Real server, when configured ──
  if (API) {
    const up = new FormData();
    up.append("file", file);
    up.append("kind", kind);
    up.append("options", JSON.stringify(options));
    try {
      const r = await fetch(`${API}/compress`, { method: "POST", body: up, signal: AbortSignal.timeout(120_000) });
      if (r.ok) {
        const blob = await r.blob();
        return new NextResponse(blob, {
          status: 200,
          headers: {
            "Content-Type": r.headers.get("content-type") ?? file.type ?? "application/octet-stream",
            "Content-Disposition": r.headers.get("content-disposition") ?? disposition,
            "X-Original-Size": String(file.size),
            "X-Compressed-Size": String(blob.size),
            "X-Mock-Mode": "false",
          },
        });
      }
    } catch {
      /* fall through to mock */
    }
  }

  // ── Mock ──
  await new Promise(r => setTimeout(r, 900));
  const bytes = await file.arrayBuffer();
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "Content-Disposition": disposition,
      "X-Original-Size": String(file.size),
      "X-Compressed-Size": String(estimate(file.size, kind, options)),
      "X-Kind": kind,
      "X-Mock-Mode": "true",
    },
  });
}
