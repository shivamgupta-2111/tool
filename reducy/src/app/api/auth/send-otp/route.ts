// src/app/api/auth/send-otp/route.ts

import { NextRequest, NextResponse } from "next/server";

const otpStore = new Map<string, string>();

function nameFromEmail(email: string): string {
  return email
    .split("@")[0]
    .replace(/[._-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function POST(req: NextRequest) {
  let body: { email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "A valid email is required." },
      { status: 422 },
    );
  }

  // ── MOCK ──────────────────────────────────────────────────────────────────

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(email, otp);
  console.log(`[mock send-otp] ${email} → ${otp}`);

  return NextResponse.json({ ok: true, _devOtp: otp });
  // ── END MOCK ──────────────────────────────────────────────────────────────
}

export { otpStore, nameFromEmail };
