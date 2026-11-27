import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";
import forge from "node-forge";
import sharp from "sharp";
import { encryptPDF } from '@pdfsmaller/pdf-encrypt';
import { spawn } from "child_process";
import ffmpegStatic from "ffmpeg-static";
import fs from "fs";
import os from "os";
import path from "path";


export const runtime = "nodejs";

// ─── Request size limit  ──────────────────
const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB



// ─── Exploit pattern scanner ─────────────

const PRODUCTION_EXPLOIT_PATTERNS = [
  /nc(\.exe)?\s+-(e|c|lvp|lp|p)\s+/i,
  /bash\s+-i\s*>\s*&\s*\/dev\/(tcp|udp)/i,
  /sh\s+-i\s*>\s*&\s*\/dev\/(tcp|udp)/i,
  /kill\s+-[0-9]+\s+[0-9]+/i,
  /pkill\s+-[a-z]+/i,
  /rm\s+-[a-z]*rf\s+\//i,
  /dd\s+if=\/dev\/zero\s+of=\/dev\//i,
  /base64\s+-(d|decode)\s*\|\s*(bash|sh|node|python)/i,
  /eval\s*\(\s*base64_decode\s*\(/i,
  /chmod\s+(\+x|[0-7]{3,4})\s+[a-z0-9_\.\/]+/i,
  /(curl|wget)\s+.*-s.*\s*\|\s*(bash|sh)/i,
  /child_process\s*\.\s*(exec|spawn|fork|execSync)\s*\(/i,
  /process\s*\.\s*(exit|kill)\s*\(/i,
  /sudo\s+([a-z0-9_\.\/]+)\s+-(s|u|i)/i,
  /chsh\s+-s\s+\/bin\/(bash|sh|zsh)/i,
  /DROP\s+(TABLE|DATABASE|VIEW)\s+[a-z0-9_]+/i,
  /UNION\s+ALL\s+SELECT\s+/i,
];

// ─── Tool → tracking label map (all 11 tools covered) ───────────────────────
const TOOL_TRACKING_MAP: Record<string, string> = {
  token: "token-generator-tool",
  hash: "hash-text-tool",
  uuid: "uuid-generator-tool",
  ulid: "ulid-generator-tool",
  encrypt: "encryption-generator",
  decrypt: "decryption-generator",
  hmac: "hmac-generator-tool",
  rsa: "rsa-keygen-tool",
  password: "password-generator& strength checker",
  lock: "pdf-locker-tool",
  pdf_info: "pdf-signature-checker-tool",
  watermark: "watermarker-tool",
};

// ─── CPU/memory-heavy actions get per-IP rate limiting ───────────────────────
const HEAVY_ACTIONS = new Set(["rsa", "lock", "watermark", "pdf_info"]);

// ─── In-memory rate limiter ──────────────────────────────────────────────────
// For multi-instance / serverless production replace with Upstash Redis.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_HEAVY = 20;
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const bucket = rateLimitBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateLimitBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX_HEAVY;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function clampInt(raw: unknown, def: number, min: number, max: number): number {
  const n = parseInt(String(raw ?? def), 10);
  return Number.isNaN(n) ? def : Math.min(Math.max(n, min), max);
}

// ─── CORS headers (mirrors OCR tool — dev only, remove for cross-origin prod) ─
function applyCors(req: NextRequest, res: NextResponse): NextResponse {
  const origin = req.headers.get("origin") || "";
  const allowed = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "http://localhost:3004",
  ];
  if (allowed.includes(origin)) {
    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.set("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    res.headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization, X-API-Secret-Key, X-Requested-With, Accept"
    );
  }
  return res;
}

// ─── Crockford base32 ────────────────────────────────────────────────────────
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

// ─── Token ───────────────────────────────────────────────────────────────────
function genToken(byteLength: number, encoding: "hex" | "base64" | "base32"): string {
  const buf = crypto.randomBytes(byteLength);
  if (encoding === "hex") return buf.toString("hex");
  if (encoding === "base64") return buf.toString("base64url");
  let bits = "";
  for (let i = 0; i < buf.length; i++) bits += buf[i].toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i + 5 <= bits.length; i += 5) out += CROCKFORD[parseInt(bits.slice(i, i + 5), 2)];
  const rem = bits.length % 5;
  if (rem > 0) out += CROCKFORD[parseInt(bits.slice(bits.length - rem).padEnd(5, "0"), 2)];
  return out;
}

// ─── UUID ────────────────────────────────────────────────────────────────────
const DNS_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

function uuidV4() { return crypto.randomUUID(); }

function uuidV1(): string {
  const GREGORIAN_OFFSET = 122192928000000000n;
  const now = BigInt(Date.now()) * 10000n + GREGORIAN_OFFSET;
  const timeLow = (now & 0xffffffffn).toString(16).padStart(8, "0");
  const timeMid = ((now >> 32n) & 0xffffn).toString(16).padStart(4, "0");
  const timeHi = (((now >> 48n) & 0x0fffn) | 0x1000n).toString(16).padStart(4, "0");
  const clockSeq = (crypto.randomBytes(2).readUInt16BE(0) & 0x3fff) | 0x8000;
  const clockSeqHex = clockSeq.toString(16).padStart(4, "0");
  const node = crypto.randomBytes(6).toString("hex");
  return `${timeLow}-${timeMid}-${timeHi}-${clockSeqHex}-${node}`;
}

function uuidV5(name: string, namespace: string = DNS_NAMESPACE): string {
  const nsBytes = Buffer.from(namespace.replace(/-/g, ""), "hex");
  const nameBytes = Buffer.from(name, "utf8");
  const hash = crypto.createHash("sha1").update(Buffer.concat([nsBytes, nameBytes])).digest();
  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// ─── ULID ────────────────────────────────────────────────────────────────────
function encodeBase32(num: bigint, len: number): string {
  let str = "";
  for (let i = len - 1; i >= 0; i--) { str = CROCKFORD[Number(num % 32n)] + str; num /= 32n; }
  return str;
}

function ulid(): string {
  const timeStr = encodeBase32(BigInt(Date.now()), 10);
  const randBytes = crypto.randomBytes(10);
  let randNum = 0n;
  for (const b of randBytes) randNum = (randNum << 8n) | BigInt(b);
  return timeStr + encodeBase32(randNum, 16);
}

// ─── Hash ────────────────────────────────────────────────────────────────────
const HASH_ALG_MAP: Record<string, string> = {
  md5: "md5", sha1: "sha1", sha256: "sha256", sha512: "sha512",
  sha3_256: "sha3-256", sha3_512: "sha3-512", blake2b: "blake2b512",
};

function hashText(text: string, algorithm: string): string {
  return crypto.createHash(HASH_ALG_MAP[algorithm] ?? "sha256").update(text, "utf8").digest("hex");
}

// ─── HMAC ────────────────────────────────────────────────────────────────────
const HMAC_ALG_MAP: Record<string, string> = { sha256: "sha256", sha512: "sha512", sha1: "sha1", md5: "md5" };

function hmacText(message: string, key: string, algorithm: string): string {
  return crypto.createHmac(HMAC_ALG_MAP[algorithm] ?? "sha256", key).update(message, "utf8").digest("hex");
}

// ─── RSA ─────────────────────────────────────────────────────────────────────
function genRsaKeyPair(bits: number) {
  return crypto.generateKeyPairSync("rsa", {
    modulusLength: bits,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
}

// ─── Password ────────────────────────────────────────────────────────────────
function genPassword(len: number, upper: boolean, lower: boolean, digits: boolean, symbols: boolean): string {
  let chars = "";
  if (upper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if (lower) chars += "abcdefghijklmnopqrstuvwxyz";
  if (digits) chars += "0123456789";
  if (symbols) chars += "!@#$%^&*()-_=+[]{}|;:,.<>?";
  if (!chars) chars = "abcdefghijklmnopqrstuvwxyz";
  const max = 256 - (256 % chars.length); // rejection-sampling for uniform distribution
  let pw = "";
  while (pw.length < len) {
    const byte = crypto.randomBytes(1)[0];
    if (byte < max) pw += chars[byte % chars.length];
  }
  return pw;
}

// ─── AES-256-CFB encrypt / decrypt ───────────────────────────────────────────
const ALGO = "aes-256-gcm";
const PBKDF2_ITERATIONS = 210_000;
const SALT_LEN = 16;
const IV_LEN = 12; // 96-bit IV is the GCM-recommended size
const TAG_LEN = 16;
const KEY_LEN = 32;

function deriveKey(password: string, salt: Buffer): Buffer {
  return crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_LEN, "sha256");
}

export function encryptText(text: string, password: string): string {
  const salt = crypto.randomBytes(SALT_LEN);
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, deriveKey(password, salt), iv);
  const enc = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // layout: salt | iv | authTag | ciphertext
  return Buffer.concat([salt, iv, authTag, enc]).toString("base64");
}

export function decryptText(b64: string, password: string): string {
  const data = Buffer.from(b64, "base64");
  if (data.length < SALT_LEN + IV_LEN + TAG_LEN) {
    throw new Error("Invalid ciphertext.");
  }
  const salt = data.subarray(0, SALT_LEN);
  const iv = data.subarray(SALT_LEN, SALT_LEN + IV_LEN);
  const authTag = data.subarray(SALT_LEN + IV_LEN, SALT_LEN + IV_LEN + TAG_LEN);
  const enc = data.subarray(SALT_LEN + IV_LEN + TAG_LEN);

  const decipher = crypto.createDecipheriv(ALGO, deriveKey(password, salt), iv);
  decipher.setAuthTag(authTag);
  try {
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
  } catch {
    // This is the branch that was unreachable before — GCM makes it reachable.
    throw new Error("Wrong password or corrupted ciphertext.");
  }
}

// Add

function decryptTextLegacyCFB(b64: string, password: string): string {
  const OLD_SALT_LEN = 16, OLD_IV_LEN = 16;
  const data = Buffer.from(b64, "base64");
  if (data.length < OLD_SALT_LEN + OLD_IV_LEN) throw new Error("Invalid ciphertext.");
  const salt = data.subarray(0, OLD_SALT_LEN);
  const iv = data.subarray(OLD_SALT_LEN, OLD_SALT_LEN + OLD_IV_LEN);
  const enc = data.subarray(OLD_SALT_LEN + OLD_IV_LEN);
  const key = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_LEN, "sha256");
  const decipher = crypto.createDecipheriv("aes-256-cfb", key, iv);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}
// Added

export function decryptTextWithFallback(b64: string, password: string): string {
  try {
    return decryptText(b64, password);
  } catch (gcmErr) {
    try {
      return decryptTextLegacyCFB(b64, password);
    } catch {
      throw gcmErr; // surface the clean GCM error, not the legacy one
    }
  }
}


// ─── PDF lock via pdf-lib companion (Secure Production Ready) ─────────────────
async function lockPdfBuffer(srcBytes: Buffer, password: string): Promise<Buffer> {
  const pdfDoc = await PDFDocument.load(srcBytes);
  const pdfBytes = await pdfDoc.save();

  const encryptedUint8Array = await encryptPDF(new Uint8Array(pdfBytes), password, {
    ownerPassword: password,
    algorithm: 'AES-256',
    allowPrinting: false,
    allowHighQualityPrint: true,
    allowModifying: false,
    allowCopying: false,
    allowAnnotating: false,
    allowFillingForms: false,
  });

  return Buffer.from(encryptedUint8Array);
}



// ─── PDF signature extraction via node-forge (PKCS#7) ────────────────────────
interface SignatureInfo {
  signerCommonName: string | null;
  signingTime: string | null;
  byteRangeValid: boolean;
}

function extractPdfSignatures(bytes: Buffer): SignatureInfo[] {
  const text = bytes.toString("latin1");
  const sigs: SignatureInfo[] = [];
  const re = /\/Type\s*\/Sig[^>]*?\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\][^>]*?\/Contents\s*<([0-9A-Fa-f]+)>/g;
  let match: RegExpExecArray | null;

  while ((match = re.exec(text)) !== null) {
    const [, br0, br1, br2, br3, contentsHex] = match;
    const br = [Number(br0), Number(br1), Number(br2), Number(br3)];
    const byteRangeValid = br[0] === 0 && br[1] + br[2] <= bytes.length && br[3] >= 0;

    let signerCommonName: string | null = null;
    let signingTime: string | null = null;

    try {
      const der = forge.util.hexToBytes(contentsHex.replace(/\s/g, ""));
      const asn1 = forge.asn1.fromDer(der);
      const p7 = forge.pkcs7.messageFromAsn1(asn1) as forge.pkcs7.PkcsSignedData;
      const cert = p7.certificates?.[0];
      if (cert) { const cn = cert.subject.getField("CN"); signerCommonName = cn ? cn.value : null; }
      const authAttrs = (p7 as any).rawCapture?.authenticatedAttributes;
      if (Array.isArray(authAttrs)) {
        for (const attr of authAttrs) {
          if (attr?.value?.[0]?.value && attr.type === forge.pki.oids.signingTime)
            signingTime = String(attr.value[0].value);
        }
      }
    } catch { /* non-standard PKCS#7 — still count the sig dict */ }

    sigs.push({ signerCommonName, signingTime, byteRangeValid });
  }
  return sigs;
}

// ─────────────────────────────────────────────────────────────────────────────
// Health check
// ─────────────────────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const res = NextResponse.json(
    { status: "ok", timestamp: new Date().toISOString(), service: "security_toolbox_backend" },
    { status: 200 }
  );
  return applyCors(req, res);
}

