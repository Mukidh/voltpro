import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

const EMAIL_RE = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const PHONE_RE = /^[+]?[\d\s()/.-]{8,20}$/;
const ALLOWED_SUBJECTS = new Set([
  "Lakossági villanyszerelés",
  "Irodai / üzleti rendszer",
  "Okosotthon",
  "Ipari kivitelezés",
  "EV töltő",
  "Hibakeresés / karbantartás",
  "Egyéb",
]);
const PRODUCTION_ORIGINS = [
  "https://mukidh.github.io",
  "https://voltpro-ivory.vercel.app",
];
const LOCAL_ORIGINS = [
  "http://127.0.0.1:4173",
  "http://localhost:4173",
  "http://127.0.0.1:4179",
  "http://localhost:4179",
];
const TOKEN_TTL_MS = 30 * 60 * 1000;
const TOKEN_MIN_AGE_MS = 1500;
const DELIVERY_ERROR =
  "Az üzenetet nem sikerült elküldeni. Hívjon minket: +36 70 567 0878 vagy +36 30 579 9361.";
const TOKEN_ERROR = "Az űrlap érvényessége lejárt. Töltse újra az oldalt, és próbálja meg újra.";
const ORIGIN_ERROR = "A kérés originje nem engedélyezett.";
const SUCCESS_MESSAGE = "Köszönjük. Az üzenet elment, hamarosan jelentkezünk.";
const SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
};

const recentByIp = new Map();
const coarseByIp = new Map();
const recentByEmail = new Map();
let pruneCounter = 0;
let processLocalSecret = "";

function clean(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();
}

function headerSafe(value) {
  return clean(value).replace(/[\r\n]+/g, " ").slice(0, 200);
}

function escapeHtml(value) {
  return clean(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function requestOrigin(headers = {}) {
  return String(headers.origin || headers.Origin || "");
}

function json(status, body, extraHeaders = {}, origin = "") {
  return {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  };
}

function isEmail(value) {
  return typeof value === "string" && value.length <= 254 && EMAIL_RE.test(value) && !/[\s<>]/.test(value);
}

function extraAllowedOrigins() {
  return (process.env.CONTACT_ALLOWED_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item) => item !== "*");
}

function allowedOrigins() {
  const local = process.env.VERCEL === "1" ? [] : LOCAL_ORIGINS;
  return new Set([...PRODUCTION_ORIGINS, ...local, ...extraAllowedOrigins()]);
}

export function corsHeaders(origin) {
  const headers = {
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "600",
    ...SECURITY_HEADERS,
  };
  if (origin && allowedOrigins().has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function tokenSecret() {
  const dedicated = clean(process.env.CONTACT_TOKEN_SECRET);
  if (dedicated) return dedicated;
  const resend = clean(process.env.RESEND_API_KEY);
  if (resend) return resend;
  if (!processLocalSecret) processLocalSecret = randomBytes(32).toString("hex");
  return processLocalSecret;
}

function b64urlJson(value) {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

export function issueContactToken(now = Date.now()) {
  const iat = Number.isFinite(now) ? now : Date.now();
  const payload = {
    iat,
    exp: iat + TOKEN_TTL_MS,
    n: randomBytes(16).toString("hex"),
  };
  const payloadPart = b64urlJson(payload);
  const sig = createHmac("sha256", tokenSecret()).update(payloadPart).digest("base64url");
  return `${payloadPart}.${sig}`;
}

function verifyContactToken(token, now = Date.now()) {
  if (typeof token !== "string" || !token) return { ok: false, reason: "missing" };
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: "tampered" };

  let expected;
  let given;
  try {
    expected = createHmac("sha256", tokenSecret()).update(parts[0]).digest();
    given = Buffer.from(parts[1], "base64url");
  } catch {
    return { ok: false, reason: "tampered" };
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: "tampered" };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "tampered" };
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, reason: "tampered" };
  }
  if (!Number.isFinite(payload.iat) || !Number.isFinite(payload.exp) || typeof payload.n !== "string" || !payload.n) {
    return { ok: false, reason: "tampered" };
  }
  if (now - payload.iat < TOKEN_MIN_AGE_MS) return { ok: false, reason: "too-fresh" };
  if (now > payload.exp) return { ok: false, reason: "expired" };
  return { ok: true, payload };
}

