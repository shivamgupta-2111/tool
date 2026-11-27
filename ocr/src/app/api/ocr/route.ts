// app/api/ocr/route.ts

import { NextRequest, NextResponse } from "next/server";
import { SERVER } from "../../config";

const API = SERVER.apiUrl;

// ── MOCK TEXT GENERATOR ───────────────────────────────────────────────────────
function mockText(file: File): string {
  const isImg = file.type.startsWith("image/");
  const isPdf = file.type === "application/pdf";
  const isDoc =
    file.type.includes("word") ||
    file.name.endsWith(".docx") ||
    file.name.endsWith(".doc");
  const name = file.name.replace(/\.[^.]+$/, "");

  if (isImg)
    return `[OCR extracted from: ${file.name}]

Invoice #INV-2024-0091
Date: 14 November 2024

Bill To:
Acme Corp Pvt. Ltd.
42 Business Park, Sector 5
Ahmedabad, Gujarat - 380054

Payment due: 30 November 2024
Bank: HDFC Bank | A/C: 5012XXXXXXXX | IFSC: HDFC0001234

Thank you for your business.
Apple Inc. | support@apple.com | +1 (647) 000-0000`;

  if (isPdf)
    return `[OCR extracted from: ${file.name}]

Apple Inc. | Confidential

EXECUTIVE SUMMARY

Revenue for Q4 2026 reached ₹ 48,72,000, representing a 23% increase
year-over-year. CPS (Apple Phone System) subscriptions grew by 41%,
driven by strong B2B adoption in the Canadian market.

KEY HIGHLIGHTS

• Total active users: 12,400 (+18% )
• New enterprise clients onboarded: 7
• Support tickets resolved: 98.4% within SLA
• Infrastructure uptime: 99.97%



Prepared by: Strategy Team | December 2024`;

  if (isDoc)
    return `[OCR extracted from: ${file.name}]

MEETING MINUTES - Apple Product Sync
Date: 12 November 2024 | Time: 11:00 AM IST
Attendees: Shivam (PM/Frontend), Shivang (Backend), Narendra (DevOps), Maulik (QA)

AGENDA

1. Sprint 14 review
2. Reducy v2 launch blockers
3. CPS billing module status
4. Q1 roadmap alignment

DISCUSSION

Sprint 14: 18/20 story points completed. Two tasks (bulk export & PDF merge)
carry over to Sprint 15 due to dependency on backend API changes.

Reducy v2: Frontend complete. QA sign-off pending on mobile viewport.
Target launch: 18 November 2024.

CPS Billing: Narendra confirmed Stripe webhook integration is live in staging.

NEXT STEPS

• Shivam: Fix mobile layout for Reducy before Thursday
• Maulik: Complete by EOD Friday
• Shivang: Deploy billing module to production by Monday

Next meeting: 19 November 2024 - 11:00 AM IST`;

  return `[OCR extracted from: ${file.name}]

${name}

This document has been scanned and processed by Apple OCR.
Text extraction complete.

File size: ${(file.size / 1024).toFixed(1)} KB
File type: ${file.type || "unknown"}
Processed: ${new Date().toISOString()}

`;
}

// ── SIMPLE DOCX BUILDER ───────────────────────────────────────────────────────
// Produces a valid .docx (Office Open XML) without any npm packages.
function buildDocx(text: string, title: string): Uint8Array {
  // Each paragraph in the extracted text becomes a <w:p> element.
  const esc = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const paragraphs = text
    .split("\n")
    .map((line) => {
      const safe = esc(line);
      if (!safe.trim())
        return `<w:p><w:pPr><w:spacing w:after="0"/></w:pPr></w:p>`;
      return `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${safe}</w:t></w:r></w:p>`;
    })
    .join("\n");

  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas"
  xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<w:body>
<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:spacing w:after="200"/></w:pPr>
  <w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t>${esc(title)}</w:t></w:r></w:p>
${paragraphs}
<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>
</w:body></w:document>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const wordRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/><w:basedOn w:val="Normal"/>
    <w:rPr><w:b/><w:color w:val="E8631A"/><w:sz w:val="32"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr>
  </w:style>
</w:styles>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  // Build a minimal ZIP (OOXML is a ZIP)
  const files: [string, string][] = [
    ["[Content_Types].xml", contentTypesXml],
    ["_rels/.rels", relsXml],
    ["word/document.xml", docXml],
    ["word/styles.xml", stylesXml],
    ["word/_rels/document.xml.rels", wordRelsXml],
  ];

  return buildZip(files);
}

