"use strict";
// Copyright by - @asbhaibsr
// v51: blueprint — account security (Argon2id, 2FA, reset, logout-all), link tools, tickets, maintenance, staff roles,
//      API v1, multi-bot + admin bot commands, CSRF, pages
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
const { totp, b32enc } = require("../src/acctx");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { "user-agent": "Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile", "accept-language": "hi-IN,en" };

const realFetch = global.fetch;
const SENT = [];
global.fetch = async (url, opt) => {
  const u = String(url);
  if (u.startsWith("https://api.telegram.org/")) {
    const m = u.split("/").pop(), body = opt && opt.body ? JSON.parse(opt.body) : {};
    SENT.push({ m, body });
    const res = m === "getMe" ? { ok: true, result: { id: 1, is_bot: true, username: "ASBLinksBot" } } : m === "getUpdates" ? (await sleep(50), { ok: true, result: [] }) : m === "getWebhookInfo" ? { ok: true, result: { url: "", pending_update_count: 0 } } : { ok: true, result: { message_id: 1 } };
    return new Response(JSON.stringify(res), { headers: { "content-type": "application/json" } });
  }
  return realFetch(url, opt);
};
async function boot(over = {}) {
  const cfg = load({ APP_SECRET: "t", MAIN_APP_URL: "", PUBLIC_URL: "https://up.example.com", ADMIN_KEY: "a-very-long-admin-key-123", NO_PURGE: "1", LINKS_BOT_TOKEN: "123:abc", ADMIN_TG_ID: "777", SHORT_WAIT_SECONDS: "1", ...over });
  cfg.NO_PURGE = true; cfg.MAIL_TEST = [];
  const store = new MemoryStore(); const app = createApp(store, cfg);
  const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (m, p, { body, headers = {} } = {}) => { const r = await realFetch(base + p, { method: m, headers: { "content-type": "application/json", ...UA, ...headers }, body: body ? JSON.stringify(body) : undefined }); const tx = await r.text(); let j = null; try { j = JSON.parse(tx); } catch (e) {} return { status: r.status, json: j, text: tx, r }; };
  await sleep(30);
  return { app, store, server, call, base, cfg };
}
const last = (m) => [...SENT].reverse().find((x) => x.m === (m || "sendMessage"));
const msg = (id, text, extra) => ({ update_id: Math.floor(Math.random() * 1e9), message: { message_id: 1, from: { id, is_bot: false, first_name: "Ali", username: "ali" }, chat: { id, type: "private" }, date: 1, text, ...(extra || {}) } });
// admin login: ADMIN_KEY + Telegram code (ADMIN_TG_ID ho to OTP zaroori)
async function adminH(call) {
  const l = await call("POST", "/api/admin/login", { body: { key: "a-very-long-admin-key-123" } });
  const code = /<code>(\d{6})<\/code>/.exec([...SENT].reverse().find((x) => x.m === "sendMessage" && /admin login code/.test(x.body.text || "")).body.text)[1];
  const o = await call("POST", "/api/admin/otp", { body: { pid: l.json.pid, code } });
  return { "x-admin-session": o.json.token };
}
const tap = (id, data) => ({ update_id: Math.floor(Math.random() * 1e9), callback_query: { id: "q", from: { id }, message: { chat: { id } }, data } });