function normalizeIp(ip) {
  let value = String(ip || "unknown").trim();
  if (value.startsWith("::ffff:")) value = value.slice(7);
  return value || "unknown";
}

function clientIp(headers, fallback) {
  const trustProxy = process.env.VERCEL === "1" || process.env.CONTACT_TRUST_PROXY === "1";
  if (trustProxy) {
    const platform = headers["x-vercel-forwarded-for"] || headers["x-real-ip"];
    if (typeof platform === "string" && platform.trim()) {
      return normalizeIp(platform.split(",")[0]);
    }
    const forwarded = headers["x-forwarded-for"] || headers["X-Forwarded-For"];
    if (typeof forwarded === "string" && forwarded.trim()) {
      return normalizeIp(forwarded.split(",")[0]);
    }
  }
  return normalizeIp(fallback);
}

function hashId(value) {
  return createHash("sha256").update(String(value)).digest("hex").slice(0, 32);
}

function hitLimit(store, id, max, windowMs) {
  const now = Date.now();
  pruneCounter += 1;
  if (pruneCounter % 200 === 0) {
    for (const [key, stamps] of store) {
      const next = stamps.filter((t) => now - t < windowMs);
      if (next.length) store.set(key, next);
      else store.delete(key);
    }
    if (store.size > 8000) {
      const first = store.keys().next().value;
      if (first) store.delete(first);
    }
  }

  const stamps = (store.get(id) || []).filter((t) => now - t < windowMs);
  if (stamps.length >= max) {
    store.set(id, stamps);
    return true;
  }
  stamps.push(now);
  store.set(id, stamps);
  return false;
}

function upstashConfig() {
  const url = String(process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/$/, "");
  const token = String(process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!url.startsWith("https://") || !token) return null;
  return { url, token };
}

