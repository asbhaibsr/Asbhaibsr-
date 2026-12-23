"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { "user-agent": "Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile" };

async function boot(over = {}) {
  const cfg = load({ APP_SECRET: "t", MAIN_APP_URL: "", PUBLIC_URL: "https://up.example.com", SHORT_WAIT_SECONDS: "1", ADMIN_KEY: "adm", SHORT_IP_DAILY_CAP: "3", NO_PURGE: "1", ...over });
  cfg.NO_PURGE = true;
  const store = new MemoryStore(); const app = createApp(store, cfg);
  const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (m, p, { body, headers = {} } = {}) => { const r = await fetch(base + p, { method: m, headers: { "content-type": "application/json", ...UA, ...headers }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, json: await r.json().catch(() => null), r }; };
  const su = await call("POST", "/api/auth/signup", { body: { email: "c@d.co", password: "secret1", agree: true, name: "Asad" }, headers: { "x-forwarded-for": "5.5.5.5" } });
  const T = { authorization: "Bearer " + su.json.token, "x-forwarded-for": "5.5.5.5" };
  return { app, store, server, call, base, T };
}
function solveSvg(svg) {      // test me SVG se asli akshar x ke kram me nikalo (nakli wale fill-opacity ke saath hain)
  return [...svg.matchAll(/<text x="([\d.]+)"[^>]*font-weight="700"[^>]*>([A-Z0-9])<\/text>/g)].map((m) => [Number(m[1]), m[2]]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
}
async function visit(call, code, ip) {
  const h = { "x-forwarded-for": ip };
  const st = await call("GET", `/api/go/${code}/start`, { headers: h }); assert.equal(st.status, 200, JSON.stringify(st.json));
  const sv = await call("POST", `/api/go/${code}/solve`, { body: { token: st.json.token, answer: solveSvg(st.json.captcha) }, headers: h });
  assert.equal(sv.json.ok, true, JSON.stringify(sv.json));
  await sleep(1100);
  return call("POST", `/api/go/${code}/get`, { body: { token: sv.json.token }, headers: h });
}

test("shortener: web create, captcha, wait, count once per IP, earnings + daily", async () => {
  const { app, call, server, T } = await boot();
  try {
    const mk = await call("POST", "/api/me/links", { body: { url: "https://t.me/filebot?start=abc", title: "Movie", agree: true }, headers: T });
    assert.equal(mk.json.ok, true); assert.match(mk.json.short, /^https:\/\/up\.example\.com\/[A-Za-z0-9_-]{8}$/);
    const again = await call("POST", "/api/me/links", { body: { url: "https://t.me/filebot?start=abc", agree: true }, headers: T });
    assert.equal(again.json.code, mk.json.code, "same url = same code"); assert.equal(again.json.old, true);
    const code = mk.json.code;
    const bad = await call("POST", "/api/me/links", { body: { url: "https://up.example.com/xyz12345", agree: true }, headers: T });
    assert.equal(bad.json.error, "bad_url", "no loop to self");
    const pg = await fetch(`${new URL(mk.json.short).pathname}`.replace(/^/, "http://127.0.0.1:" + server.address().port), { headers: { "accept-encoding": "gzip" } });
    assert.equal(pg.status, 200); assert.match(pg.headers.get("content-security-policy"), /script-src 'self' 'unsafe-inline' https:/);
    const st = await call("GET", `/api/go/${code}/start`, { headers: { "x-forwarded-for": "7.7.7.7" } });
    const wrong = await call("POST", `/api/go/${code}/solve`, { body: { token: st.json.token, answer: "ZZZZZ" }, headers: { "x-forwarded-for": "7.7.7.7" } });
    assert.equal(wrong.json.error, "wrong_code"); assert.ok(wrong.json.captcha);
    const ok = await call("POST", `/api/go/${code}/solve`, { body: { token: wrong.json.token, answer: solveSvg(wrong.json.captcha).toLowerCase() }, headers: { "x-forwarded-for": "7.7.7.7" } });
    assert.equal(ok.json.ok, true);
    const early = await call("POST", `/api/go/${code}/get`, { body: { token: ok.json.token }, headers: { "x-forwarded-for": "7.7.7.7" } });
    assert.equal(early.json.error, "too_early");
    await sleep(1100);
    const g = await call("POST", `/api/go/${code}/get`, { body: { token: ok.json.token }, headers: { "x-forwarded-for": "7.7.7.7" } });
    assert.equal(g.json.ok, true); assert.equal(g.json.url, "https://t.me/filebot?start=abc"); assert.equal(g.json.counted, true);
    const g2 = await visit(call, code, "7.7.7.7"); assert.equal(g2.json.counted, false, "same IP same link 24h");
    const own = await visit(call, code, "5.5.5.5"); assert.equal(own.json.counted, false, "creator network");
    const bot = await call("GET", `/api/go/${code}/start`, { headers: { "x-forwarded-for": "9.1.1.1", "user-agent": "curl/8" } });
    assert.equal(bot.status, 200);
    await app.locals.shortFlush();
    const me = await call("GET", "/api/me", { headers: T });
    assert.equal(me.json.money.linkVisits, 1); assert.equal(me.json.money.earned, 0.002);
    const stt = await call("GET", "/api/me/stats", { headers: T }); assert.equal(stt.json.today.views, 1); assert.equal(stt.json.today.usd, 0.002);
    const ls = await call("GET", "/api/me/posts", { headers: T }); const row = ls.json.posts.find((p) => p.viewId === code);
    assert.equal(row.kind, "short"); assert.ok(row.clicks >= 4); assert.equal(row.views, 1);
    const feed = await call("GET", "/api/public/links"); assert.equal(feed.json.links[0].code, code); assert.equal(feed.json.links[0].name, "Asad");
    // delete keeps earnings
    const del = await call("DELETE", `/api/me/posts/${code}`, { headers: T }); assert.equal(del.json.ok, true);
    const me2 = await call("GET", "/api/me", { headers: T }); assert.equal(me2.json.money.earned, 0.002);
  } finally { server.close(); }
});

test("shortener: API key (GPLinks format), text format, alias, daily IP cap, report hides", async () => {
  const { app, call, server, T } = await boot();
  try {
    const k = await call("GET", "/api/me/apikey", { headers: T }); assert.match(k.json.key, /^[a-f0-9]{40}$/);
    const a = await call("GET", `/api?api=${k.json.key}&url=${encodeURIComponent("https://example.com/f/1")}`);
    assert.equal(a.json.status, "success"); assert.match(a.json.shortenedUrl, /^https:\/\/up\.example\.com\//);
    const t = await fetch(a.r.url.replace("/api?", "/api?format=text&")); assert.equal(await t.text(), a.json.shortenedUrl);
    const al = await call("GET", `/api?api=${k.json.key}&url=${encodeURIComponent("https://example.com/f/2")}&alias=my-movie`);
    assert.equal(al.json.shortenedUrl, "https://up.example.com/my-movie");
    const dup = await call("GET", `/api?api=${k.json.key}&url=${encodeURIComponent("https://example.com/f/3")}&alias=my-movie`);
    assert.equal(dup.json.status, "error");
    const nokey = await call("GET", `/api?api=${"0".repeat(40)}&url=https://example.com`); assert.equal(nokey.status, 401); assert.equal(nokey.json.status, "error");
    const nk = await call("POST", "/api/me/apikey/new", { headers: T });
    const old = await call("GET", `/api?api=${k.json.key}&url=https://example.com/x`); assert.equal(old.status, 401, "old key off");
    assert.equal((await call("GET", `/api?api=${nk.json.key}&url=https://example.com/x`)).json.status, "success");
    // IP cap 3 / day across links
    const codes = [];
    for (let i = 0; i < 4; i++) codes.push((await call("GET", `/api?api=${nk.json.key}&url=${encodeURIComponent("https://example.com/c/" + i)}`)).json.shortenedUrl.split("/").pop());
    const res = []; for (const c of codes) res.push((await visit(call, c, "6.6.6.6")).json.counted);
    assert.deepEqual(res, [true, true, true, false]);
    // report: 3 alag IP -> band
    const c = codes[0];
    for (const ip of ["1.0.0.1", "1.0.0.2", "1.0.0.3"]) {
      const st = await call("GET", `/api/go/${c}/start`, { headers: { "x-forwarded-for": ip } });
      const r = await call("POST", `/api/go/${c}/report`, { body: { token: st.json.token, reason: "piracy" }, headers: { "x-forwarded-for": ip } }); assert.equal(r.json.ok, true);
    }
    const gone = await call("GET", `/api/go/${c}/start`, { headers: { "x-forwarded-for": "1.0.0.9" } }); assert.equal(gone.status, 410);
    const rep = await call("GET", "/api/admin/reported", { headers: { "x-admin-key": "adm" } }); assert.equal(rep.json.rows[0].id, c); assert.equal(rep.json.rows[0].hidden, true);
    const un = await call("POST", `/api/admin/links/${c}/hide`, { body: { hidden: false }, headers: { "x-admin-key": "adm" } }); assert.equal(un.json.ok, true);
    assert.equal((await call("GET", `/api/go/${c}/start`, { headers: { "x-forwarded-for": "1.0.0.9" } })).status, 200);
    await app.locals.shortFlush();
  } finally { server.close(); }
});
