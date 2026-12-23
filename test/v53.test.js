"use strict";
// Copyright by - @asbhaibsr
// v53: ASB Rewards Mini App / main website se ASB Links (main app ka pass), bot About + commands
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
const UA = { "user-agent": "Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile", "accept-language": "hi-IN,en" };
const GOOD = "eyJ1IjoxMjM0NTY3ODl9AAAAAAAAAAAAAAAAAA." + "a".repeat(40), APPU = "eyJ1IjoxMDAwMDAwMDAwMDV9AAAAAAAAAAAAAAAAAA." + "b".repeat(40);

async function fakeMain() {     // main app ka /api/links/check (asli me site_app.py)
  const seen = new Set();
  const srv = http.createServer((req, res) => { let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => {
    const p = (JSON.parse(d || "{}").pass) || ""; res.setHeader("content-type", "application/json");
    if (req.url !== "/api/links/check" || seen.has(p)) return res.end('{"ok":false}'); seen.add(p);
    if (p === GOOD) return res.end(JSON.stringify({ ok: true, u: "123456789", name: "Asad<b>", uname: "asad" }));
    if (p === APPU) return res.end(JSON.stringify({ ok: true, u: "100000000005", name: "App User" }));
    res.end('{"ok":false}'); }); });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  return { srv, url: `http://127.0.0.1:${srv.address().port}` };
}
async function boot(main) {
  const cfg = load({ APP_SECRET: "t", MAIN_APP_URL: main, PUBLIC_URL: "https://up.example.com", ADMIN_KEY: "a-very-long-admin-key-123", NO_PURGE: "1" }); cfg.NO_PURGE = true;
  const store = new MemoryStore(), app = createApp(store, cfg);
  const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (m, p, { body, headers = {} } = {}) => { const r = await fetch(base + p, { method: m, headers: { "content-type": "application/json", ...UA, ...headers }, body: body ? JSON.stringify(body) : undefined }); const tx = await r.text(); let j = null; try { j = JSON.parse(tx); } catch (e) {} return { status: r.status, json: j, r }; };
  return { store, server, call };
}

test("Mini App: main app ka pass -> ASB Links account (Telegram id se), ek pass ek baar, CORS sirf main app", async () => {
  const M = await fakeMain(); const { store, server, call } = await boot(M.url);
  try {
    const O = { origin: M.url };
    const pre = await call("OPTIONS", "/api/me/links", { headers: { ...O, "access-control-request-method": "POST", "access-control-request-headers": "authorization,content-type" } });
    assert.equal(pre.status, 204); assert.equal(pre.r.headers.get("access-control-allow-origin"), M.url); assert.match(pre.r.headers.get("access-control-allow-headers"), /Authorization/);
    assert.equal((await call("OPTIONS", "/api/me", { headers: { origin: "https://evil.example" } })).status, 403);
    assert.equal((await call("POST", "/api/auth/mainpass", { body: { pass: "x" }, headers: O })).status, 400);
    assert.equal((await call("POST", "/api/auth/mainpass", { body: { pass: GOOD.replace("a".repeat(40), "c".repeat(40)) }, headers: O })).status, 401, "naqli pass");
    const r = await call("POST", "/api/auth/mainpass", { body: { pass: GOOD }, headers: O });
    assert.equal(r.json.ok, true); assert.equal(r.r.headers.get("access-control-allow-origin"), M.url);
    const a = await store.getAccountByTg(123456789); assert.ok(a, "Telegram id se account"); assert.equal(a.name, "Asadb", "naam saaf");
    assert.equal((await call("POST", "/api/auth/mainpass", { body: { pass: GOOD }, headers: O })).status, 401, "ek pass ek baar");
    const T = { authorization: "Bearer " + r.json.token, ...O };
    const mk = await call("POST", "/api/me/links", { body: { url: "https://example.com/video", agree: true }, headers: T });
    assert.equal(mk.json.ok, true); assert.equal(mk.r.headers.get("access-control-allow-origin"), M.url);
    const me = await call("GET", "/api/me", { headers: T }); assert.equal(me.json.me.id, a._id);
    assert.equal((await call("GET", "/api/me/links-all", { headers: T })).json.links.length, 1);
    assert.equal((await call("POST", "/api/me/links", { body: { url: "https://example.com/x", agree: true }, headers: { authorization: T.authorization, origin: "https://evil.example" } })).status, 403, "dusri site se likhna mana");
    // app (Google / email) user -> alag account
    const r2 = await call("POST", "/api/auth/mainpass", { body: { pass: APPU }, headers: O }); assert.equal(r2.json.ok, true);
    assert.ok(await store.getAccountByMain(100000000005)); assert.notEqual(r2.json.me.id, a._id);
    // ban = Mini App se bhi band
    await store.updateAccount(a._id, { banned: true });
    assert.equal((await call("GET", "/api/me", { headers: T })).status, 403);
  } finally { server.close(); M.srv.close(); }
});

test("MAIN_APP_URL na ho to Mini App login band", async () => {
  const { server, call } = await boot("");
  try { assert.equal((await call("POST", "/api/auth/mainpass", { body: { pass: GOOD } })).status, 401); } finally { server.close(); }
});

test("bot apni About / Description / commands khud lagata hai, har command chalti hai", async () => {
  const src = require("fs").readFileSync(require("path").join(__dirname, "../src/tgbot.js"), "utf8");
  assert.match(src, /setMyShortDescription/); assert.match(src, /setMyDescription/);
  const cmds = [...src.match(/const CMDS = \[([\s\S]*?)\];/)[1].matchAll(/\["([a-z]+)"/g)].map((m) => m[1]);
  assert.ok(cmds.length >= 15);
  for (const c of cmds) assert.ok(new RegExp('c === "' + c + '"|"' + c + '"').test(src.replace(/const CMDS = \[[\s\S]*?\];/, "")), "command chalti hai: " + c);
});
