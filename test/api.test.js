"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");

// 1x1 PNG
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot(over = {}) {
  const cfg = load({ MAIN_APP_URL: "https://main.example.com", APP_SECRET: "test-secret", UNLOCK_SECONDS: "3", BEAT_MIN_STEP: "1", TRUST_PROXY: "1", ADMIN_KEY: "adm", REQUIRE_LOGIN_VIEWS: "false", ALLOW_IMAGE_UPLOAD: "true", ...over });
  const store = new MemoryStore();
  const app = createApp(store, cfg);
  const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, { body, headers = {}, raw } = {}) => {
    const r = await fetch(base + path, { method, headers: { "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
    return raw ? r : { status: r.status, json: await r.json().catch(() => null), headers: r.headers };
  };
  return { cfg, store, server, call, base };
}
const vid = (n) => String(n).padStart(20, "v");

async function watch(call, id, v, ip, seconds = 3.3) {
  const h = { "x-forwarded-for": ip };
  const st = await call("POST", `/api/public/posts/${id}/start`, { body: { vid: v }, headers: h });
  assert.equal(st.status, 200); const token = st.json.token;
  const t0 = Date.now();
  while ((Date.now() - t0) / 1000 < seconds) { await sleep(1100); await call("POST", `/api/public/posts/${id}/beat`, { body: { token }, headers: h }); }
  return { token, h };
}

test("full flow: create -> locked -> early verify fails -> timed verify counts once -> dashboard", async () => {
  const { call, server, cfg } = await boot();
  try {
    const c = await call("POST", "/api/posts", { body: { title: "Hello", text: "baat", image: PNG, agree: true }, headers: { "x-forwarded-for": "9.9.9.9" } });
    assert.equal(c.status, 200); assert.ok(c.json.link.startsWith("https://main.example.com/?view=")); assert.match(c.json.ownerId, /^[a-f0-9]{48}$/);
    const { viewId, ownerId } = c.json;

    const meta = await call("GET", `/api/public/posts/${viewId}`);
    assert.equal(meta.json.title, "Hello"); assert.equal(meta.json.need, 3); assert.equal(meta.json.hasImage, true);
    assert.equal(meta.json.text, undefined, "locked meta must not leak text");

    const st = await call("POST", `/api/public/posts/${viewId}/start`, { body: { vid: vid(1) }, headers: { "x-forwarded-for": "1.1.1.1" } });
    const early = await call("POST", `/api/public/posts/${viewId}/verify`, { body: { token: st.json.token }, headers: { "x-forwarded-for": "1.1.1.1" } });
    assert.equal(early.json.ok, false); assert.equal(early.json.error, "too_early"); assert.ok(early.json.wait >= 1);

    const { token, h } = await watch(call, viewId, vid(1), "1.1.1.1");
    const ok = await call("POST", `/api/public/posts/${viewId}/verify`, { body: { token }, headers: h });
    assert.equal(ok.json.ok, true, JSON.stringify(ok.json)); assert.equal(ok.json.counted, true);
    assert.equal(ok.json.content.text, "baat");

    const again = await call("POST", `/api/public/posts/${viewId}/verify`, { body: { token }, headers: h });
    assert.equal(again.json.ok, true); assert.equal(again.json.counted, false, "same session must not count twice");

    const img = await call("GET", ok.json.content.imageUrl, { raw: true });
    assert.equal(img.status, 200); assert.equal(img.headers.get("content-type"), "image/png");
    const noTok = await call("GET", `/api/public/posts/${viewId}/media`, { raw: true });
    assert.equal(noTok.status, 401);

    const dash = await call("GET", "/api/me/posts", { headers: { "x-owner-id": ownerId } });
    assert.equal(dash.json.totals.views, 1); assert.equal(dash.json.totals.usd, cfg.PAYOUT_PER_VIEW_USD);
    assert.equal(dash.json.posts[0].viewId, viewId);

    const other = await call("GET", "/api/me/posts", { headers: { "x-owner-id": "a".repeat(48) } });
    assert.equal(other.json.posts.length, 0, "another owner must not see my posts");
  } finally { server.close(); }
});

test("anti-fraud: same IP / uploader's own IP / pre-timer verify do not count", async () => {
  const { call, server } = await boot();
  try {
    const c = await call("POST", "/api/posts", { body: { text: "x", agree: true }, headers: { "x-forwarded-for": "9.9.9.9" } });
    const id = c.json.viewId, owner = c.json.ownerId;
    const a = await watch(call, id, vid(2), "2.2.2.2");
    assert.equal((await call("POST", `/api/public/posts/${id}/verify`, { body: { token: a.token }, headers: a.h })).json.counted, true);
    const b = await watch(call, id, vid(3), "2.2.2.2");                     // new visitor id, same IP -> not counted
    const rb = await call("POST", `/api/public/posts/${id}/verify`, { body: { token: b.token }, headers: b.h });
    assert.equal(rb.json.ok, true); assert.equal(rb.json.counted, false);
    const s = await watch(call, id, vid(4), "9.9.9.9");                     // uploader's own network
    assert.equal((await call("POST", `/api/public/posts/${id}/verify`, { body: { token: s.token }, headers: s.h })).json.counted, false);
    const d = await call("GET", "/api/me/posts", { headers: { "x-owner-id": owner } });
    assert.equal(d.json.totals.views, 1);
  } finally { server.close(); }
});

test("validation, CORS, reports, admin", async () => {
  const { call, server } = await boot();
  try {
    assert.equal((await call("POST", "/api/posts", { body: { text: "x" } })).json.error, "agree_required");
    assert.equal((await call("POST", "/api/posts", { body: { agree: true } })).json.error, "empty");
    assert.equal((await call("POST", "/api/posts", { body: { agree: true, image: "data:image/png;base64,AAAA" } })).json.error, "bad_image");
    assert.equal((await call("POST", "/api/posts", { body: { agree: true, text: "y".repeat(5000) } })).json.error, "text_too_long");
    assert.equal((await call("GET", "/api/public/posts/not$valid")).status, 404);

    const c = await call("POST", "/api/posts", { body: { text: "report me", agree: true } });
    const id = c.json.viewId;
    const pre = await call("OPTIONS", `/api/public/posts/${id}`, { headers: { origin: "https://main.example.com" }, raw: true });
    assert.equal(pre.status, 204); assert.equal(pre.headers.get("access-control-allow-origin"), "https://main.example.com");
    const bad = await call("OPTIONS", `/api/public/posts/${id}`, { headers: { origin: "https://evil.example" }, raw: true });
    assert.equal(bad.status, 403);

    let unlock;
    for (let i = 0; i < 3; i++) {
      const w = await watch(call, id, vid(10 + i), `5.5.5.${i}`);
      const v = await call("POST", `/api/public/posts/${id}/verify`, { body: { token: w.token }, headers: w.h });
      unlock = v.json.unlock;
      await call("POST", `/api/public/posts/${id}/report`, { body: { unlock, reason: "spam" }, headers: w.h });
    }
    assert.equal((await call("GET", `/api/public/posts/${id}`)).status, 404, "3 reports auto-hide the post");

    assert.equal((await call("GET", "/api/admin/ip")).status, 403);
    assert.equal((await call("GET", "/api/admin/ip", { headers: { "x-admin-key": "adm", "x-forwarded-for": "7.7.7.7" } })).json.ip, "7.7.7.7");
  } finally { server.close(); }
}, { timeout: 60000 });

// v14.4: login zaroori — main app ka "view pass" ho tabhi view gine; ek user ek post par sirf 1 view
test("login pass: no pass -> not counted; valid pass counts once per user", async () => {
  const http = require("node:http");
  const main = http.createServer((req, res) => {
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
      let pass = ""; try { pass = JSON.parse(b).pass || ""; } catch (e) {}
      const m = /^good:([^:]+):(u\d+)$/.exec(pass);
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(m ? { ok: true, p: m[1], u: m[2] } : { ok: false }));
    });
  });
  await new Promise((r) => main.listen(0, "127.0.0.1", r));
  const { call, server } = await boot({ MAIN_APP_URL: `http://127.0.0.1:${main.address().port}`, REQUIRE_LOGIN_VIEWS: "true" });
  try {
    const c = await call("POST", "/api/posts", { body: { title: "L", text: "x", image: PNG, agree: true }, headers: { "x-forwarded-for": "9.9.9.9" } });
    const id = c.json.viewId;
    const a = await watch(call, id, vid(31), "3.1.1.1");
    const ra = await call("POST", `/api/public/posts/${id}/verify`, { body: { token: a.token }, headers: a.h });
    assert.equal(ra.json.ok, true); assert.equal(ra.json.counted, false); assert.equal(ra.json.login, false);
    const b = await watch(call, id, vid(32), "3.1.1.2");
    const rb = await call("POST", `/api/public/posts/${id}/verify`, { body: { token: b.token, pass: `good:${id}:u1` }, headers: b.h });
    assert.equal(rb.json.counted, true, JSON.stringify(rb.json));
    const d = await watch(call, id, vid(33), "3.1.1.3");                      // same user, new device/IP -> not again
    const rd = await call("POST", `/api/public/posts/${id}/verify`, { body: { token: d.token, pass: `good:${id}:u1` }, headers: d.h });
    assert.equal(rd.json.counted, false);
    const e = await watch(call, id, vid(34), "3.1.1.4");                      // pass made for another post -> rejected
    const re_ = await call("POST", `/api/public/posts/${id}/verify`, { body: { token: e.token, pass: "good:otherpost:u2" }, headers: e.h });
    assert.equal(re_.json.counted, false);
  } finally { server.close(); main.close(); }
}, { timeout: 60000 });

