import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { corsHeaders, handleContactRequest, issueContactToken } from "../lib/contact.mjs";

const VERCEL_ORIGIN = "https://voltpro-ivory.vercel.app";
const PAGES_ORIGIN = "https://mukidh.github.io";
const EVIL_ORIGIN = "https://evil.example";
const LOCAL_ORIGIN = "http://localhost:4173";

const validFields = {
  name: "Teszt Elek",
  email: "teszt@example.com",
  phone: "+36 70 567 0878",
  subject: "Egyéb",
  message: "Kérem adjon árajánlatot a villanyszerelésre Debrecenben.",
  website: "",
  gdpr: true,
};

const envSnapshot = {
  CONTACT_TOKEN_SECRET: process.env.CONTACT_TOKEN_SECRET,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  VERCEL: process.env.VERCEL,
  CONTACT_ALLOWED_ORIGINS: process.env.CONTACT_ALLOWED_ORIGINS,
  UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
};

function restoreEnv() {
  for (const [key, value] of Object.entries(envSnapshot)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function jsonHeaders(origin) {
  const headers = { "content-type": "application/json" };
  if (origin) headers.origin = origin;
  return headers;
}

async function get(headers = {}, ip = "203.0.113.10") {
  return handleContactRequest({ method: "GET", headers, ip });
}

async function post(body, { origin = VERCEL_ORIGIN, ip = "203.0.113.20", headers } = {}) {
  return handleContactRequest({
    method: "POST",
    body: JSON.stringify(body),
    headers: headers || jsonHeaders(origin),
    ip,
  });
}

function parseBody(result) {
  return JSON.parse(result.body);
}

function agedToken() {
  return issueContactToken(Date.now() - 2000);
}

describe("contact API", { concurrency: 1 }, () => {
before(() => {
  process.env.CONTACT_TOKEN_SECRET = "unit-test-contact-token-secret-value";
  delete process.env.RESEND_API_KEY;
  delete process.env.VERCEL;
  delete process.env.CONTACT_ALLOWED_ORIGINS;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
});

after(() => {
  restoreEnv();
});

test("GET allowed Origin returns a token", async () => {
  const result = await get({ origin: PAGES_ORIGIN }, "203.0.113.30");
  assert.equal(result.status, 200);
  const body = parseBody(result);
  assert.equal(typeof body.token, "string");
  assert.ok(body.token.includes("."));
  assert.equal(result.headers["Access-Control-Allow-Origin"], PAGES_ORIGIN);
  assert.equal(result.headers.Vary, "Origin");
});

test("GET without Origin returns 200 token", async () => {
  const result = await get({}, "203.0.113.31");
  assert.equal(result.status, 200);
  const body = parseBody(result);
  assert.equal(typeof body.token, "string");
  assert.ok(body.token.length > 10);
  assert.equal(result.headers["Access-Control-Allow-Origin"], undefined);
});

test("GET evil Origin returns 403", async () => {
  const result = await get({ origin: EVIL_ORIGIN }, "203.0.113.32");
  assert.equal(result.status, 403);
  assert.equal(result.headers["Access-Control-Allow-Origin"], undefined);
});

test("POST missing Origin returns 403", async () => {
  const result = await post(
    { ...validFields, token: agedToken() },
    { headers: { "content-type": "application/json" }, ip: "203.0.113.33" }
  );
  assert.equal(result.status, 403);
});

test("POST evil Origin returns 403", async () => {
  const result = await post({ ...validFields, token: agedToken() }, { origin: EVIL_ORIGIN, ip: "203.0.113.34" });
  assert.equal(result.status, 403);
});

test("Vercel origin + aged token + gdpr true is not 403 or 400", async () => {
  const result = await post({ ...validFields, token: agedToken() }, { origin: VERCEL_ORIGIN, ip: "203.0.113.35" });
  assert.notEqual(result.status, 403);
  assert.notEqual(result.status, 400);
  assert.ok([200, 429, 502, 503].includes(result.status));
});

test("missing gdpr returns 400", async () => {
  const { gdpr, ...withoutGdpr } = validFields;
  const result = await post({ ...withoutGdpr, token: agedToken() }, { ip: "203.0.113.36" });
  assert.equal(result.status, 400);
});

test("honeypot returns 200 without sending mail", async () => {
  const result = await post(
    { ...validFields, website: "https://spam.example", token: agedToken() },
    { ip: "203.0.113.37" }
  );
  assert.equal(result.status, 200);
  const body = parseBody(result);
  assert.equal(body.ok, true);
});

test("invalid token returns 400", async () => {
  const result = await post({ ...validFields, token: "not-a-valid-token" }, { ip: "203.0.113.38" });
  assert.equal(result.status, 400);
});

test("missing token returns 400", async () => {
  const result = await post({ ...validFields }, { ip: "203.0.113.39" });
  assert.equal(result.status, 400);
});

test("too-fresh token returns 400", async () => {
  const result = await post({ ...validFields, token: issueContactToken() }, { ip: "203.0.113.40" });
  assert.equal(result.status, 400);
});

test("expired token returns 400", async () => {
  const result = await post(
    { ...validFields, token: issueContactToken(Date.now() - 40 * 60 * 1000) },
    { ip: "203.0.113.41" }
  );
  assert.equal(result.status, 400);
});

test("HTML in name does not throw", async () => {
  await assert.doesNotReject(async () => {
    const result = await post(
      { ...validFields, name: "<script>alert(1)</script> Teszt", token: agedToken() },
      { ip: "203.0.113.42" }
    );
    assert.ok(result.status);
    assert.notEqual(result.status, 500);
  });
});

test("VERCEL=1 rejects localhost origin", async () => {
  const previous = process.env.VERCEL;
  process.env.VERCEL = "1";
  try {
    const getResult = await get({ origin: LOCAL_ORIGIN }, "203.0.113.43");
    assert.equal(getResult.status, 403);
    const postResult = await post({ ...validFields, token: agedToken() }, { origin: LOCAL_ORIGIN, ip: "203.0.113.44" });
    assert.equal(postResult.status, 403);
  } finally {
    if (previous === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previous;
  }
});

test("corsHeaders expose GET and POST and only reflect allowlisted Origin", () => {
  const allowed = corsHeaders(VERCEL_ORIGIN);
  assert.equal(allowed["Access-Control-Allow-Origin"], VERCEL_ORIGIN);
  assert.match(allowed["Access-Control-Allow-Methods"], /GET/);
  assert.match(allowed["Access-Control-Allow-Methods"], /POST/);
  assert.match(allowed["Access-Control-Allow-Methods"], /OPTIONS/);
  assert.equal(allowed.Vary, "Origin");

  const denied = corsHeaders(EVIL_ORIGIN);
  assert.equal(denied["Access-Control-Allow-Origin"], undefined);
});
});