async function upstashLimited(bucket, id, max, windowMs) {
  const cfg = upstashConfig();
  if (!cfg) return null;
  const key = `voltpro:rl:${bucket}:${hashId(id)}`;
  const response = await fetch(`${cfg.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", key],
      ["PEXPIRE", key, windowMs, "NX"],
    ]),
    signal: AbortSignal.timeout(1500),
  });
  if (!response.ok) return null;
  const data = await response.json();
  const count = Number(data?.[0]?.result);
  if (!Number.isFinite(count)) return null;
  return count > max;
}

async function hitLimitAsync(store, id, max, windowMs, bucket) {
  try {
    const redisHit = await upstashLimited(bucket, id, max, windowMs);
    if (typeof redisHit === "boolean") return redisHit;
  } catch {
    // Fail-open to the in-memory limiter so a Redis outage does not break the form.
  }
  return hitLimit(store, id, max, windowMs);
}

function recipients() {
  const raw = process.env.CONTACT_TO || "nyitdom@gmail.com";
  return [...new Set(raw.split(",").map((item) => clean(item).toLowerCase()).filter(isEmail))];
}

function contentTypeIsJson(headers) {
  const value = String(headers["content-type"] || headers["Content-Type"] || "").toLowerCase();
  return value.startsWith("application/json");
}

export async function handleContactRequest({ method, body, headers = {}, ip }) {
  const origin = requestOrigin(headers);
  const verb = String(method || "GET").toUpperCase();

  if (verb === "OPTIONS") {
    return { status: 204, headers: corsHeaders(origin), body: "" };
  }

  if (verb === "GET" || verb === "HEAD") {
    if (origin && !allowedOrigins().has(origin)) {
      return json(403, { error: ORIGIN_ERROR }, {}, origin);
    }
    const result = json(200, { token: issueContactToken() }, {}, origin);
    if (verb === "HEAD") result.body = "";
    return result;
  }

  if (verb !== "POST") {
    return json(405, { error: "A kérés metódusa nem engedélyezett." }, { Allow: "GET, HEAD, POST, OPTIONS" }, origin);
  }

  if (!origin || !allowedOrigins().has(origin)) {
    return json(403, { error: ORIGIN_ERROR }, {}, origin);
  }

  if (!contentTypeIsJson(headers)) {
    return json(415, { error: "Érvénytelen kérés." }, {}, origin);
  }

  const ipAddress = clientIp(headers, ip);
  if (await hitLimitAsync(coarseByIp, ipAddress, 20, 10 * 60 * 1000, "coarse-ip")) {
    return json(429, { error: "Túl sok kérés. Próbálja később, vagy hívjon minket." }, {}, origin);
  }

  let payload;
  try {
    payload = typeof body === "string" ? JSON.parse(body || "{}") : body || {};
  } catch {
    return json(400, { error: "Érvénytelen kérés." }, {}, origin);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return json(400, { error: "Érvénytelen kérés." }, {}, origin);
  }

  if (clean(payload.website)) {
    return json(200, { ok: true, message: SUCCESS_MESSAGE }, {}, origin);
  }

  if (payload.gdpr !== true) {
    return json(400, { error: "A küldéshez jelölje be a hozzájárulást." }, {}, origin);
  }

  const tokenCheck = verifyContactToken(payload.token);
  if (!tokenCheck.ok) {
    return json(400, { error: TOKEN_ERROR }, {}, origin);
  }

  const name = clean(payload.name).slice(0, 80);
  const email = clean(payload.email);
  const phone = clean(payload.phone);
  const subject = clean(payload.subject);
  const message = clean(payload.message).slice(0, 2000);

  if (name.length < 2) {
    return json(400, { error: "Adja meg a teljes nevét." }, {}, origin);
  }
  if (!isEmail(email)) {
    return json(400, { error: "Érvényes e-mail címet adjon meg." }, {}, origin);
  }
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (!PHONE_RE.test(phone) || digits.length < 8 || digits.length > 15) {
      return json(400, { error: "Adjon meg érvényes telefonszámot, vagy hagyja üresen." }, {}, origin);
    }
  }
  if (!ALLOWED_SUBJECTS.has(subject)) {
    return json(400, { error: "Válasszon tárgyat." }, {}, origin);
  }
  if (message.length < 15) {
    return json(400, { error: "Az üzenet legyen legalább 15 karakter." }, {}, origin);
  }

  if (await hitLimitAsync(recentByIp, ipAddress, 5, 60 * 60 * 1000, "recent-ip")) {
    return json(429, { error: "Túl sok üzenet erről a címről. Próbálja később, vagy hívjon minket." }, {}, origin);
  }
  if (await hitLimitAsync(recentByEmail, email.toLowerCase(), 5, 60 * 60 * 1000, "recent-email")) {
    return json(429, { error: "Túl sok üzenet erről a címről. Próbálja később, vagy hívjon minket." }, {}, origin);
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || typeof apiKey !== "string" || apiKey.length < 20) {
    return json(503, { error: DELIVERY_ERROR }, {}, origin);
  }

  const to = recipients();
  if (!to.length) {
    return json(503, { error: DELIVERY_ERROR }, {}, origin);
  }

  const from = headerSafe(process.env.CONTACT_FROM || "VoltPro <onboarding@resend.dev>");
  const html = `
    <h2>Új ajánlatkérés a VoltPro oldaláról</h2>
    <p><strong>Név:</strong> ${escapeHtml(name)}</p>
    <p><strong>E-mail:</strong> ${escapeHtml(email)}</p>
    <p><strong>Telefon:</strong> ${escapeHtml(phone || "—")}</p>
    <p><strong>Tárgy:</strong> ${escapeHtml(subject)}</p>
    <p><strong>Üzenet:</strong></p>
    <p>${escapeHtml(message).replaceAll("\n", "<br />")}</p>
  `;
  const text = `Név: ${name}\nE-mail: ${email}\nTelefon: ${phone || "—"}\nTárgy: ${subject}\n\n${message}`;

  let delivered = 0;
  for (const recipient of to) {
    let resendResponse;
    try {
      resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [recipient],
          reply_to: email,
          subject: headerSafe(`VoltPro ajánlatkérés: ${subject}`),
          html,
          text,
        }),
        signal: AbortSignal.timeout(8000),
      });
    } catch (error) {
      console.error("Resend request failed", error?.name || "error");
      continue;
    }

    if (resendResponse.ok) {
      delivered += 1;
      continue;
    }

    let detail = "";
    try {
      const errBody = await resendResponse.json();
      detail = errBody?.name || String(resendResponse.status);
    } catch {
      detail = String(resendResponse.status);
    }
    console.error("Resend error", resendResponse.status, detail);
  }

  if (!delivered) {
    return json(502, { error: DELIVERY_ERROR }, {}, origin);
  }

  return json(200, { ok: true, message: SUCCESS_MESSAGE }, {}, origin);
}
