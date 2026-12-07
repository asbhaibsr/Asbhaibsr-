"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");

// 1x1 PNG
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot(over = {}) {
  const cfg = load({ MAIN_APP_URL: "https://main.example.com", APP_SECRET: "test-secret", UNLOCK_SECONDS: "3", BEAT_MIN_STEP: "1", TRUST_PROXY: "1", ADMIN_KEY: "adm", ...over });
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
