// app/api/auth/verify-otp/route.ts

import { NextRequest, NextResponse } from "next/server";
import { otpStore, nameFromEmail } from "../send-otp/route";

// ── Avatar helper ─────────────────────────────────────────────
function generateAvatar(name: string): string {
  const parts = name.trim().split(" ");
  return (
    (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")
  ).toUpperCase();
}

// ── POST handler ──────────────────────────────────────────────
export async function POST(req: NextRequest) {
  let body: { email?: string; otp?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const otp = (body.otp ?? "").trim();

  if (!email || !otp) {
    return NextResponse.json(
      { error: "email and otp are required." },
      { status: 422 },
    );
  }

  // ── Validate OTP ──────────────────────────────────────────
  const stored = otpStore.get(email);
  if (!stored || stored !== otp) {
    return NextResponse.json(
      { error: "Incorrect code. Try again." },
      { status: 401 },
    );
  }

  otpStore.delete(email); // one-time use

  // ── Build user + simple session token  ────────────
  const name = nameFromEmail(email);
  const user = { name, email, avatar: generateAvatar(name) };
  const token = `apple_${crypto.randomUUID()}`;
  const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days

  return NextResponse.json({ ok: true, user, token, expiresAt });
}
