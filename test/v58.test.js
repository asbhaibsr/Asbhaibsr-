"use strict";
/* Copyright by - @asbhaibsr · v58: Google se login (same email = same account), links bot same message edit */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
const realFetch = global.fetch;
let GTOK = null;
global.fetch = async (url, opt) => {
  const u = String(url);
  if (u === "https://oauth2.googleapis.com/token") { const b = new URLSearchParams(opt.body); assert.equal(b.get("client_secret"), "sec"); assert.equal(b.get("redirect_uri"), "https://up.example.com/api/auth/google/cb");
    return new Response(JSON.stringify(GTOK), { headers: { "content-type": "application/json" } }); }
  if (u.startsWith("https://api.telegram.org/")) return new Response('{"ok":true,"result":true}', { headers: { "content-type": "application/json" } });
  return realFetch(url, opt);
};
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const idt = (c) => b64({ alg: "RS256" }) + "." + b64(c) + ".sig";
async function boot(over = {}) {
  const cfg = load({ APP_SECRET: "t", PUBLIC_URL: "https://up.example.com", NO_PURGE: "1", GOOGLE_CLIENT_ID: "cid.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: "sec", ...over }); cfg.NO_PURGE = true;
  const store = new MemoryStore(); const app = createApp(store, cfg); const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const port = server.address().port;
  const call = (m, p, headers = {}, body) => new Promise((ok, no) => { const d = body ? JSON.stringify(body) : ""; const rq = require("http").request({ host: "127.0.0.1", port, path: p, method: m, headers: { ...(body ? { "content-type": "application/json", "content-length": Buffer.byteLength(d) } : {}), ...headers } }, (r) => { let tx = ""; r.on("data", (c) => (tx += c)); r.on("end", () => { let j = null; try { j = JSON.parse(tx); } catch (e) {} ok({ status: r.statusCode, json: j, text: tx, h: r.headers }); }); }); rq.on("error", no); if (d) rq.write(d); rq.end(); });
  return { server, call, store };
}
async function googleLogin(call, claims) {
  const s = await call("GET", "/api/auth/google/start?ref=");
  assert.equal(s.status, 302); const loc = new URL(s.h.location); assert.equal(loc.host, "accounts.google.com");
  assert.equal(loc.searchParams.get("client_id"), "cid.apps.googleusercontent.com"); const state = loc.searchParams.get("state");
  const cookie = String(s.h["set-cookie"]).split(";")[0];
  GTOK = { id_token: idt({ iss: "https://accounts.google.com", aud: "cid.apps.googleusercontent.com", exp: Date.now() / 1000 + 600, sub: "g123", email_verified: true, ...claims }) };
  const bad = await call("GET", "/api/auth/google/cb?code=abc&state=" + encodeURIComponent(state)); assert.match(bad.h.location, /login\?g=state/, "cookie ke bina nahi");
  const cb = await call("GET", "/api/auth/google/cb?code=abc&state=" + encodeURIComponent(state), { cookie });
  assert.equal(cb.status, 302); return cb.h.location;
}

test("Google login: band ho to button nahi; naya account; same email = wahi account; galat aud / bina verify nahi", async () => {
  const off = await boot({ GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "" });
  try { assert.equal((await off.call("GET", "/api/auth/google/on")).json.on, false); assert.match((await off.call("GET", "/api/auth/google/start")).h.location, /g=off/); } finally { off.server.close(); }
  const { server, call } = await boot();
  try {
    assert.equal((await call("GET", "/api/auth/google/on")).json.on, true);
    const su = await call("POST", "/api/auth/signup", {}, { email: "ali@gmail.com", password: "secret12", name: "Ali", agree: true }); assert.ok(su.json.ok);
    const loc = await googleLogin(call, { email: "Ali@Gmail.com", name: "Ali G" }); const m = /^\/#\/g\/([A-Za-z0-9_-]+)$/.exec(loc); assert.ok(m, loc);
    const f = await call("POST", "/api/auth/google/finish", {}, { c: m[1] }); assert.ok(f.json.ok && f.json.token); assert.equal(f.json.me.id, su.json.me.id, "same email = wahi account");
    assert.equal((await call("POST", "/api/auth/google/finish", {}, { c: m[1] })).json.error, "expired", "code ek hi baar");
    const loc2 = await googleLogin(call, { email: "naya@gmail.com", sub: "g999", name: "Naya" }); const f2 = await call("POST", "/api/auth/google/finish", {}, { c: loc2.split("/").pop() });
    assert.ok(f2.json.ok && f2.json.fresh); assert.equal(f2.json.me.email, "naya@gmail.com");
    assert.match(await googleLogin(call, { email: "x@gmail.com", aud: "other" }), /g=google/);
    assert.match(await googleLogin(call, { email: "y@gmail.com", sub: "g5", email_verified: false }), /g=google/);
    assert.match(await googleLogin(call, { email: "ali@gmail.com", sub: "chor" }), /g=google/, "doosra Google account usi email par nahi");
  } finally { server.close(); }
});

test("v59: Google button (GIS) ka token yahin jaancha jaata hai — sahi sign = login, galat = nahi", async () => {
  const crypto = require("crypto"); const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }); const jwk = publicKey.export({ format: "jwk" });
  let certCalls = 0; const prevFetch = global.fetch;
  global.fetch = async (url, opt) => { if (String(url) === "https://www.googleapis.com/oauth2/v3/certs") { certCalls++; return new Response(JSON.stringify({ keys: [{ ...jwk, kid: "k1", alg: "RS256" }] }), { headers: { "content-type": "application/json", "cache-control": "public, max-age=20000" } }); } return prevFetch(url, opt); };
  const sign = (c, k = privateKey, kid = "k1") => { const hd = b64({ alg: "RS256", kid }), p = b64(c); return hd + "." + p + "." + crypto.sign("RSA-SHA256", Buffer.from(hd + "." + p), k).toString("base64url"); };
  const { server, call } = await boot({ GOOGLE_CLIENT_SECRET: "" });
  try {
    const on = (await call("GET", "/api/auth/google/on")).json; assert.equal(on.on, true); assert.equal(on.gis, true); assert.equal(on.cid, "cid.apps.googleusercontent.com"); assert.equal(on.redirect, false, "secret ke bina redirect wala nahi");
    const good = { iss: "accounts.google.com", aud: "cid.apps.googleusercontent.com", exp: Date.now() / 1000 + 600, sub: "s1", email: "gis@gmail.com", email_verified: true, name: "Gis" };
    const r = await call("POST", "/api/auth/google/gis", {}, { credential: sign(good) }); assert.ok(r.json.ok && r.json.token && r.json.fresh);
    const r2 = await call("POST", "/api/auth/google/gis", {}, { credential: sign(good) }); assert.equal(r2.json.me.id, r.json.me.id); assert.equal(certCalls, 1, "keys cache me");
    const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
    assert.equal((await call("POST", "/api/auth/google/gis", {}, { credential: sign(good, other) })).status, 401, "galat sign");
    assert.equal((await call("POST", "/api/auth/google/gis", {}, { credential: sign({ ...good, aud: "x" }) })).status, 401, "galat client");
    const t = sign(good).split("."); t[1] = b64({ ...good, email: "boss@gmail.com" });
    assert.equal((await call("POST", "/api/auth/google/gis", {}, { credential: t.join(".") })).status, 401, "badla hua token");
  } finally { server.close(); global.fetch = prevFetch; }
});

