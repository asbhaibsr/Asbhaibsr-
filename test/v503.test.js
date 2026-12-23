"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
// v50.3: ASB Links Telegram bot (nakli Telegram), kai page wala visitor flow, /sw.js, API settings
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { "user-agent": "Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile", "accept-language": "hi-IN,en" };

const realFetch = global.fetch;
const SENT = [];
global.fetch = async (url, opt) => {
  const u = String(url);
  if (u.startsWith("https://api.telegram.org/")) {
    const m = u.split("/").pop(), body = opt && opt.body ? JSON.parse(opt.body) : {};
    SENT.push({ m, body });
    const res = m === "getMe" ? { ok: true, result: { id: 1, is_bot: true, username: "ASBLinksBot" } } : m === "getUpdates" ? (await sleep(50), { ok: true, result: [] }) : { ok: true, result: true };
    return new Response(JSON.stringify(res), { headers: { "content-type": "application/json" } });
  }
  return realFetch(url, opt);
};

async function boot(over = {}) {
  const cfg = load({ APP_SECRET: "t", MAIN_APP_URL: "https://asbrewards.online", AD_CFG_URL: "", PUBLIC_URL: "https://up.example.com", SHORT_WAIT_SECONDS: "1", ADMIN_KEY: "adm",
    SHORT_MIN_SOLVE_MS: "150", NO_PURGE: "1", LINKS_BOT_TOKEN: "123:abc", ...over });
  cfg.NO_PURGE = true;
  const store = new MemoryStore(); const app = createApp(store, cfg);
  const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (m, p, { body, headers = {} } = {}) => { const r = await realFetch(base + p, { method: m, headers: { "content-type": "application/json", ...UA, ...headers }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, json: await r.json().catch(() => null), r }; };
  return { app, store, server, call, base, cfg };
}
const last = (m) => [...SENT].reverse().find((x) => x.m === (m || "sendMessage") || (!m && x.m === "editMessageText"));
const msg = (id, text, extra) => ({ update_id: Math.floor(Math.random() * 1e9), message: { message_id: 1, from: { id, is_bot: false, first_name: "Ali", username: "ali" }, chat: { id, type: "private" }, date: 1, text, ...(extra || {}) } });

test("links bot: start, short, bulk, forward, stats, setpay, withdraw rules, api, connect, login", async () => {
  const { app, store, server, call, cfg } = await boot();
  const LB = app.locals.linksBot;
  try {
    await sleep(100);
    assert.ok(SENT.some((x) => x.m === "setWebhook" && x.body.url.startsWith("https://up.example.com/tg/") && x.body.secret_token), "webhook set");
    const hook = SENT.find((x) => x.m === "setWebhook").body;
    // webhook secret check
    const p = new URL(hook.url).pathname;
    assert.equal((await call("POST", p, { body: msg(9, "/start") })).status, 401, "bina secret nahi");
    assert.equal((await call("POST", p, { body: msg(9, "/start"), headers: { "x-telegram-bot-api-secret-token": hook.secret_token } })).status, 200);
    await sleep(100);
    assert.match(last().body.text, /ASB Links: Short &amp; Earn/);
    const bot = await call("GET", "/api/bot"); assert.equal(bot.json.username, "ASBLinksBot");

    await LB.onUpdate(msg(9, "https://example.com/movie1"));
    let t = last().body.text; assert.match(t, /Short link taiyaar/); const s1 = /https:\/\/up\.example\.com\/([A-Za-z0-9_-]{8})/.exec(t)[1];
    const a = await store.getAccountByTg(9); assert.ok(a); const L = await store.getPost(s1); assert.equal(L.acct, a._id); assert.equal(L.via, "bot"); assert.equal(L.creatorIpHash, undefined);
    await LB.onUpdate(msg(9, "Part 1: https://example.com/a\nPart 2: https://example.com/b\nPart 1 again https://example.com/a"));
    t = last().body.text; assert.match(t, /2 link short ho gaye/); assert.match(t, /Part 2: https:\/\/up\.example\.com\//); assert.ok(!/\/\/example\.com\/a/.test(t));
    await LB.onUpdate(msg(9, "", { caption: "New movie 🔥 https://example.com/c", forward_origin: { type: "channel" } }));
    assert.match(last().body.text, /1 link short ho gaye/);
    await LB.onUpdate(msg(9, "/short https://example.com/d | Mera Title")); const s4 = /up\.example\.com\/([A-Za-z0-9_-]{8})/.exec(last().body.text)[1];
    assert.equal((await store.getPost(s4)).title, "Mera Title");
    await LB.onUpdate(msg(9, "/stats")); assert.match(last().body.text, /Aapke stats/);
    await LB.onUpdate(msg(9, "/balance")); assert.match(last().body.text, /setpay/);
    await LB.onUpdate(msg(9, "/withdraw")); assert.match(last().body.text, /Pehle payment set karo/);
    await LB.onUpdate(msg(9, "/setpay upi ali@upi")); assert.match(last().body.text, /Payment set/);
    await LB.onUpdate(msg(9, "/withdraw 5")); assert.match(last().body.text, /Kam se kam|Itna balance/);
    await LB.onUpdate(msg(9, "/api")); const key = /<code>([a-f0-9]{40})<\/code>/.exec(last().body.text)[1];
    const viaApi = await call("GET", "/api?api=" + key + "&url=https://example.com/e"); assert.equal(viaApi.json.status, "success");
    await LB.onUpdate(msg(9, "/refer")); assert.match(last().body.text, /t\.me\/ASBLinksBot\?start=ref_/);
    // naya user refer link se
    await LB.onUpdate(msg(10, "/start ref_" + a._id)); const b = await store.getAccountByTg(10); assert.equal(b.refBy, a._id);
    // callback button
    await LB.onUpdate({ update_id: 5, callback_query: { id: "q", from: { id: 9 }, message: { chat: { id: 9 } }, data: "m:set", message: { chat: { id: 9 }, message_id: 77 } } }); assert.match(last().body.text, /Settings/);
    { const e = last("editMessageText"); assert.ok(e && e.body.message_id === 77, "v58: wahi message edit hua"); assert.ok(JSON.stringify(e.body.reply_markup).includes("m:home"), "v58: Back button"); }
    await LB.onUpdate({ update_id: 51, callback_query: { id: "q", from: { id: 9 }, message: { chat: { id: 9 }, message_id: 77 }, data: "m:home" } }); assert.match(last("editMessageText").body.text, /Short &amp; Earn/);
    // login -> website token
    await LB.onUpdate(msg(9, "/login")); const lu = last().body.reply_markup.inline_keyboard[0][0].url; const tt = lu.split("#/tg/")[1];
    const lg = await call("POST", "/api/auth/tglink", { body: { t: tt } }); assert.equal(lg.json.ok, true); assert.equal(lg.json.me.id, a._id);
    assert.equal((await call("POST", "/api/auth/tglink", { body: { t: "x" } })).status, 401);
    // website account jodo (/connect) — user 11 ka bot account khaali hai
    const su = await call("POST", "/api/auth/signup", { body: { email: "w@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "6.6.6.6" } });
    const k2 = (await call("POST", "/api/me/apikey/new", { headers: { authorization: "Bearer " + su.json.token } })).json.key;
    await LB.onUpdate(msg(11, "/start"));
    await LB.onUpdate(msg(11, "/connect " + k2)); assert.match(last().body.text, /jud gaya/);
    assert.equal((await store.getAccountByTg(11))._id, su.json.me.id);
    // jiske bot account me link hain wo nahi jud sakta
    await LB.onUpdate(msg(9, "/connect " + k2)); assert.match(last().body.text, /pehle se kisi aur|nahi sakte/);
    // group me chup
    const n = SENT.length; await LB.onUpdate({ update_id: 6, message: { from: { id: 9 }, chat: { id: -5, type: "group" }, text: "https://example.com/x" } }); assert.equal(SENT.length, n);
  } finally { server.close(); }
});

test("api settings: band karo, list default, usage", async () => {
  const { server, call } = await boot({ LINKS_BOT_TOKEN: "" });
  try {
    const su = await call("POST", "/api/auth/signup", { body: { email: "q@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "6.6.6.7" } });
    const T = { authorization: "Bearer " + su.json.token };
    const k = await call("POST", "/api/me/apikey/new", { headers: T }); const k0 = await call("GET", "/api/me/apikey", { headers: T }); assert.deepEqual(k0.json.cfg, { on: true, list: false, read: true }); assert.equal(k0.json.today, 0); assert.equal(k0.json.key, undefined, "poori key dobara nahi dikhti");
    await call("POST", "/api/me/apicfg", { body: { on: true, list: true }, headers: T });
    const r = await call("GET", "/api?api=" + k.json.key + "&url=https://example.com/z&title=Hello"); assert.equal(r.json.status, "success");
    assert.equal((await call("GET", "/api/public/links")).status, 404, "v53: purani sabke links list band");
    await call("POST", "/api/me/apicfg", { body: { on: false, list: true }, headers: T });
    const off = await call("GET", "/api?api=" + k.json.key + "&url=https://example.com/y"); assert.equal(off.status, 403);
    const k2 = await call("GET", "/api/me/apikey", { headers: T }); assert.equal(k2.json.cfg.on, false); assert.equal(k2.json.today, 1);
    assert.equal((await call("GET", "/api/bot")).status, 404, "bot token nahi to /api/bot nahi");
  } finally { server.close(); }
});

test("visitor: kai page (min intezaar server bhi check), Monetag multitag, /sw.js", async () => {
  const { server, call, base } = await boot({ LINKS_BOT_TOKEN: "", SHORT_PAGES: "2", SHORT_PAGE_WAIT: "3" });
  try {
    const su = await call("POST", "/api/auth/signup", { body: { email: "v@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "6.6.6.8" } });
    const mk = await call("POST", "/api/me/links", { body: { url: "https://example.com/v", agree: true }, headers: { authorization: "Bearer " + su.json.token, "x-forwarded-for": "6.6.6.8" } });
    const html = await (await realFetch(base + "/" + mk.json.code + "?p=2")).text();
    const cfgJ = JSON.parse(/<script type="application\/json" id="cfg">([\s\S]*?)<\/script>/.exec(html)[1]);
    assert.equal(cfgJ.pages, 2); assert.equal(cfgJ.pw, 3); assert.deepEqual(cfgJ.ads.tags, [{ src: "https://quge5.com/88/tag.min.js", zone: "326926" }]);
    assert.match(html, /<meta name="monetag" content="0646b13f20cd5e26102827a58b1b4439">/);
    const sw = await realFetch(base + "/sw.js"); const swt = await sw.text();
    assert.equal(sw.status, 200); assert.match(sw.headers.get("content-type"), /javascript/); assert.equal(sw.headers.get("content-security-policy"), null);
    assert.equal(swt, 'self.options = {\n    "domain": "5gvci.com",\n    "zoneId": 12554491\n}\nself.lary = ""\nimportScripts(\'https://5gvci.com/act/files/service-worker.min.js?r=sw\')\n');
    const h = { "x-forwarded-for": "8.8.1.1" };
    const st = await call("GET", `/api/go/${mk.json.code}/start`, { headers: h });
    const ans = [...st.json.captcha.matchAll(/<text x="([\d.]+)"[^>]*font-weight="700"[^>]*>([A-Z0-9])<\/text>/g)].map((m) => [Number(m[1]), m[2]]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
    await sleep(200);
    const sv = await call("POST", `/api/go/${mk.json.code}/solve`, { body: { token: st.json.token, answer: ans, env: { vd: "ef".repeat(12), wd: false, sw: 390, sh: 844, tz: "Asia/Kolkata" } }, headers: h });
    assert.equal(sv.json.pages, 2); assert.equal(sv.json.wait, 3);
    await sleep(1500);
    const early = await call("POST", `/api/go/${mk.json.code}/get`, { body: { token: sv.json.token }, headers: h }); assert.equal(early.json.error, "too_early", "page chhod ke seedha nahi");
    await sleep(1800);
    const g = await call("POST", `/api/go/${mk.json.code}/get`, { body: { token: sv.json.token }, headers: h }); assert.equal(g.json.ok, true); assert.equal(g.json.counted, true);
  } finally { server.close(); }
});
