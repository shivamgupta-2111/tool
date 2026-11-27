// app/api/metadata/route.ts

import { NextRequest, NextResponse } from "next/server";
import { SERVER } from "../../config";

const API = SERVER.apiUrl;

// ─── MOCK ANALYZER ────────────────────────────────────────────────────────────
async function mockAnalyze(file: File) {
  const isImg = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");
  const isAudio = file.type.startsWith("audio/");
  const isPdf = file.type === "application/pdf";
  const isDoc =
    file.type.includes("word") ||
    file.name.endsWith(".docx") ||
    file.name.endsWith(".doc");
  const dt = new Date(file.lastModified).toISOString();

  type F = {
    value: string;
    dangerous: boolean;
    strippable: boolean;
    category: string;
  };
  const fields: Record<string, F> = {};

  const add = (
    key: string,
    value: string,
    dangerous: boolean,
    strippable: boolean,
    category: string,
  ) => {
    fields[key] = { value, dangerous, strippable, category };
  };

  // Always present
  add("FileName", file.name, false, false, "File");
  add("FileSize", `${(file.size / 1024).toFixed(1)} KB`, false, false, "File");
  add(
    "FileType",
    file.type || "application/octet-stream",
    false,
    false,
    "File",
  );
  add("LastModified", dt, true, true, "Timestamp");

  if (isImg) {
    add("Make", "Apple", false, true, "Camera");
    add("Model", "iPhone 15 Pro", false, true, "Camera");
    add("Software", "iOS 17.2.1", true, true, "Software");
    add(
      "DateTimeOriginal",
      dt.replace("T", " ").slice(0, 19),
      true,
      true,
      "Timestamp",
    );
    add(
      "DateTimeDigitized",
      dt.replace("T", " ").slice(0, 19),
      true,
      true,
      "Timestamp",
    );
    add("GPSLatitude", "23.0225° N", true, true, "Location");
    add("GPSLongitude", "72.5714° E", true, true, "Location");
    add("GPSAltitude", "54.2 m above sea level", true, true, "Location");
    add("GPSCity", "Ahmedabad", true, true, "Location");
    add("GPSCountry", "India", true, true, "Location");
    add("GPSSpeed", "0 km/h", true, true, "Location");
    add("Orientation", "Horizontal (normal)", false, true, "Image");
    add("XResolution", "72 dpi", false, true, "Image");
    add("YResolution", "72 dpi", false, true, "Image");
    add("ColorSpace", "sRGB", false, true, "Image");
    add("ExifImageWidth", "4032 px", false, false, "Image");
    add("ExifImageHeight", "3024 px", false, false, "Image");
    add("ExposureTime", "1/120 sec", false, true, "Camera");
    add("FNumber", "f/1.8", false, true, "Camera");
    add("ISOSpeedRatings", "125", false, true, "Camera");
    add("FocalLength", "6.86 mm (35mm: 26mm)", false, true, "Camera");
    add("Flash", "No flash", false, true, "Camera");
    add("WhiteBalance", "Auto", false, true, "Camera");
    add("SceneCaptureType", "Standard", false, true, "Camera");
    add("UserComment", "Shared via iCloud Photos", true, true, "Other");
    add("ThumbnailOffset", "0x0700", false, true, "Other");
  }

  if (isAudio) {
    add("Title", file.name.replace(/\.[^.]+$/, ""), false, true, "Tags");
    add("Artist", "Unknown Artist", false, true, "Tags");
    add("Album", "Unknown Album", false, true, "Tags");
    add("Year", "2024", false, true, "Tags");
    add("Genre", "Pop", false, true, "Tags");
    add("Comment", "Created with GarageBand 10.4", true, true, "Tags");
    add("Encoder", "iTunes 12.13.1 / LAME 3.100", true, true, "Software");
    add("ISRC", "AUTO-GENERATED-ISRC", false, true, "Tags");
    add("Copyright", "© 2024", false, true, "Tags");
    add("Duration", "3:42", false, false, "Audio");
    add("Bitrate", "320 kbps", false, false, "Audio");
    add("SampleRate", "44100 Hz", false, false, "Audio");
    add("Channels", "Stereo", false, false, "Audio");
    add("BitsPerSample", "16 bit", false, false, "Audio");
  }

  if (isVideo) {
    add("Encoder", "HandBrake 1.7.2 x264", true, true, "Software");
    add("CreationTime", dt, true, true, "Timestamp");
    add("ModificationTime", new Date().toISOString(), true, true, "Timestamp");
    add("Artist", "iPhone Camera", false, true, "Tags");
    add("Make", "Apple", false, true, "Camera");
    add("Model", "iPhone 15 Pro", false, true, "Camera");
    add("GPSCoordinates", "23.0225° N, 72.5714° E", true, true, "Location");
    add("GPSAltitude", "54.2 m", true, true, "Location");
    add("Duration", "0:32", false, false, "Video");
    add("VideoCodec", "H.264 (AVC)", false, false, "Video");
    add("AudioCodec", "AAC LC", false, false, "Video");
    add("Resolution", "3840×2160 (4K)", false, false, "Video");
    add("FrameRate", "29.97 fps", false, false, "Video");
    add("Bitrate", "45.2 Mbps", false, false, "Video");
    add("ColorProfile", "BT.709", false, true, "Video");
    add("Comment", "Recorded on iPhone", false, true, "Tags");
  }

  if (isPdf) {
    add("Title", file.name.replace(".pdf", ""), false, true, "Document");
    add("Author", "Shivam", true, true, "Document");
    add("Subject", "Business Report Q4 2024", true, true, "Document");
    add("Keywords", "confidential, internal, Q4", true, true, "Document");
    add("Creator", "Microsoft Word 16.0 for Mac", true, true, "Software");
    add("Producer", "macOS 14.2 Quartz PDFContext", true, true, "Software");
    add("CreationDate", dt, true, true, "Timestamp");
    add("ModDate", new Date().toISOString(), true, true, "Timestamp");
    add("Trapped", "False", false, true, "Document");
    add("PDFVersion", "1.7", false, false, "Document");
    add("PageCount", "12", false, false, "Document");
    add("PageSize", "A4 (595×842 pt)", false, false, "Document");
    add("Linearized", "Yes", false, false, "Document");
  }

  if (isDoc) {
    add("Title", file.name.replace(/\.[^.]+$/, ""), false, true, "Document");
    add("Author", "Shivam", true, true, "Document");
    add("LastAuthor", "Shivang", true, true, "Document");
    add("Company", "Apple Inc.", true, true, "Document");
    add("Manager", "", false, true, "Document");
    add("Subject", "Internal Report", true, true, "Document");
    add("Keywords", "draft, internal", true, true, "Document");
    add("Created", dt, true, true, "Timestamp");
    add("Modified", new Date().toISOString(), true, true, "Timestamp");
    add("LastPrinted", dt, true, true, "Timestamp");
    add("RevisionNumber", "14", true, true, "Document");
    add("TotalEditTime", "4h 23m", true, true, "Document");
    add("AppVersion", "16.0 (Microsoft Word for Mac)", true, true, "Software");
    add("Template", "Normal.dotm", false, true, "Document");
    add("WordCount", "3,241", false, false, "Document");
    add("PageCount", "8", false, false, "Document");
    add("CharCount", "18,473", false, false, "Document");
  }

  if (!isImg && !isAudio && !isVideo && !isPdf && !isDoc) {
    add("LastModified", dt, true, true, "Timestamp");
    add("CreatedBy", "Unknown", true, true, "Other");
    add("Software", "Unknown Application", true, true, "Software");
  }

  const dangerCount = Object.values(fields).filter((f) => f.dangerous).length;
  const strippableCount = Object.values(fields).filter(
    (f) => f.strippable,
  ).length;
  return {
    mock: true,
    fileName: file.name,
    fileType: file.type,
    fileSize: file.size,
    fields,
    dangerCount,
    strippableCount,
    totalCount: Object.keys(fields).length,
  };
}

