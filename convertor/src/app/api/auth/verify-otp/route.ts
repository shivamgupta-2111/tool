// src/app/api/auth/verify-otp/route.ts

import { NextRequest, NextResponse } from "next/server";
import { otpStore, nameFromEmail } from "../send-otp/route";

function generateAvatar(name: string): string {
  const parts = name.trim().split(" ");
  return (
    (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")
  ).toUpperCase();
}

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

  // ── MOCK ──────────────────────────────────────────────────────────────────

  const stored = otpStore.get(email);
  if (!stored || stored !== otp) {
    return NextResponse.json(
      { error: "Incorrect code. Try again." },
      { status: 401 },
    );
  }

  otpStore.delete(email); // one-time use
  const name = nameFromEmail(email);
  return NextResponse.json({
    ok: true,
    user: { name, email, avatar: generateAvatar(name) },
  });
  // ── END MOCK ──────────────────────────────────────────────────────────────
}
