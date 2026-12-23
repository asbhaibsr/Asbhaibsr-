"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
// v50.4: advertiser (users ke ads), publisher quick link /st + fp.js, 1 page + 15 sec default
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
const UA = { "user-agent": "Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile", "accept-language": "hi-IN,en" };

async function boot(over = {}, pre) {
  const cfg = load({ APP_SECRET: "t", MAIN_APP_URL: "", PUBLIC_URL: "https://up.example.com", ADMIN_KEY: "adm", NO_PURGE: "1", ...over });
  cfg.NO_PURGE = true; if (pre) pre(cfg);
  const store = new MemoryStore(); const app = createApp(store, cfg);
  const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (m, p, { body, headers = {}, redirect } = {}) => { const r = await fetch(base + p, { method: m, redirect: redirect || "follow", headers: { "content-type": "application/json", ...UA, ...headers }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, json: await r.json().catch(() => null), r }; };
  return { app, store, server, call, base, cfg };
}

test("defaults: 1 page + 15 sec", () => {
  const cfg = load({});
  assert.equal(cfg.SHORT_PAGES, 1); assert.equal(cfg.SHORT_WAIT_SECONDS, 15);
});

test("advertiser: balance se ad, admin approve, view/click, stop par paisa wapas", async () => {
  const { app, store, server, call } = await boot();
  try {
    const su = await call("POST", "/api/auth/signup", { body: { email: "ad@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "6.1.1.1" } });
    const T = { authorization: "Bearer " + su.json.token }, A = { "x-admin-key": "adm" };
    const ad0 = { title: "Mera channel", text: "Free tips", url: "https://t.me/mychan", budget: 2, agree: true };
    assert.equal((await call("POST", "/api/me/ads", { body: ad0, headers: T })).json.error, "low_balance");
    store.accounts.get(su.json.me.id).sv = 5000;               // $10 kamai (5000 visits x $2/1000)
    const mk = await call("POST", "/api/me/ads", { body: ad0, headers: T }); assert.equal(mk.json.ok, true); assert.equal(mk.json.ad.status, "pending");
    assert.equal((await call("POST", "/api/me/ads", { body: { ...ad0, url: "javascript:alert(1)" }, headers: T })).json.error, "bad_url");
    assert.equal((await call("POST", "/api/me/ads", { body: { ...ad0, budget: 0.2 }, headers: T })).json.error, "ad_min");
    let me = await call("GET", "/api/me/ads", { headers: T }); assert.equal(me.json.available, 8, "budget rakha gaya");
    assert.equal((await call("GET", "/api/go/ad")).json.ad, null, "pending ad nahi dikhta");
    assert.equal((await call("GET", "/api/admin/uads")).status, 403);
    const id = mk.json.ad.id;
    assert.equal((await call("POST", "/api/admin/uads/" + id, { body: { action: "approve" }, headers: A })).json.ok, true);
    const g = await call("GET", "/api/go/ad", { headers: { "x-forwarded-for": "9.9.9.1" } }); assert.equal(g.json.ad.id, id); assert.equal(g.json.ad.host, "t.me"); assert.equal(g.json.ad.url, undefined);
    await call("GET", "/api/go/ad", { headers: { "x-forwarded-for": "9.9.9.1" } });           // same IP = 1 view
    await call("GET", "/api/go/ad", { headers: { "x-forwarded-for": "9.9.9.2" } });
    const c = await call("GET", "/ad/" + id, { redirect: "manual", headers: { "x-forwarded-for": "9.9.9.1" } }); assert.equal(c.status, 302); assert.equal(c.r.headers.get("location"), "https://t.me/mychan");
    await app.locals.shortFlush();
    const row = await store.getAd(id); assert.equal(row.views, 2); assert.equal(row.clicks, 1); assert.equal(row.spent, 0.002);
    assert.equal((await call("POST", "/api/me/ads/" + id + "/stop", { headers: T })).json.ok, true);
    me = await call("GET", "/api/me/ads", { headers: T }); assert.equal(me.json.available, 9.998, "bacha paisa wapas");
    // admin free ad, budget poora hone par done
    const fr = await call("POST", "/api/admin/uads", { body: { title: "Admin ad", url: "https://example.com", budget: 0.001 }, headers: A }); assert.equal(fr.json.ok, true);
    await call("GET", "/api/go/ad", { headers: { "x-forwarded-for": "9.9.9.3" } }); await app.locals.shortFlush();
    assert.equal((await store.getAd(fr.json.ad.id)).status, "done");
    const st = await call("GET", "/api/stats"); assert.equal(st.json.advCpm, 1);
  } finally { server.close(); }
});

test("publisher: /st quick link + fp.js", async () => {
  const { server, call, base } = await boot();
  try {
    const su = await call("POST", "/api/auth/signup", { body: { email: "p@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "6.1.1.2" } });
    const k = (await call("POST", "/api/me/apikey/new", { headers: { authorization: "Bearer " + su.json.token } })).json.key;
    const r = await call("GET", "/st?api=" + k + "&url=" + encodeURIComponent("https://mega.nz/file/abc"), { redirect: "manual" });
    assert.equal(r.status, 302); assert.match(r.r.headers.get("location"), /^\/[A-Za-z0-9_-]{8}$/);
    const r2 = await call("GET", "/st?api=" + k + "&url=" + encodeURIComponent("https://mega.nz/file/abc"), { redirect: "manual" });
    assert.equal(r2.r.headers.get("location"), r.r.headers.get("location"), "same url = same link");
    assert.equal((await call("GET", "/st?api=bad&url=https://x.com", { redirect: "manual" })).status, 401);
    const fp = await fetch(base + "/fp.js"); assert.equal(fp.status, 200); assert.match(await fp.text(), /asbLinks/);
    assert.equal(fp.headers.get("cross-origin-resource-policy"), "cross-origin");
  } finally { server.close(); }
});

test("bina login link: 1 ghanta, kamai kisi ki nahi", async () => {
  const { server, call, store } = await boot({ ANON_LINKS_PER_HOUR: "2" });
  try {
    const r = await call("POST", "/api/public/quick", { body: { url: "https://example.com/free" }, headers: { "x-forwarded-for": "4.4.4.4" } });
    assert.equal(r.json.ok, true); assert.ok(r.json.exp > Date.now() + 59 * 60e3);
    const st = await call("GET", "/api/go/" + r.json.code + "/start"); assert.equal(st.status, 200);
    await call("POST", "/api/public/quick", { body: { url: "https://example.com/free2" }, headers: { "x-forwarded-for": "4.4.4.4" } });
    assert.equal((await call("POST", "/api/public/quick", { body: { url: "https://example.com/free3" }, headers: { "x-forwarded-for": "4.4.4.4" } })).status, 429);
    store.posts.get(r.json.code).expAt = new Date(Date.now() - 1000);
    const r2 = await call("POST", "/api/public/quick", { body: { url: "https://example.com/x" }, headers: { "x-forwarded-for": "4.4.4.5" } });
    store.posts.get(r2.json.code).expAt = new Date(Date.now() - 1000);
    assert.equal((await call("GET", "/api/go/" + r2.json.code + "/start")).status, 404, "expire ke baad band");
  } finally { server.close(); }
});

test("admin: chhupa address, Telegram code, galat key par taala, khabar", async () => {
  global.__TG_MSGS = [];
  const { server, call, cfg } = await boot({ ADMIN_KEY: "a-very-long-admin-key-123", ADMIN_TG_ID: "777", TG_BOT_TOKEN: "1:x", LINKS_BOT_TOKEN: "" },
    (c) => { c.LINKS_BOT_TOKEN = ""; c.TG_SEND_MSG = async (chat, text) => { global.__TG_MSGS.push({ chat, text }); return true; }; });
  try {
    assert.equal((await call("GET", "/admin.html")).status, 404);
    const path = (await fetch(server.address && "http://127.0.0.1:" + server.address().port + "/admin.html")).status;
    assert.equal(path, 404);
    // raw key header ab nahi chalta (Telegram code on hai)
    assert.equal((await call("GET", "/api/admin/uads", { headers: { "x-admin-key": "a-very-long-admin-key-123" } })).status, 403);
    const H = { "x-forwarded-for": "3.3.3.3" };
    for (let i = 0; i < 3; i++) assert.equal((await call("POST", "/api/admin/login", { body: { key: "nope" }, headers: H })).status, 403);
    const ok1 = await call("POST", "/api/admin/login", { body: { key: "a-very-long-admin-key-123" }, headers: H }); assert.equal(ok1.json.otp, true);
    await new Promise((r) => setTimeout(r, 50));
    const code = /<code>(\d{6})<\/code>/.exec(global.__TG_MSGS.find((m) => m.chat === "777" && /login code/.test(m.text)).text)[1];
    assert.equal((await call("POST", "/api/admin/otp", { body: { pid: ok1.json.pid, code: "000000" === code ? "111111" : "000000" }, headers: H })).status, 403);
    const tk = await call("POST", "/api/admin/otp", { body: { pid: ok1.json.pid, code }, headers: H }); assert.ok(tk.json.token);
    assert.equal((await call("GET", "/api/admin/uads", { headers: { ...H, "x-admin-session": tk.json.token } })).status, 200);
    assert.equal((await call("GET", "/api/admin/uads", { headers: { "x-admin-session": tk.json.token, "user-agent": "other" } })).status, 403, "doosre browser me session nahi chalta");
    // 5 galat ke baad taala
    for (let i = 0; i < 3; i++) await call("POST", "/api/admin/login", { body: { key: "nope" }, headers: { "x-forwarded-for": "2.2.2.2" } });
    for (let i = 0; i < 2; i++) await call("POST", "/api/admin/login", { body: { key: "nope" }, headers: { "x-forwarded-for": "2.2.2.2" } });
    assert.equal((await call("POST", "/api/admin/login", { body: { key: "a-very-long-admin-key-123" }, headers: { "x-forwarded-for": "2.2.2.2" } })).status, 429, "sahi key par bhi taala");
    // signup ki khabar
    await call("POST", "/api/auth/signup", { body: { email: "nn@d.co", password: "secret1", agree: true, name: "Naya" }, headers: { "x-forwarded-for": "6.1.1.9" } });
    await new Promise((r) => setTimeout(r, 3300));
    assert.ok(global.__TG_MSGS.some((m) => /Naya user/.test(m.text) && /n\*\*\*@d\.co/.test(m.text)));
    void cfg;
  } finally { server.close(); }
});
