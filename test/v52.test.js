"use strict";
// Copyright by - @asbhaibsr
// v52: sab apna (koi bahar ki service nahi), doosri site ka naam nahi, 1 lakh users ke liye halka
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
const UA = { "user-agent": "Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile", "accept-language": "hi-IN,en" };
async function boot(over = {}) {
  const cfg = load({ APP_SECRET: "t", MAIN_APP_URL: "", PUBLIC_URL: "https://up.example.com", ADMIN_KEY: "a-very-long-admin-key-123", NO_PURGE: "1", ...over }); cfg.NO_PURGE = true;
  const store = new MemoryStore(), app = createApp(store, cfg);
  const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (m, p, { body, headers = {} } = {}) => { const r = await fetch(base + p, { method: m, headers: { "content-type": "application/json", ...UA, ...headers }, body: body ? JSON.stringify(body) : undefined }); const tx = await r.text(); let j = null; try { j = JSON.parse(tx); } catch (e) {} return { status: r.status, json: j, text: tx, r }; };
  return { app, store, server, call, cfg };
}

test("apna khatarnaak-link check: phishing naam, .bat file, 3 report = domain block", async () => {
  const { store, server, call } = await boot();
  try {
    const su = await call("POST", "/api/auth/signup", { body: { email: "r@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "7.1.1.1" } });
    const T = { authorization: "Bearer " + su.json.token }, mk = (url) => call("POST", "/api/me/links", { body: { url, agree: true }, headers: T });
    assert.equal((await mk("https://secure-login-verify.example.top/x")).json.error, "unsafe_url");
    assert.equal((await mk("https://example.com/setup.bat")).json.error, "unsafe_url");
    const ok = await mk("https://example.com/app.apk"); assert.equal(ok.json.ok, true); assert.equal((await store.getPost(ok.json.code)).flag, true, "apk = flag (admin dekhe), block nahi");
    // 3 alag link report se band -> domain apne aap block
    for (let i = 0; i < 3; i++) {
      const c = (await mk("https://scam-site.com/p" + i)).json.code;
      for (let k = 0; k < 3; k++) { const st = await call("GET", "/api/go/" + c + "/start", { headers: { "x-forwarded-for": "8.8." + i + "." + k } }); await call("POST", "/api/go/" + c + "/report", { body: { token: st.json.token, reason: "scam" }, headers: { "x-forwarded-for": "8.8." + i + "." + k } }); }
    }
    await new Promise((r) => setTimeout(r, 100));
    assert.equal((await mk("https://scam-site.com/new")).json.error, "blocked_domain");
  } finally { server.close(); }
});

test("koi bahar ki service / doosri site ka naam nahi", async () => {
  const cfg = load({});
  for (const k of ["MAIL_FROM", "RESEND_API_KEY", "BREVO_API_KEY", "TURNSTILE_SITEKEY", "SAFE_BROWSING_KEY", "PROXYCHECK_KEY"]) assert.equal(cfg[k], undefined, k);
  const pub = path.join(__dirname, "..", "public"), bad = /gplinks|shareus|authy|microsoft|imgur|mega\.nz|excel|cloudflare|resend|brevo|proxycheck|turnstile|safe ?browsing|instagram|youtube|facebook/i;
  /* v58: Asad ne khud "Google se login" maanga — isliye "Google" ab mana nahi */
  const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(html|js|css)$/.test(f)) files.push(p); } })(pub);
  for (const f of files) { const t = fs.readFileSync(f, "utf8").replace(/name="monetag"/g, ""); const m = bad.exec(t); assert.ok(!m, path.basename(f) + ": " + (m && t.slice(Math.max(0, m.index - 40), m.index + 30))); }
});

test("1 lakh ke liye: sum (aggregation), eachAccount, publicStats cache, astat", async () => {
  const s = new MemoryStore(), C = s.col("x");
  await C.insert({ _id: "a", acct: "u1", v: 2, c: 5 }); await C.insert({ _id: "b", acct: "u1", v: 3, c: 1 }); await C.insert({ _id: "c", acct: "u2", v: 10, c: 0 });
  assert.deepEqual(await C.sum({}, null, ["v", "c"]), [{ _id: null, v: 15, c: 6 }]);
  assert.deepEqual((await C.sum({}, "acct", ["v"], { sort: { v: -1 } })).map((x) => x._id), ["u2", "u1"]);
  for (let i = 0; i < 2500; i++) s.accounts.set("a" + i, { _id: "a" + i, email: i + "@x.co", tg: i % 2 ? 1000 + i : null, createdAt: i });
  let n = 0; await s.eachAccount({ tg: { $gt: 0 } }, () => { n++; }); assert.equal(n, 1250, "1000 se zyada users bhi (pehle cap tha)");
  assert.equal((await s.recentAccounts(3))[0]._id, "a2499");
});