test("account: Argon2id, 2FA, logout-all, password reset, Telegram link code", async () => {
  const { app, store, server, call, cfg } = await boot();
  try {
    const su = await call("POST", "/api/auth/signup", { body: { email: "s@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "5.1.1.1" } });
    assert.equal(su.json.ok, true);
    const a = store.accounts.get(su.json.me.id); assert.match(a.pw.a, /^\$argon2id\$/, "Argon2id hash");
    let T = { authorization: "Bearer " + su.json.token };
    // 2FA
    const st = await call("POST", "/api/me/2fa/setup", { headers: T }); assert.match(st.json.secret, /^[A-Z2-7]+$/); assert.match(st.json.svg, /<svg/);
    assert.equal((await call("POST", "/api/me/2fa/enable", { body: { code: "000000" }, headers: T })).json.error, "bad_code");
    assert.equal((await call("POST", "/api/me/2fa/enable", { body: { code: totp(st.json.secret) }, headers: T })).json.ok, true);
    assert.equal((await call("POST", "/api/auth/login", { body: { email: "s@d.co", password: "secret1" } })).json.error, "need_2fa");
    assert.equal((await call("POST", "/api/auth/login", { body: { email: "s@d.co", password: "secret1", code: "123456" } })).json.error, "bad_code");
    const lg = await call("POST", "/api/auth/login", { body: { email: "s@d.co", password: "secret1", code: totp(st.json.secret) } }); assert.equal(lg.json.ok, true);
    const sec = await call("GET", "/api/me/security", { headers: T }); assert.equal(sec.json.twofa, true); assert.ok(sec.json.logins.length >= 1);
    // logout-all: purana token band
    const lo = await call("POST", "/api/me/logout-all", { headers: T }); assert.equal(lo.json.ok, true);
    assert.equal((await call("GET", "/api/me/security", { headers: T })).status, 401, "purana token band");
    T = { authorization: "Bearer " + lo.json.token }; assert.equal((await call("GET", "/api/me/security", { headers: T })).status, 200);
    // forgot -> mail -> reset
    assert.equal((await call("POST", "/api/auth/forgot", { body: { email: "nobody@d.co" } })).json.ok, true, "account na ho tab bhi ok");
    await call("POST", "/api/auth/forgot", { body: { email: "s@d.co" } });
    const ml = cfg.MAIL_TEST.find((m) => /naya password/i.test(m.subject)); assert.ok(ml, "reset mail gaya");
    const rt = /#\/reset\/([^"<\s]+)/.exec(ml.html)[1];
    const rs = await call("POST", "/api/auth/reset", { body: { t: rt, password: "newpass9" } }); assert.equal(rs.json.ok, true);
    assert.equal((await call("POST", "/api/auth/reset", { body: { t: rt, password: "again99" } })).json.error, "expired", "ek hi baar chalta hai");
    assert.equal((await call("GET", "/api/me/security", { headers: T })).status, 401, "reset ke baad sab logout");
    // email verify
    T = { authorization: "Bearer " + rs.json.token };
    await call("POST", "/api/me/email/verify", { headers: T }); const vm = cfg.MAIL_TEST.find((m) => /verify/i.test(m.subject));
    const vt = /#\/verify\/([^"<\s]+)/.exec(vm.html)[1]; assert.equal((await call("POST", "/api/auth/verify", { body: { t: vt } })).json.ok, true);
    assert.equal((await call("GET", "/api/me/security", { headers: T })).json.emailVerified, true);
    // Telegram jodo code -> bot /link
    const code = (await call("POST", "/api/me/tg/code", { headers: T })).json.code; assert.match(code, /^[A-F0-9]{8}$/);
    await app.locals.linksBot.onUpdate(msg(501, "/link " + code)); assert.match(last().body.text, /jud gaya/);
    assert.equal((await store.getAccountByTg(501))._id, su.json.me.id);
    await app.locals.linksBot.onUpdate(msg(502, "/link " + code)); assert.match(last().body.text, /galat ya purana/, "code ek baar");
    // brute force: 8 galat = taala
    for (let i = 0; i < 8; i++) await call("POST", "/api/auth/login", { body: { email: "s@d.co", password: "bad" + i }, headers: { "x-forwarded-for": "5.2.2." + i } });
    assert.equal((await call("POST", "/api/auth/login", { body: { email: "s@d.co", password: "newpass9" }, headers: { "x-forwarded-for": "5.3.3.3" } })).status, 429);
  } finally { server.close(); }
});

test("links: off, password, alias, folder, QR, analytics, bulk, blocklist, CSRF", async () => {
  const { app, store, server, call } = await boot();
  try {
    const su = await call("POST", "/api/auth/signup", { body: { email: "l@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "5.1.1.2" } });
    const T = { authorization: "Bearer " + su.json.token }, A = await adminH(call);
    const mk = await call("POST", "/api/me/links", { body: { url: "https://example.com/a", title: "Movie", agree: true }, headers: T }); assert.equal(mk.json.ok, true);
    const c = mk.json.code;
    // off
    await call("PATCH", "/api/me/links/" + c, { body: { off: true }, headers: T });
    assert.equal((await call("GET", "/api/go/" + c + "/start")).json.error, "disabled");
    await call("PATCH", "/api/me/links/" + c, { body: { off: false, password: "abc123", folder: "Movies", fav: true }, headers: T });
    assert.equal((await call("GET", "/api/go/" + c + "/start")).json.error, "need_password");
    assert.equal((await call("GET", "/api/go/" + c + "/start?p=nope")).json.error, "wrong_password");
    assert.equal((await call("GET", "/api/go/" + c + "/start?p=abc123")).json.ok, true);
    // alias
    const al = await call("PATCH", "/api/me/links/" + c, { body: { alias: "my-film" }, headers: T }); assert.equal(al.json.ok, true); assert.equal(al.json.link.code, "my-film");
    assert.equal((await call("GET", "/api/go/" + c + "/start")).status, 404, "purana code band");
    assert.equal((await call("GET", "/api/go/my-film/start?p=abc123")).json.ok, true, "password naye naam par bhi");
    const all = await call("GET", "/api/me/links-all", { headers: T }); assert.deepEqual(all.json.folders, ["Movies"]); assert.equal(all.json.links[0].fav, true);
    // QR sirf apne short link ka
    const qr = await call("GET", "/api/qr?u=" + encodeURIComponent("https://up.example.com/my-film")); assert.equal(qr.status, 200); assert.match(qr.text, /<svg/);
    assert.equal((await call("GET", "/api/qr?u=" + encodeURIComponent("https://evil.com/x"))).status, 400);
    // analytics
    await app.locals.shortFlush(); const an = await call("GET", "/api/me/analytics", { headers: T }); assert.equal(an.json.ok, true); assert.ok(an.json.stats.c >= 1);
    const ld = await call("GET", "/api/me/links/my-film", { headers: T }); assert.equal(ld.json.ok, true);
    // bulk
    const bk = await call("POST", "/api/me/links/bulk", { body: { urls: ["https://example.com/1", "https://example.com/2", "javascript:x"] }, headers: T });
    assert.equal(bk.json.rows.filter((r) => r.short).length, 2); assert.equal(bk.json.rows.filter((r) => r.error).length, 1);
    // delete
    assert.equal((await call("DELETE", "/api/me/links/" + bk.json.rows[0].short.split("/").pop(), { headers: T })).json.ok, true);
    // blocklist (admin)
    assert.equal((await call("POST", "/api/admin/domains", { body: { domain: "bad-site.com", list: "block" }, headers: A })).json.ok, true);
    assert.equal((await call("POST", "/api/me/links", { body: { url: "https://www.bad-site.com/x", agree: true }, headers: T })).json.error, "blocked_domain");
    assert.equal((await call("POST", "/api/me/links", { body: { url: "https://1.2.3.4/x", agree: true }, headers: T })).json.error, "ip_url");
    // CSRF: doosri website se likhna mana
    assert.equal((await call("PATCH", "/api/me/links/my-film", { body: { off: true }, headers: { ...T, origin: "https://evil.com" } })).status, 403);
    // public report form
    const rp = await call("POST", "/api/public/report", { body: { kind: "abuse", link: "https://up.example.com/my-film", text: "Ye scam hai" } }); assert.match(rp.json.id, /^R/);
    assert.equal((await store.getPost("my-film")).reports, 1);
  } finally { server.close(); }
});

test("tickets, maintenance, site editor, staff roles, audit log", async () => {
  const { app, store, server, call } = await boot();
  try {
    const su = await call("POST", "/api/auth/signup", { body: { email: "t@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "5.1.1.3" } });
    const T = { authorization: "Bearer " + su.json.token }, A = await adminH(call);
    const tk = await call("POST", "/api/me/tickets", { body: { subject: "Withdraw", text: "Mera paisa nahi aaya" }, headers: T }); assert.match(tk.json.ticket.id, /^T/);
    assert.equal((await call("POST", "/api/admin/tickets/" + tk.json.ticket.id, { body: { text: "Kal tak aa jayega" }, headers: A })).json.ok, true);
    const mine = await call("GET", "/api/me/tickets", { headers: T }); assert.equal(mine.json.rows[0].status, "pending"); assert.equal(mine.json.rows[0].msgs.length, 2);
    // site editor + maintenance
    assert.equal((await call("POST", "/api/admin/settings", { body: { brand: "ASB Links", c1: "#642BDB", heroTitle: "Short karo", maint: true, maintMsg: "1 ghanta" }, headers: A })).json.ok, true);
    const si = await call("GET", "/api/site"); assert.equal(si.json.site.maint, true); assert.equal(si.json.site.c1, "#642BDB");
    assert.equal((await call("POST", "/api/auth/signup", { body: { email: "m@d.co", password: "secret1", agree: true } })).status, 503, "maintenance me naya account nahi");
    await call("POST", "/api/admin/settings", { body: { maint: false }, headers: A });
    // announcements
    await call("POST", "/api/admin/announce", { body: { title: "Naya feature", text: "QR code aa gaya" }, headers: A });
    assert.equal((await call("GET", "/api/announcements")).json.rows[0].title, "Naya feature");
    // staff: support role
    assert.equal((await call("POST", "/api/admin/staff", { body: { tg: "888", role: "support" }, headers: A })).json.ok, true);
    const sr = await call("GET", "/api/admin/staff", { headers: A }); assert.equal(sr.json.rows[0].role, "support");
    const logs = await call("GET", "/api/admin/logs", { headers: A }); assert.ok(logs.json.rows.some((l) => /staff/.test(l.path)), "audit log me staff badla");
    assert.ok(!JSON.stringify(logs.json.rows).includes("secret1"), "password log me nahi");
    // user search + adjust (ledger)
    const us = await call("GET", "/api/admin/users?q=t@d.co", { headers: A }); assert.equal(us.json.rows[0].id || us.json.rows[0]._id, su.json.me.id);
    assert.equal((await call("POST", "/api/admin/adjust", { body: { id: su.json.me.id, usd: 1.5, note: "bonus test" }, headers: A })).json.ok, true);
    const ud = await call("GET", "/api/admin/users/" + su.json.me.id, { headers: A }); assert.equal(ud.json.money.adjust, 1.5); assert.equal(ud.json.ledger[0].note, "bonus test");
  } finally { server.close(); }
});

test("staff login by Telegram + role permissions", async () => {
  const b2 = await boot();
  try {
    await b2.call("POST", "/api/admin/staff", { body: { tg: "888", role: "support" }, headers: await adminH(b2.call) });
    const sl = await b2.call("POST", "/api/admin/staff-login", { body: { tg: "888" } }); assert.equal(sl.json.ok, true, JSON.stringify(sl.json));
    const code = /<code>(\d{6})<\/code>/.exec(last().body.text)[1]; assert.equal(last().body.chat_id, "888");
    const ot = await b2.call("POST", "/api/admin/otp", { body: { pid: sl.json.pid, code } }); assert.equal(ot.json.role, "support");
    const S = { "x-admin-session": ot.json.token };
    assert.equal((await b2.call("GET", "/api/admin/tickets", { headers: S })).status, 200, "support tickets dekh sakta");
    assert.equal((await b2.call("GET", "/api/admin/withdrawals", { headers: S })).status, 403, "support withdraw nahi");
    assert.equal((await b2.call("POST", "/api/admin/settings", { body: { maint: true }, headers: S })).status, 403, "support settings nahi");
    assert.equal((await b2.call("POST", "/api/admin/staff-login", { body: { tg: "999" } })).status, 403, "anjaan id nahi");
  } finally { b2.server.close(); }
});

test("API v1: Bearer, idempotency, read scope, stats, me", async () => {
  const { server, call } = await boot();
  try {
    const su = await call("POST", "/api/auth/signup", { body: { email: "v@d.co", password: "secret1", agree: true }, headers: { "x-forwarded-for": "5.1.1.4" } });
    const T = { authorization: "Bearer " + su.json.token };
    const key = (await call("POST", "/api/me/apikey/new", { headers: T })).json.key;
    const ki = await call("GET", "/api/me/apikey", { headers: T }); assert.equal(ki.json.key, undefined); assert.equal(ki.json.last4, key.slice(-4));
    const K = { authorization: "Bearer " + key };
    assert.equal((await call("POST", "/api/v1/shorten", { body: { url: "https://example.com/v" }, headers: { authorization: "Bearer " + "0".repeat(40) } })).status, 401);
    const s1 = await call("POST", "/api/v1/shorten", { body: { url: "https://example.com/v1" }, headers: { ...K, "idempotency-key": "abc" } }); assert.equal(s1.json.ok, true);
    const s2 = await call("POST", "/api/v1/shorten", { body: { url: "https://example.com/v2" }, headers: { ...K, "idempotency-key": "abc" } }); assert.equal(s2.json.code, s1.json.code, "same idempotency key = same answer");
    assert.equal((await call("GET", "/api/v1/links", { headers: { "x-api-key": key } })).json.links.length, 1);
    assert.equal((await call("GET", "/api/v1/links/" + s1.json.code + "/stats", { headers: K })).json.ok, true);
    assert.equal((await call("GET", "/api/v1/me", { headers: K })).json.rate_per_1000_usd, 2);
    await call("POST", "/api/me/apicfg", { body: { read: false }, headers: T });
    assert.equal((await call("GET", "/api/v1/links", { headers: K })).json.error, "scope_read_disabled");
    assert.equal((await call("POST", "/api/me/apikey/revoke", { headers: T })).json.ok, true);
    assert.equal((await call("POST", "/api/v1/shorten", { body: { url: "https://example.com/v3" }, headers: K })).status, 401, "revoke ke baad band");
  } finally { server.close(); }
});

test("bot: user commands, support ticket, admin commands with confirm, multi-bot API, pages", async () => {
  const { app, store, server, call } = await boot();
  try {
    const LB = app.locals.linksBot; await sleep(30);
    await LB.onUpdate(msg(9, "/start")); assert.match(last().body.text, /ASB Links/);
    const kb = JSON.stringify(last().body.reply_markup.inline_keyboard); assert.match(kb, /Dashboard/); assert.match(kb, /Support/); assert.match(kb, /Help center/);
    await LB.onUpdate(msg(9, "https://example.com/bot1")); assert.match(last().body.text, /Short link taiyaar/);
    for (const [c, re] of [["/account", /🆔/], ["/links", /naye links/], ["/toplinks", /Top links/], ["/history", /14 din/], ["/balance", /Balance/], ["/referral", /Dost laao/], ["/privacy", /privacy/], ["/website", /up\.example\.com/], ["/help", /Madad/], ["/api", /API key/]])
      { await LB.onUpdate(msg(9, c)); assert.match(last().body.text, re, c); }
    await LB.onUpdate(tap(9, "l:en")); assert.match(last().body.text, /Language: English/);
    await LB.onUpdate(tap(9, "m:help")); assert.match(last().body.text, /^❓ <b>Help<\/b>/);
    await LB.onUpdate(tap(9, "l:hi"));
    // duplicate message 4 sec ke andar ignore
    const n0 = SENT.length; await LB.onUpdate(msg(9, "/myid")); await LB.onUpdate(msg(9, "/myid")); assert.equal(SENT.filter((x, i) => i >= n0 && x.m === "sendMessage").length, 1);
    // support ticket from bot
    await LB.onUpdate(msg(9, "/support mera withdraw nahi aaya")); const tid = /Ticket <b>(T\w+)<\/b>/.exec(last().body.text)[1];
    // admin (ADMIN_TG_ID=777) replies from bot
    await LB.onUpdate(msg(777, "/tickets")); assert.match(last().body.text, new RegExp(tid));
    await LB.onUpdate(msg(777, "/reply " + tid + " kal tak aa jayega")); assert.match(last().body.text, /Jawab bhej diya/);
    assert.ok(SENT.some((x) => x.body.chat_id === 9 && /ka jawab/.test(x.body.text || "")), "user ko jawab gaya");
    // admin ban with confirm
    const u9 = await store.getAccountByTg(9);
    await LB.onUpdate(msg(777, "/ban " + u9._id + " spam")); const cf = last().body.reply_markup.inline_keyboard[0][0].callback_data; assert.match(cf, /^cf:/);
    await LB.onUpdate(tap(9, cf)); assert.match(last().body.text, /Purana button/, "doosra user confirm nahi kar sakta");
    await LB.onUpdate(msg(777, "/ban " + u9._id + " spam bot")); await LB.onUpdate(tap(777, last().body.reply_markup.inline_keyboard[0][0].callback_data));
    assert.equal((await store.getAccount(u9._id)).banned, true);
    await LB.onUpdate(msg(9, "/stats")); assert.match(last().body.text, /band hai/);
    // non-admin can't use admin commands
    await LB.onUpdate(msg(12, "/sstats")); assert.doesNotMatch(last().body.text, /Site stats/);
    await LB.onUpdate(msg(777, "/sstats")); assert.match(last().body.text, /Site stats/);
    await LB.onUpdate(msg(777, "/health")); assert.match(last().body.text, /Health/);
    await LB.onUpdate(msg(777, "/maintenance on")); await LB.onUpdate(tap(777, last().body.reply_markup.inline_keyboard[0][0].callback_data));
    assert.equal((await store.col("settings").get("site")).maint, true);
    const lg = await store.col("admin_logs").find({}, { limit: 50 }); assert.ok(lg.some((l) => l.act === "maintenance"), "bot admin kaam audit log me");
    // multi-bot API: token kabhi bahar nahi
    const AH = await adminH(call);
    const bl = await call("GET", "/api/admin/bots", { headers: AH }); assert.equal(bl.json.bots.length, 1); assert.ok(!JSON.stringify(bl.json).includes("123:abc"));
    const nb = await call("POST", "/api/admin/bots", { body: { token: "5555555:" + "x".repeat(35), name: "Bot 2" }, headers: AH }); assert.equal(nb.json.ok, true, nb.status + JSON.stringify(nb.json));
    const row = await store.col("bot_configs").get(nb.json.id); assert.ok(!String(row.tok).includes("xxxxx"), "token DB me band (encrypted)");
    assert.equal((await call("GET", "/api/admin/bots", { headers: AH })).json.bots.length, 2);
    // pages
    for (const p of ["/help", "/contact", "/privacy", "/disclaimer", "/report", "/about", "/blog"]) { const r = await call("GET", p, { headers: { accept: "text/html" } }); assert.equal(r.status, 200, p); assert.match(r.text, /Copyright by - @asbhaibsr/); }
    const nf = await call("GET", "/kuchbhi/nahi", { headers: { accept: "text/html" } }); assert.equal(nf.status, 404); assert.match(nf.text, /<html/);
  } finally { server.close(); }
});