test("v60 SEO: robots + sitemap sirf asli domain par, Koyeb par noindex, naye pages", async () => {
  const { server, call } = await boot();
  try {
    const r = await call("GET", "/robots.txt", { host: "up.asbrewards.online" }); assert.match(r.text, /Sitemap: https:\/\/up\.asbrewards\.online\/sitemap\.xml/); assert.match(r.text, /Disallow: \/api\//);
    const rk = await call("GET", "/robots.txt", { host: "weak-x.cloud.mistral.run" }); assert.match(rk.text, /Disallow: \/\n/);
    const rw = await call("GET", "/robots.txt", { host: "weak-x.cloud.mistral.run", "x-forwarded-host": "up.asbrewards.online" }); assert.match(rw.text, /Allow: \//, "Cloudflare Worker wala asli domain");
    const sm = await call("GET", "/sitemap.xml", { host: "up.asbrewards.online" }); assert.match(sm.text, /\/shortlink<\/loc>/); assert.match(sm.text, /\/earn-money<\/loc>/);
    const p = await call("GET", "/shortlink", { host: "up.asbrewards.online" }); assert.equal(p.status, 200); assert.match(p.text, /rel="canonical" href="https:\/\/up\.asbrewards\.online\/shortlink"/); assert.match(p.text, /FAQPage/); assert.equal(p.h["x-robots-tag"], undefined);
    const k = await call("GET", "/shortlink", { host: "weak-x.cloud.mistral.run" }); assert.match(k.h["x-robots-tag"], /noindex/);
    const idx = await call("GET", "/", { host: "up.asbrewards.online" }); assert.match(idx.text, /<h1>ASB Links — shortlink se paise kamao<\/h1>/); assert.match(idx.text, /rel="canonical"/);
    assert.match((await call("GET", "/api/whoami", { host: "up.asbrewards.online" })).h["x-robots-tag"], /noindex/);
  } finally { server.close(); }
});

test("v60 SEO: purana Cloudflare Worker (sirf CF-Worker header) bhi asli domain", async () => {
  const { server, call } = await boot();
  try {
    const r = await call("GET", "/shortlink", { host: "weak-x.cloud.mistral.run", "cf-worker": "asbrewards.online" }); assert.equal(r.h["x-robots-tag"], undefined);
    assert.match((await call("GET", "/robots.txt", { host: "weak-x.cloud.mistral.run", "cf-worker": "asbrewards.online" })).text, /Allow: \//);
  } finally { server.close(); }
});

test("v62: Google redirect tareeka — Google ka POST wapas site par, nonce zaroori; popup ke liye COOP", async () => {
  const crypto = require("crypto"); const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }); const jwk = publicKey.export({ format: "jwk" });
  const prevFetch = global.fetch;
  global.fetch = async (url, opt) => { if (String(url) === "https://www.googleapis.com/oauth2/v3/certs") return new Response(JSON.stringify({ keys: [{ ...jwk, kid: "k1" }] }), { headers: { "content-type": "application/json" } }); return prevFetch(url, opt); };
  const sign = (c) => { const hd = b64({ alg: "RS256", kid: "k1" }), p = b64(c); return hd + "." + p + "." + crypto.sign("RSA-SHA256", Buffer.from(hd + "." + p), privateKey).toString("base64url"); };
  const { server, call } = await boot({ GOOGLE_CLIENT_SECRET: "" });
  const post = (p, body, headers) => new Promise((ok, no) => { const d = new URLSearchParams(body).toString(); const rq = require("http").request({ host: "127.0.0.1", port: server.address().port, path: p, method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "content-length": Buffer.byteLength(d), ...headers } }, (r) => { let tx = ""; r.on("data", (c) => (tx += c)); r.on("end", () => ok({ status: r.statusCode, h: r.headers, text: tx })); }); rq.on("error", no); rq.write(d); rq.end(); });
  try {
    const home = await call("GET", "/"); assert.equal(home.h["cross-origin-opener-policy"], "same-origin-allow-popups"); assert.equal(home.h["referrer-policy"], "strict-origin-when-cross-origin");
    const n = await call("POST", "/api/auth/google/nonce", {}, { ref: "" }); assert.ok(n.json.ok && n.json.nonce); assert.equal(n.json.login_uri, "https://up.example.com/api/auth/google/cb");
    const cookie = [].concat(n.h["set-cookie"]).map((x) => x.split(";")[0]).join("; "); assert.match(String(n.h["set-cookie"]), /SameSite=None/);
    const good = { iss: "https://accounts.google.com", aud: "cid.apps.googleusercontent.com", exp: Date.now() / 1000 + 600, sub: "r1", email: "red@gmail.com", email_verified: true, nonce: n.json.nonce };
    const noCk = await post("/api/auth/google/cb", { credential: sign(good) }, { origin: "https://accounts.google.com" }); assert.match(noCk.h.location, /g=state/, "nonce cookie ke bina nahi");
    const bad = await post("/api/auth/google/cb", { credential: sign({ ...good, nonce: "other" }) }, { origin: "https://accounts.google.com", cookie }); assert.match(bad.h.location, /g=state/);
    const ok = await post("/api/auth/google/cb", { credential: sign(good) }, { origin: "https://accounts.google.com", cookie }); assert.equal(ok.status, 303); const m = /^\/#\/g\/([A-Za-z0-9_-]+)$/.exec(ok.h.location); assert.ok(m, ok.h.location);
    const f = await call("POST", "/api/auth/google/finish", {}, { c: m[1] }); assert.ok(f.json.ok && f.json.token); assert.equal(f.json.me.email, "red@gmail.com");
    const evil = await post("/api/auth/google/finish", { c: "x" }, { origin: "https://evil.example" }); assert.equal(evil.status, 403, "doosri site se nahi");
  } finally { server.close(); global.fetch = prevFetch; }
});
