// src/lib/securityFetch.ts
const HUB_URL = process.env.NEXT_PUBLIC_HUB_URL || "http://localhost:3000";
const SESSION_CACHE_KEY = "apple_hub_token";

// ── Cross-port session fetch ───────────────────────────────────────────────
let _tokenPromise: Promise<string | null> | null = null;

async function fetchHubToken(): Promise<string | null> {
  if (_tokenPromise) return _tokenPromise;

  _tokenPromise = (async () => {
    try {
      const cached = sessionStorage.getItem(SESSION_CACHE_KEY);
      if (cached && cached !== "null") return cached;
    } catch { return null; }

    try {
      const res = await fetch(`${HUB_URL}/api/auth/get-session`, {
        method: "GET",
        credentials: "include",
        headers: { "Accept": "application/json" },
        signal: AbortSignal.timeout(4000),
      });

      if (!res.ok) return null;

      const data = await res.json();
      if (data.valid && data.token) {
        try { sessionStorage.setItem(SESSION_CACHE_KEY, data.token); } catch { }
        return data.token as string;
      }
    } catch { }

    return null;
  })().finally(() => {
    setTimeout(() => { _tokenPromise = null; }, 60_000);
  });

  return _tokenPromise;
}

export function clearHubToken(): void {
  _tokenPromise = null;
  try { sessionStorage.removeItem(SESSION_CACHE_KEY); } catch { }
}

// ── Main fetch wrapper ─────────────────────────────────────────────────────
export async function securityPost(
  fd: FormData,
  timeoutMs = 15000,
  apiPath = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/security`
): Promise<Response> {
  const hubToken = await fetchHubToken();

  const headers: Record<string, string> = {};
  if (hubToken) headers["X-Hub-Session"] = hubToken;

  // Append client device signals so hub logs real device info (not server bot info)
  if (typeof window !== "undefined" && !fd.has("userAgent")) {
    fd.append("userAgent", navigator.userAgent);
    fd.append("screenRes", `${window.screen.width}x${window.screen.height}`);
    fd.append("cores", String(navigator.hardwareConcurrency || 4));
    fd.append("tzOffset", String(new Date().getTimezoneOffset()));
    fd.append("clientTime", String(Date.now()));
  }

  return fetch(apiPath, {
    method: "POST",
    body: fd,
    headers,
    signal: AbortSignal.timeout(timeoutMs),
    credentials: "include",
  });
}
