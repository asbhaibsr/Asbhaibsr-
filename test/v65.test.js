"use strict";
/* Copyright by - @asbhaibsr · v65: link turant bane — database ki jaanch ek saath, ek ke baad ek nahi */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
const UA = { "user-agent": "Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile" };

test("link banana: har database chakkar 60ms ho tab bhi jaldi (pehle ~7 chakkar ek ke baad ek), alias / purana link sahi", async () => {
  const cfg = load({ APP_SECRET: "t", MAIN_APP_URL: "", PUBLIC_URL: "https://up.example.com", NO_PURGE: "1" }); cfg.NO_PURGE = true;
  const store = new MemoryStore();
  const D = 60, wait = () => new Promise((r) => setTimeout(r, D));
  for (const m of ["getPost", "findShortByUrl", "countShortSince", "createPost", "getAccount"]) { const f = store[m].bind(store); store[m] = async (...a) => { await wait(); return f(...a); }; }
  const app = createApp(store, cfg); const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (m, p, body, headers = {}) => { const r = await fetch(base + p, { method: m, headers: { "content-type": "application/json", ...UA, ...headers }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, json: await r.json().catch(() => null) }; };
  try {
    const su = await call("POST", "/api/auth/signup", { email: "s@d.co", password: "secret1", agree: true, name: "Asad" }, { "x-forwarded-for": "6.6.6.6" });
    const T = { authorization: "Bearer " + su.json.token, "x-forwarded-for": "6.6.6.6" };
    await call("POST", "/api/me/links", { url: "https://example.com/warm", agree: true }, T);       // pehla: din ki ginti cache me
    const t0 = Date.now(); const mk = await call("POST", "/api/me/links", { url: "https://example.com/fast", agree: true }, T); const ms = Date.now() - t0;
    assert.equal(mk.json.ok, true, JSON.stringify(mk.json));
    assert.ok(ms < D * 3.6, "link " + ms + "ms me bana — 3 chakkar (account, ek saath jaanch, likhna) se zyada nahi");
    const again = await call("POST", "/api/me/links", { url: "https://example.com/fast", agree: true }, T); assert.equal(again.json.code, mk.json.code); assert.equal(again.json.old, true);
    const al = await call("POST", "/api/me/links", { url: "https://example.com/a1", alias: "meranaam1", agree: true }, T); assert.equal(al.json.code, "meranaam1");
    const al2 = await call("POST", "/api/me/links", { url: "https://example.com/a2", alias: "meranaam1", agree: true }, T); assert.equal(al2.json.error, "alias_taken");
    const bad = await call("POST", "/api/me/links", { url: "https://1.2.3.4/x", agree: true }, T); assert.equal(bad.json.ok, false);
  } finally { server.close(); }
});