test("v49: ek phone se doosre account ka withdraw band, ₹40 UTR + admin approve se khulta hai", async () => {
  const { call, server, store } = await boot();
  try {
    const dev = { "x-dev": "a".repeat(24), "x-forwarded-for": "7.7.7.7" };
    const A = await call("POST", "/api/auth/signup", { body: { email: "a@x.com", password: "secret1", agree: true }, headers: dev });
    const Bq = await call("POST", "/api/auth/signup", { body: { email: "b@x.com", password: "secret1", agree: true }, headers: dev });
    const ha = { ...dev, authorization: "Bearer " + A.json.token }, hb = { ...dev, authorization: "Bearer " + Bq.json.token };
    await call("GET", "/api/me/withdrawals", { headers: ha }); await call("GET", "/api/me/withdrawals", { headers: hb });   // dono ka phone note
    await store.createWithdrawal({ _id: "w1aaaaaaaa", acct: A.json.me.id, usd: 5, status: "pending", at: Date.now() - 1000 });
    await store.updateAccount(Bq.json.me.id, { pay: { method: "upi", id: "b@upi" } });
    const w = await call("POST", "/api/me/withdrawals", { body: { usd: 5 }, headers: hb });
    assert.equal(w.status, 403); assert.equal(w.json.error, "phone_lock"); assert.equal(w.json.lock.feeInr, 40);
    const bad = await call("POST", "/api/me/unlock", { body: { utr: "12" }, headers: hb }); assert.equal(bad.json.error, "bad_utr");
    const u = await call("POST", "/api/me/unlock", { body: { utr: "412345678901" }, headers: hb }); assert.equal(u.json.ok, true);
    const again = await call("POST", "/api/me/unlock", { body: { utr: "412345678902" }, headers: hb }); assert.equal(again.json.error, "unlock_pending");
    const no = await call("GET", "/api/admin/unlocks?status=pending", { headers: { "x-admin-key": "wrong" } }); assert.equal(no.status, 403);
    const list = await call("GET", "/api/admin/unlocks?status=pending", { headers: { "x-admin-key": "adm" } }); assert.equal(list.json.rows.length, 1);
    const ok = await call("POST", "/api/admin/unlocks/" + list.json.rows[0]._id, { body: { status: "approved" }, headers: { "x-admin-key": "adm" } }); assert.equal(ok.json.ok, true);
    const w2 = await call("POST", "/api/me/withdrawals", { body: { usd: 5 }, headers: hb });
    assert.notEqual(w2.json.error, "phone_lock");          // ab normal rules (balance) lagte hain
    const wa = await call("POST", "/api/me/withdrawals", { body: { usd: 5 }, headers: ha });
    assert.notEqual(wa.json.error, "phone_lock");          // pehle withdraw wala account free
  } finally { server.close(); }
});