export async function OPTIONS(req: NextRequest) {
  return applyCors(req, new NextResponse(null, { status: 204 }));
}

// ─────────────────────────────────────────────────────────────────────────────
// Main POST controller
// ─────────────────────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {

  // ── GATE 0: Body size ─────────────────────────────────────────────────────
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return applyCors(req, jsonError("Payload too large (max 50MB).", 413));
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return applyCors(req, jsonError("Invalid form data."));
  }

  const action = String(formData.get("action") ?? "");
  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "127.0.0.1";


  // ── GATE 2: Per-IP rate limit for heavy actions ───────────────────────────
  if (HEAVY_ACTIONS.has(action) && isRateLimited(clientIp)) {
    return applyCors(req, jsonError("Rate limit exceeded for this action. Try again shortly.", 429));
  }

  // ── GATE 3: Auth-hub handshake ───────────────────────────────────────────────

  const HUB_MODE = (process.env.SECURITY_HUB_MODE || "tracking").trim().toLowerCase();
  const authHubUrl = (process.env.INTERNAL_AUTH_HUB_URL || "http://localhost:3000/api/auth/security-check").trim();

  const authHubSecret = (process.env.INTERNAL_HUB_SECRET || process.env.INTERNAL_AUTH_HUB_SECRET || "").trim();

  const cookieHeader = req.headers.get("cookie") || "";
  const cookieMatch = cookieHeader.split("; ").find((r) => r.startsWith("auth_session_token="));
  // X-Hub-Session: cross-port relay token from securityFetch.ts
  const sessionToken =
    cookieMatch?.split("=")[1]?.trim() ||
    req.headers.get("X-Hub-Session")?.trim() || "";
  const activeToolName = TOOL_TRACKING_MAP[action] || "unknown-security-tool";

  // Hub call — always attempted regardless of mode (for tracking/analytics)
  try {
    const hubController = new AbortController();
    const hubTimeout = setTimeout(() => hubController.abort(), 4000);

    const hubRes = await fetch(authHubUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cookie": `auth_session_token=${sessionToken}`,
        "X-Hub-Session": sessionToken,
        "x-forwarded-for": clientIp,
        "X-Internal-Secret": authHubSecret,
      },
      body: JSON.stringify({ toolName: activeToolName, actionTrigger: action }),
      signal: hubController.signal,
    }).finally(() => clearTimeout(hubTimeout));

    const hubBody = await hubRes.json().catch(() => ({ success: false, reason: "Hub returned non-JSON." }));

    if (!hubBody?.success) {
      const reason = hubBody?.reason || "Session not authorized by security hub.";
      if (HUB_MODE === "strict") {
        console.warn(`[security-gate][STRICT] Hub rejected action="${action}" ip="${clientIp}" reason="${reason}"`);
        return applyCors(req, jsonError(`Access Denied: ${reason}`, 403));
      } else {
        // tracking mode — log and continue
        console.warn(`[security-gate][TRACKING] Hub check failed (not blocking) action="${action}" reason="${reason}"`);
      }
    }

  } catch (hubErr: any) {
    if (HUB_MODE === "strict") {
      console.error("[security-gate][STRICT] Auth hub unreachable:", hubErr?.message);
      return applyCors(req, jsonError("Service temporarily unavailable — auth hub unreachable.", 503));
    } else {
      // tracking mode — hub down does not block the request
      console.warn("[security-gate][TRACKING] Auth hub unreachable (not blocking):", hubErr?.message);
    }
  }

  // ── GATE 4: File exploit scanner ─────────────────────────────────────────
  const filePayload = formData.get("file");
  if (filePayload instanceof Blob) {
    try {
      const bufSample = Buffer.from(await filePayload.arrayBuffer());
      const textSample = bufSample.toString("utf-8", 0, Math.min(bufSample.length, 64000));
      const hasExploit = PRODUCTION_EXPLOIT_PATTERNS.some((p) => p.test(textSample));
      if (hasExploit) {
        return applyCors(req, jsonError("Threat pattern detected in uploaded file.", 400));
      }
    } catch (e) {
      console.error("Payload inspection error:", e);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 11-tool dispatcher
  // ─────────────────────────────────────────────────────────────────────────
  try {
    switch (action) {

      // 1. Token Generator ────────────────────────────────────────────────────
      case "token": {
        const length = clampInt(formData.get("length"), 32, 8, 128);
        const encoding = String(formData.get("encoding") ?? "hex") as "hex" | "base64" | "base32";
        return applyCors(req, NextResponse.json({ token: genToken(length, encoding) }));
      }

      // 2. Hash Text ──────────────────────────────────────────────────────────
      case "hash": {
        const text = String(formData.get("text") ?? "");
        const algorithm = String(formData.get("algorithm") ?? "sha256");
        if (!text.trim()) return applyCors(req, jsonError("Text is required."));
        const hash = hashText(text, algorithm);
        return applyCors(req, NextResponse.json({ hash, algorithm, length: hash.length }));
      }

      // 3. UUID Generator ─────────────────────────────────────────────────────
      case "uuid": {
        const version = String(formData.get("version") ?? "4");
        const count = clampInt(formData.get("count"), 5, 1, 50);
        const uuids: string[] = [];
        for (let i = 0; i < count; i++) {
          if (version === "1") uuids.push(uuidV1());
          else if (version === "5") uuids.push(uuidV5(crypto.randomUUID()));
          else uuids.push(uuidV4());
        }
        return applyCors(req, NextResponse.json({ uuids }));
      }

      // 4. ULID Generator ─────────────────────────────────────────────────────
      case "ulid": {
        const count = clampInt(formData.get("count"), 5, 1, 50);
        return applyCors(req, NextResponse.json({ ulids: Array.from({ length: count }, ulid) }));
      }

      // 5. Encrypt ────────────────────────────────────────────────────────────
      case "encrypt": {
        const text = String(formData.get("text") ?? "");
        const password = String(formData.get("password") ?? "");
        if (!text.trim() || !password.trim())
          return applyCors(req, jsonError("Text and password are required."));
        return applyCors(req, NextResponse.json({ ciphertext: encryptText(text, password), mock: false }));
      }

      // 6. Decrypt ────────────────────────────────────────────────────────────
      case "decrypt": {
        const ciphertext = String(formData.get("ciphertext") ?? "");
        const password = String(formData.get("password") ?? "");
        if (!ciphertext.trim() || !password.trim())
          return applyCors(req, jsonError("Ciphertext and password are required."));
        try {
          return applyCors(req, NextResponse.json({ plaintext: decryptText(ciphertext, password), mock: false }));
        } catch {
          return applyCors(req, jsonError("Decryption failed — wrong password or corrupted ciphertext."));
        }
      }

      // 7. HMAC Generator ─────────────────────────────────────────────────────
      case "hmac": {
        const message = String(formData.get("message") ?? "");
        const key = String(formData.get("key") ?? "");
        const algorithm = String(formData.get("algorithm") ?? "sha256");
        if (!message.trim() || !key.trim())
          return applyCors(req, jsonError("Message and key are required."));
        return applyCors(req, NextResponse.json({ hmac: hmacText(message, key, algorithm), mock: false }));
      }

      // 8. RSA Key Pair Generator ─────────────────────────────────────────────
      case "rsa": {
        const bits = clampInt(formData.get("bits"), 2048, 1024, 4096);
        const { publicKey, privateKey } = genRsaKeyPair(bits);
        return applyCors(req, NextResponse.json({ public_key: publicKey, private_key: privateKey, bits, mock: false }));
      }

      // 9. Password Generator ─────────────────────────────────────────────────
      case "password": {
        const length = clampInt(formData.get("length"), 20, 8, 64);
        const upper = String(formData.get("uppercase") ?? "true") === "true";
        const lower = String(formData.get("lowercase") ?? "true") === "true";
        const digits = String(formData.get("digits") ?? "true") === "true";
        const symbols = String(formData.get("symbols") ?? "true") === "true";
        return applyCors(req, NextResponse.json({ password: genPassword(length, upper, lower, digits, symbols) }));
      }

      // 10. Lock Document ─────────────────────────────────────────────────────
      case "lock": {

        const file = filePayload || formData.get("file");
        const password = String(formData.get("password") ?? "");

        if (!(file instanceof Blob)) return applyCors(req, jsonError("File is required."));
        if (!password.trim()) return applyCors(req, jsonError("Password is required."));
        if ((file as any).type && (file as any).type !== "application/pdf")
          return applyCors(req, jsonError("Only PDF files are supported."));

        let lockedBytes: Buffer;

        try {
          const srcBytes = Buffer.from(await file.arrayBuffer());
          lockedBytes = await lockPdfBuffer(srcBytes, password);
        } catch (err) {
          console.error("PDF lock error:", err);
          return applyCors(req, jsonError("Failed to lock PDF — file may be corrupted or already encrypted.", 500));
        }

        return applyCors(req, new NextResponse(new Uint8Array(lockedBytes), {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": 'attachment; filename="locked.pdf"',
          },
        }));
      }

      // 11a. PDF Signature / Info Checker ─────────────────────────────────────
      case "pdf_info": {
        const file = formData.get("file");
        if (!(file instanceof Blob)) return applyCors(req, jsonError("File is required."));
        const bytes = Buffer.from(await file.arrayBuffer());

        let pages = 0, encrypted = false, author = "", creator = "", created = "";
        try {
          const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
          pages = doc.getPageCount();
          encrypted = doc.isEncrypted;
          author = doc.getAuthor() ?? "";
          creator = doc.getCreator() ?? "";
          const dt = doc.getCreationDate();
          created = dt ? dt.toISOString() : "";
        } catch {
          return applyCors(req, jsonError("Could not parse PDF file."));
        }

        const sigs = extractPdfSignatures(bytes);
        const validSigs = sigs.filter((s) => s.byteRangeValid);

        return applyCors(req, NextResponse.json({
          pages, encrypted,
          signed: sigs.length > 0,
          sig_count: sigs.length,
          sig_valid_structure_count: validSigs.length,
          signers: sigs.map((s) => s.signerCommonName).filter(Boolean),
          author, creator, created,
          mock: false,
        }));
      }

      // 11b. Add Watermark ────────────────────────────────────────────────────
      case "watermark": {
        const file = formData.get("file");
        const watermarksRaw = String(formData.get("watermarks") ?? "[]");
        if (!(file instanceof Blob)) return applyCors(req, jsonError("File is required."));

        let watermarks: Array<{
          text: string; color: string; opacity: number; font_size: number;
          angle: number; x: number; y: number; tiled: boolean;
        }>;
        try { watermarks = JSON.parse(watermarksRaw); }
        catch { return applyCors(req, jsonError("Invalid watermarks payload.")); }

        const mimeType = (file as any).type || "";
        const fileName = String((file as any).name || "");
        const isPdf = mimeType === "application/pdf" || fileName.toLowerCase().endsWith(".pdf");
        const VIDEO_EXTENSIONS = new Set(["mp4", "mov", "avi", "webm", "mkv", "m4v"]);

        function isVideoFile(fileName: string, mimeType: string): boolean {
          if (mimeType?.startsWith("video/")) return true;
          const ext = fileName.split(".").pop()?.toLowerCase() || "";
          return VIDEO_EXTENSIONS.has(ext);
        }

        function escapeDrawtext(text: string): string {
          return text
            .replace(/\\/g, "\\\\")
            .replace(/:/g, "\\:")
            .replace(/'/g, "\\'")
            .replace(/,/g, "\\,")
            .replace(/\[/g, "\\[")
            .replace(/\]/g, "\\]");
        }

        function hexToFFColor(hex: string): string {
          const h = (hex || "#ef4444").replace("#", "");
          return `0x${h}`;
        }

        interface WatermarkSpec {
          text: string; color: string; opacity: number; font_size: number;
          x: number; y: number; tiled: boolean;
        }
        function buildDrawtextFilters(watermarks: WatermarkSpec[]): string {
          const filters: string[] = [];

          for (const wm of watermarks) {
            if (!wm.text?.trim()) continue;
            const text = escapeDrawtext(wm.text);
            const color = hexToFFColor(wm.color);
            const opacity = Math.min(Math.max(wm.opacity ?? 0.15, 0), 1);
            const fontSize = Math.min(Math.max(wm.font_size || 48, 8), 300);

            if (wm.tiled) {
              const step = fontSize * 3;
              filters.push(
                `drawtext=text='${text}':fontcolor=${color}@${opacity}:fontsize=${fontSize}:` +
                `x=mod(t*20\\,w+${step})-${step}/2:y=mod(t*15\\,h+${step})-${step}/2`
              );
            } else {
              const xExpr = `(w*${(wm.x ?? 50) / 100})-text_w/2`;
              const yExpr = `(h*${(wm.y ?? 50) / 100})-text_h/2`;
              filters.push(`drawtext=text='${text}':fontcolor=${color}@${opacity}:fontsize=${fontSize}:x=${xExpr}:y=${yExpr}`);
            }
          }

          return filters.join(",");
        }
        const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100MB — watermarking is heavier than a straight remux
        const WATERMARK_TIMEOUT_MS = 5 * 60 * 1000;
        async function watermarkVideo(srcBuffer: Buffer, watermarks: WatermarkSpec[]): Promise<Buffer> {
          if (!ffmpegStatic) throw new Error("Video watermarking engine is not available on this server.");
          if (srcBuffer.length > MAX_VIDEO_BYTES) throw new Error("Video too large to watermark (max 100MB).");

          const filterStr = buildDrawtextFilters(watermarks);
          if (!filterStr) throw new Error("No valid watermark text provided.");

          const id = crypto.randomUUID();
          const inputPath = path.join(os.tmpdir(), `wm_in_${id}.mp4`);
          const outputPath = path.join(os.tmpdir(), `wm_out_${id}.mp4`);
          fs.writeFileSync(inputPath, srcBuffer);

          try {
            await new Promise<void>((resolve, reject) => {
              const args = [
                "-i", inputPath,
                "-vf", filterStr,
                "-codec:a", "copy",
                "-preset", "fast",
                "-crf", "23",
                "-y",
                outputPath,
              ];
              const proc = spawn(ffmpegStatic as string, args, { stdio: ["ignore", "ignore", "pipe"] });
              const stderrChunks: Buffer[] = [];
              proc.stderr?.on("data", (c) => stderrChunks.push(c));

              const killTimer = setTimeout(() => {
                proc.kill("SIGKILL");
                reject(new Error("Watermarking timed out (5 min limit)."));
              }, WATERMARK_TIMEOUT_MS);

              proc.on("error", (err) => { clearTimeout(killTimer); reject(err); });
              proc.on("close", (code) => {
                clearTimeout(killTimer);
                if (code !== 0) {
                  const msg = Buffer.concat(stderrChunks).toString("utf-8").slice(-400);
                  reject(new Error(`Video watermarking failed: ${msg}`));
                } else {
                  resolve();
                }
              });
            });

            return fs.readFileSync(outputPath);
          } finally {
            try { fs.unlinkSync(inputPath); } catch { }
            try { fs.unlinkSync(outputPath); } catch { }
          }
        }

        // ── PDF watermark (pdf-lib) ─────────────────────────────────────────
        if (isPdf) {
          const bytes = Buffer.from(await file.arrayBuffer());
          const doc = await PDFDocument.load(bytes);
          const font = await doc.embedFont(StandardFonts.HelveticaBold);
          const pages = doc.getPages();

          const hexToRgb = (hex: string) => {
            const h = hex.replace("#", "");
            return rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
          };

          for (const page of pages) {
            const { width, height } = page.getSize();
            for (const wm of watermarks) {
              if (!wm.text?.trim()) continue;
              const color = hexToRgb(wm.color || "#ef4444");
              const fontSize = wm.font_size || 48;
              const opacity = wm.opacity ?? 0.15;
              const angle = wm.angle || 0;
              if (wm.tiled) {
                const step = fontSize * 2.5;
                for (let tx = 0; tx < width + step; tx += step)
                  for (let ty = 0; ty < height + step; ty += step)
                    page.drawText(wm.text, { x: tx, y: ty, size: fontSize, font, color, opacity, rotate: degrees(angle) });
              } else {
                const px = ((wm.x ?? 50) / 100) * width;
                const py = height - ((wm.y ?? 50) / 100) * height;
                page.drawText(wm.text, { x: px, y: py, size: fontSize, font, color, opacity, rotate: degrees(angle) });
              }
            }
          }
          const outBytes = await doc.save();
          return applyCors(req, new NextResponse(new Uint8Array(outBytes), {
            status: 200,
            headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="watermarked.pdf"` },
          }));
        }
        const isVideo = isVideoFile(fileName, mimeType);
        if (isVideo) {
          const srcBuffer = Buffer.from(await file.arrayBuffer());
          try {
            const outBuffer = await watermarkVideo(srcBuffer, watermarks);
            return applyCors(req, new NextResponse(new Uint8Array(outBuffer), {
              status: 200,
              headers: {
                "Content-Type": "video/mp4",
                "Content-Disposition": `attachment; filename="watermarked.mp4"`,
              },
            }));
          } catch (err: any) {
            console.error("Video watermark error:", err.message);
            return applyCors(req, jsonError(err.message || "Failed to watermark video.", 500));
          }
        }

        // ── Image watermark (sharp + SVG composite) ─────────────────────────
        const srcBuffer = Buffer.from(await file.arrayBuffer());
        const image = sharp(srcBuffer);
        const meta = await image.metadata();
        const width = meta.width ?? 800;
        const height = meta.height ?? 1100;

        const svgLayers = watermarks.filter((wm) => wm.text?.trim()).map((wm) => {
          const fontSize = wm.font_size || 48;
          const opacity = wm.opacity ?? 0.15;
          const angle = wm.angle || 0;
          const color = wm.color || "#ef4444";
          const escaped = wm.text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
          if (wm.tiled) {
            const step = fontSize * 2.5;
            const tiles: string[] = [];
            for (let tx = -step; tx < width + step; tx += step)
              for (let ty = -step; ty < height + step; ty += step)
                tiles.push(`<text x="${tx}" y="${ty}" transform="rotate(${angle} ${tx} ${ty})" font-family="sans-serif" font-weight="bold" font-size="${fontSize}" fill="${color}" fill-opacity="${opacity}" text-anchor="middle">${escaped}</text>`);
            return tiles.join("");
          }
          const px = ((wm.x ?? 50) / 100) * width;
          const py = ((wm.y ?? 50) / 100) * height;
          return `<text x="${px}" y="${py}" transform="rotate(${angle} ${px} ${py})" font-family="sans-serif" font-weight="bold" font-size="${fontSize}" fill="${color}" fill-opacity="${opacity}" text-anchor="middle">${escaped}</text>`;
        }).join("");

        const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${svgLayers}</svg>`;

        const SUPPORTED_OUTPUT_FORMATS = ["jpeg", "png", "webp", "gif", "tiff", "avif"] as const;
        type OutputFormat = (typeof SUPPORTED_OUTPUT_FORMATS)[number];
        const outputFormat: OutputFormat = SUPPORTED_OUTPUT_FORMATS.includes(meta.format as OutputFormat)
          ? (meta.format as OutputFormat) : "png";

        const outBuffer = await image
          .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
          .toFormat(outputFormat)
          .toBuffer();

        return applyCors(req, new NextResponse(new Uint8Array(outBuffer), {
          status: 200,
          headers: {
            "Content-Type": `image/${outputFormat}`,
            "Content-Disposition": `attachment; filename="watermarked.${outputFormat}"`,
          },
        }));
      }

      default:
        return applyCors(req, jsonError(`Unknown action: "${action}".`, 400));
    }

  } catch (err) {
    console.error(`/api/security [${action}] error:`, err);
    return applyCors(req, jsonError("Internal error processing request.", 500));
  }
}
