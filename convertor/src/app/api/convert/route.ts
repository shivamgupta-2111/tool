// app/api/convert/route.ts

import { NextRequest, NextResponse } from "next/server";
import { SERVER } from "../../config";
const API = SERVER.apiUrl;

export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = form.get("file") as File | null;
  const type = form.get("type") as string | null; // audio|video|image|document|data
  const to = form.get("to") as string | null; // target format e.g. "mp3"
  const payload = form.get("payload") as string | null; // JSON string for data convertor (text + from + to)

  // Data convertor (no file needed)
  if (type === "data" && payload) {
    await new Promise((r) => setTimeout(r, 400));
    try {
      const { text, from, to: toFmt } = JSON.parse(payload);
      const result = mockDataConvert(text, from, toFmt);
      return NextResponse.json({ mock: true, result, from, to: toFmt });
    } catch (e: unknown) {
      return NextResponse.json({ error: String(e) }, { status: 400 });
    }
  }

  if (!file || !type || !to)
    return NextResponse.json(
      { error: "file, type and to are required." },
      { status: 400 },
    );

  // Try real backend
  if (API) {
    const up = new FormData();
    up.append("file", file);
    up.append("type", type);
    up.append("to", to);
    try {
      const r = await fetch(`${API}/convert`, {
        method: "POST",
        body: up,
        signal: AbortSignal.timeout(60_000),
      });
      if (r.ok) {
        const blob = await r.blob();
        return new NextResponse(blob, {
          status: 200,
          headers: {
            "Content-Type":
              r.headers.get("content-type") ?? "application/octet-stream",
            "Content-Disposition":
              r.headers.get("content-disposition") ??
              `attachment; filename="output.${to}"`,
          },
        });
      }
    } catch {
      /* fall through to mock */
    }
  }

  // Mock - rename and return
  await new Promise((r) => setTimeout(r, 800));
  // const stem = file.name;

  const stem = file.name.replace(/\.[^.]+$/, "");
  const mime = getMime(to);
  const buf = await file.arrayBuffer();
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `attachment; filename="${stem}.${to}"`,
      "X-Mock-Mode": "true",
    },
  });
}

function getMime(ext: string): string {
  const m: Record<string, string> = {
    mp3: "audio/mpeg",
    wav: "audio/wav",
    aac: "audio/aac",
    m4a: "audio/mp4",
    ogg: "audio/ogg",
    flac: "audio/flac",
    mp4: "video/mp4",
    mov: "video/quicktime",
    avi: "video/x-msvideo",
    webm: "video/webm",
    mkv: "video/x-matroska",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    svg: "image/svg+xml",
    bmp: "image/bmp",
    tiff: "image/tiff",
    ico: "image/x-icon",
    pdf: "application/pdf",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    txt: "text/plain",
    html: "text/html",
    csv: "text/csv",
    rtf: "application/rtf",
    json: "application/json",
    yaml: "application/yaml",
    toml: "application/toml",
    xml: "application/xml",
    md: "text/markdown",
  };
  return m[ext] ?? "application/octet-stream";
}

// ── Data format convertor ─────────────────────────────────────────────────────
function mockDataConvert(text: string, from: string, to: string): string {
  // Simple realistic conversions
  try {
    if (from === "json" && to === "yaml") return jsonToYaml(JSON.parse(text));
    if (from === "yaml" && to === "json")
      return JSON.stringify(yamlToObj(text), null, 2);
    if (from === "json" && to === "toml") return jsonToToml(JSON.parse(text));
    if (from === "json" && to === "xml") return jsonToXml(JSON.parse(text));
    if (from === "xml" && to === "json")
      return JSON.stringify(
        { note: "XML parsed", raw: text.slice(0, 200) },
        null,
        2,
      );
    if (from === "md" && to === "html") return mdToHtml(text);
    if (from === "csv" && to === "json") return csvToJson(text);
    if (from === "json" && to === "csv") return jsonToCsv(JSON.parse(text));
  } catch (e) {
    return `Error: ${e}`;
  }
  return `# Conversion from ${from} → ${to}\n${text}`;
}

function jsonToYaml(obj: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (obj === null) return "null";
  if (typeof obj === "string")
    return obj.includes("\n")
      ? `|\n${pad}  ${obj.replace(/\n/g, `\n${pad}  `)}`
      : obj;
  if (typeof obj !== "object") return String(obj);
  if (Array.isArray(obj))
    return obj.map((v) => `${pad}- ${jsonToYaml(v, indent + 1)}`).join("\n");
  return Object.entries(obj as Record<string, unknown>)
    .map(([k, v]) => {
      if (typeof v === "object" && v !== null && !Array.isArray(v))
        return `${pad}${k}:\n${jsonToYaml(v, indent + 1)}`;
      if (Array.isArray(v)) return `${pad}${k}:\n${jsonToYaml(v, indent + 1)}`;
      return `${pad}${k}: ${jsonToYaml(v, indent)}`;
    })
    .join("\n");
}

function yamlToObj(yaml: string): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const line of yaml.split("\n")) {
    const m = line.match(/^(\w[\w.]*)\s*:\s*(.*)$/);
    if (m) {
      const v = m[2].trim();
      obj[m[1]] =
        v === "true" ? true : v === "false" ? false : isNaN(+v) ? v : +v;
    }
  }
  return obj;
}

function jsonToToml(obj: Record<string, unknown>): string {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "object" && v !== null && !Array.isArray(v)) {
      lines.push(`\n[${k}]`);
      for (const [k2, v2] of Object.entries(v as Record<string, unknown>)) {
        lines.push(`${k2} = ${typeof v2 === "string" ? `"${v2}"` : v2}`);
      }
    } else {
      lines.push(
        `${k} = ${typeof v === "string" ? `"${v}"` : Array.isArray(v) ? JSON.stringify(v) : v}`,
      );
    }
  }
  return lines.join("\n");
}

function jsonToXml(obj: unknown, tag = "root", indent = 0): string {
  const pad = "  ".repeat(indent);
  if (typeof obj !== "object" || obj === null)
    return `${pad}<${tag}>${obj}</${tag}>`;
  if (Array.isArray(obj))
    return obj.map((v) => jsonToXml(v, tag, indent)).join("\n");
  const children = Object.entries(obj as Record<string, unknown>)
    .map(([k, v]) => jsonToXml(v, k, indent + 1))
    .join("\n");
  return `${pad}<${tag}>\n${children}\n${pad}</${tag}>`;
}

function mdToHtml(md: string): string {
  return md
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/^(?!<[h|l|p])(.+)$/gm, "<p>$1</p>");
}

function csvToJson(csv: string): string {
  const lines = csv.trim().split("\n");
  const headers = lines[0].split(",").map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const vals = line.split(",").map((v) => v.trim());
    return Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? ""]));
  });
  return JSON.stringify(rows, null, 2);
}

function jsonToCsv(data: unknown): string {
  const arr = Array.isArray(data) ? data : [data];
  if (!arr.length) return "";
  const headers = Object.keys(arr[0] as object);
  const rows = arr.map((row) =>
    headers
      .map((h) => `"${(row as Record<string, unknown>)[h] ?? ""}"`)
      .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
}
