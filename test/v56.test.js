"use strict";
/* Copyright by - @asbhaibsr · v56: API key dikhao / copy (taala-band), purani key, guide page, visitor page ka naya kram */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
test("API key: dikhao sirf maalik ko, purani (sirf hash) = nayi banao, guide + visitor page", async () => {
  const cfg = load({ APP_SECRET: "t", PUBLIC_URL: "https://up.example.com", NO_PURGE: "1" }); cfg.NO_PURGE = true;
  const store = new MemoryStore(), app = createApp(store, cfg); const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const J = async (m, p, b, t) => { const r = await fetch(base + p, { method: m, headers: { "content-type": "application/json", ...(t ? { authorization: "Bearer " + t } : {}) }, body: b ? JSON.stringify(b) : undefined }); const tx = await r.text(); let j = null; try { j = JSON.parse(tx); } catch (e) {} return { st: r.status, j, tx }; };
  try {
    const a = (await J("POST", "/api/auth/signup", { email: "k@d.co", password: "secret1", agree: true })).j, b = (await J("POST", "/api/auth/signup", { email: "k2@d.co", password: "secret1", agree: true })).j;
    assert.equal((await J("POST", "/api/me/apikey/show", null, a.token)).j.error, "no_key");
    const k = (await J("POST", "/api/me/apikey/new", null, a.token)).j.key;
    assert.equal((await J("POST", "/api/me/apikey/show", null, a.token)).j.key, k);
    assert.equal((await J("POST", "/api/me/apikey/show")).st, 401, "bina login nahi");
    assert.equal((await J("POST", "/api/me/apikey/show", null, b.token)).j.error, "no_key", "doosre ki key nahi");
    const acc = await store.getAccountByEmail("k@d.co"); assert.ok(acc.apiKeyE && acc.apiKeyE.indexOf(k) < 0, "DB me key khuli nahi");
    assert.equal((await J("GET", "/api?api=" + k + "&url=https://example.com/a")).j.status, "success");
    await store.updateAccount(acc._id, { apiKeyE: null });       // purani v51 wali key
    assert.equal((await J("POST", "/api/me/apikey/show", null, a.token)).j.error, "old_key");
    assert.equal((await J("GET", "/api/me/apikey", null, a.token)).j.canShow, false);
    const g = await J("GET", "/guide"); assert.equal(g.st, 200); assert.match(g.tx, /API key kya hai/);
    const code = (await J("POST", "/api/me/links", { url: "https://example.com/v", agree: true }, a.token)).j.code;
    const v = await J("GET", "/" + code); assert.match(v.tx, /id="bwc"/); assert.ok(v.tx.indexOf('id="ready"') < v.tx.indexOf('id="s1"'), "pehle ready, phir captcha");
  } finally { server.close(); }
});