export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const action = form.get("action") as string | null;
  const file = form.get("file") as File | null;
  const fields = form.get("fields") as string | null;

  if (!action || !file)
    return NextResponse.json(
      { error: "action and file are required." },
      { status: 400 },
    );

  if (API) {
    const up = new FormData();
    up.append("file", file);
    up.append("action", action);
    if (fields) up.append("fields", fields);
    try {
      const r = await fetch(`${API}/metadata`, {
        method: "POST",
        body: up,
        signal: AbortSignal.timeout(30_000),
      });
      if (r.ok) {
        if (action === "analyze") return NextResponse.json(await r.json());
        const blob = await r.blob();
        return new NextResponse(blob, {
          status: 200,
          headers: {
            "Content-Type":
              r.headers.get("content-type") ?? "application/octet-stream",
            "Content-Disposition":
              r.headers.get("content-disposition") ??
              `attachment; filename="clean_${file.name}"`,
          },
        });
      }
    } catch {
      /* fall through */
    }
  }

  // Mock
  await new Promise((r) => setTimeout(r, 700));
  if (action === "analyze") return NextResponse.json(await mockAnalyze(file));

  // Strip mock - return file as-is
  await new Promise((r) => setTimeout(r, 300));
  const ext = file.name.split(".").pop() ?? "bin";
  const buf = await file.arrayBuffer();
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${file.name.replace(/\.[^.]+$/, "")}_clean.${ext}"`,
      "X-Mock-Mode": "true",
    },
  });
}