// Minimal ZIP builder (DEFLATE-less, stored method only - sufficient for .docx)
function buildZip(entries: [string, string][]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const centralDir: Uint8Array[] = [];
  let offset = 0;

  for (const [name, content] of entries) {
    const nameBytes = enc.encode(name);
    const contentBytes = enc.encode(content);
    const crc = crc32(contentBytes);
    const size = contentBytes.length;

    // Local file header
    const lfh = new DataView(new ArrayBuffer(30 + nameBytes.length));
    lfh.setUint32(0, 0x04034b50, true); // signature
    lfh.setUint16(4, 20, true); // version needed
    lfh.setUint16(6, 0, true); // flags
    lfh.setUint16(8, 0, true); // compression (stored)
    lfh.setUint16(10, 0, true); // mod time
    lfh.setUint16(12, 0, true); // mod date
    lfh.setUint32(14, crc, true);
    lfh.setUint32(18, size, true);
    lfh.setUint32(22, size, true);
    lfh.setUint16(26, nameBytes.length, true);
    lfh.setUint16(28, 0, true); // extra length
    new Uint8Array(lfh.buffer).set(nameBytes, 30);

    const localEntry = new Uint8Array(lfh.buffer);
    parts.push(localEntry, contentBytes);

    // Central directory entry
    const cde = new DataView(new ArrayBuffer(46 + nameBytes.length));
    cde.setUint32(0, 0x02014b50, true);
    cde.setUint16(4, 20, true);
    cde.setUint16(6, 20, true);
    cde.setUint16(8, 0, true);
    cde.setUint16(10, 0, true);
    cde.setUint16(12, 0, true);
    cde.setUint16(14, 0, true);
    cde.setUint32(16, crc, true);
    cde.setUint32(20, size, true);
    cde.setUint32(24, size, true);
    cde.setUint16(28, nameBytes.length, true);
    cde.setUint16(30, 0, true);
    cde.setUint16(32, 0, true);
    cde.setUint16(34, 0, true);
    cde.setUint16(36, 0, true);
    cde.setUint32(38, 0, true);
    cde.setUint32(42, offset, true);
    new Uint8Array(cde.buffer).set(nameBytes, 46);
    centralDir.push(new Uint8Array(cde.buffer));

    offset += localEntry.length + contentBytes.length;
  }

  const cdBytes = concat(centralDir);
  const cdOffset = offset;
  const cdSize = cdBytes.length;

  // End of central directory
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true);
  eocd.setUint16(4, 0, true);
  eocd.setUint16(6, 0, true);
  eocd.setUint16(8, entries.length, true);
  eocd.setUint16(10, entries.length, true);
  eocd.setUint32(12, cdSize, true);
  eocd.setUint32(16, cdOffset, true);
  eocd.setUint16(20, 0, true);

  return concat([...parts, cdBytes, new Uint8Array(eocd.buffer)]);
}

function concat(arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const a of arrays) {
    out.set(a, pos);
    pos += a.length;
  }
  return out;
}

// CRC-32
function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of data) {
    crc ^= b;
    for (let i = 0; i < 8; i++)
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ── ROUTE ─────────────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = form.get("file") as File | null;
  const exportType = form.get("exportType") as string | null; // "json" | "txt" | "docx"

  if (!file || !exportType)
    return NextResponse.json(
      { error: "file and exportType are required." },
      { status: 400 },
    );

  // Try real backend
  if (API) {
    const up = new FormData();
    up.append("file", file);
    up.append("exportType", exportType);
    try {
      const r = await fetch(`${API}/ocr`, {
        method: "POST",
        body: up,
        signal: AbortSignal.timeout(60_000),
      });
      if (r.ok) {
        if (exportType === "json") return NextResponse.json(await r.json());
        const blob = await r.blob();
        return new NextResponse(blob, {
          status: 200,
          headers: {
            "Content-Type":
              r.headers.get("content-type") ?? "application/octet-stream",
            "Content-Disposition":
              r.headers.get("content-disposition") ??
              `attachment; filename="ocr_output.${exportType}"`,
          },
        });
      }
    } catch {
      /* fall through */
    }
  }

  // Mock
  await new Promise((r) => setTimeout(r, 1200));
  const text = mockText(file);
  const stem = file.name.replace(/\.[^.]+$/, "");
  const title = `OCR - ${stem}`;

  if (exportType === "json") {
    return NextResponse.json({
      mock: true,
      text,
      wordCount: text.split(/\s+/).filter(Boolean).length,
      charCount: text.length,
      fileName: file.name,
    });
  }

  if (exportType === "txt") {
    const enc = new TextEncoder();
    const bytes = enc.encode(text);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${stem}_ocr.txt"`,
        "X-Mock-Mode": "true",
      },
    });
  }
  if (exportType === "docx") {
    const bytes = buildDocx(text, title);

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${stem}_ocr.docx"`,
      },
    });
  }

  return NextResponse.json({ error: "Unknown exportType." }, { status: 400 });
}
