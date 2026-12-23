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
