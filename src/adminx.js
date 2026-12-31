"use strict";
/* Copyright by - @asbhaibsr
   v51 · Admin ke saare module + support tickets + site settings
   - Overview, users (khojo, dekho, ban/unban, balance sudhaar = ledger), links (khojo, band/chalu, delete), staff (roles), audit logs
   - Support tickets: user (website / bot) ticket banata hai, admin jawab deta hai, status open / pending / resolved, photo link
   - Settings: maintenance mode, announcement (website + "Updates" page), site editor (naam, rang, hero text, footer, banner, logo)
   - Backup: accounts / withdrawals / ledger / tickets / settings ka .jsonl.gz Telegram log channel par (roz + jab chaho)
   - Error alert: server crash jaisi galti Asad ko Telegram par (10 min me ek) */
const zlib = require("zlib");
const { newId, limiter } = require("./security");

const ROLES = ["super", "mod", "support", "finance"];
function mount(app, store, cfg, h) {
  const { jsonBody, ipOf, need, isAdmin, notify, hub, money, short, adm } = h;
  const clean = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b-\u001f<>]/g, " ").trim().slice(0, n);
  const T = store.col("tickets"), SET = store.col("settings"), LED = store.col("ledger"), STAFF = store.col("staff"), LOG = store.col("admin_logs"), ANN = store.col("announcements");
  if (store.db) { T.c.createIndex({ acct: 1, upd: -1 }).catch(() => {}); T.c.createIndex({ status: 1, upd: -1 }).catch(() => {}); LED.c.createIndex({ acct: 1 }).catch(() => {}); LOG.c.createIndex({ at: -1 }).catch(() => {}); LOG.c.createIndex({ at: 1 }, { expireAfterSeconds: 180 * 86400 }).catch(() => {}); }

  /* ---------- staff roles ---------- */
  let STF = new Map();
  async function loadStaff() { try { STF = new Map((await STAFF.find({}, { limit: 200 })).map((x) => [String(x._id), x.role])); } catch (e) {} }
  loadStaff(); setInterval(loadStaff, 60e3).unref();
  const staffRole = (tg) => (cfg.ADMIN_TG_ID && String(tg) === String(cfg.ADMIN_TG_ID) ? "owner" : STF.get(String(tg)) || null);

  /* ---------- site settings (cache 30 sec) ---------- */
  let SITE = { at: 0, v: {} };
  async function site() { if (Date.now() - SITE.at < 30e3) return SITE.v; try { SITE = { at: Date.now(), v: (await SET.get("site")) || {} }; } catch (e) { SITE.at = Date.now(); } return SITE.v; }
  const PUB_KEYS = ["brand", "c1", "c2", "heroTitle", "heroSub", "footer", "banner", "bannerLink", "logo", "announce", "maint", "maintMsg", "tgSupport"];
  app.get("/api/site", async (req, res) => { const s = await site(); const o = {}; PUB_KEYS.forEach((k) => { if (s[k] != null && s[k] !== "") o[k] = s[k]; }); res.set("Cache-Control", "public, max-age=30").json({ ok: true, site: o }); });
  // maintenance: links khulte rahenge, lekin naya account / naya link / withdraw band (app.js isse sabse pehle lagata hai)
  const maintMw = (async (req, res, next) => {
    if (req.method === "GET" || !/^\/api\/(me|auth|public\/quick)/.test(req.path) || /^\/api\/admin/.test(req.path)) return next();
    const s = await site(); if (!s.maint) return next();
    res.status(503).json({ ok: false, error: "maintenance", msg: s.maintMsg || "" });
  });
  /* ---------- v77: 💰 Rate panel (Asad: "1 rupaye ka rate badhana ho to samajh nahi aata") — Koyeb env chhede bina, admin panel se.
     DB settings "rates" me save, turant lagta hai (restart nahi). Koyeb wala value = default (↩ wapas). Sirf owner / super. */
  const RATE_KEYS = { SHORT_PER_1000_USD: [0.05, 25], PAYOUT_PER_VIEW_USD: [0.00005, 0.05], REF_PCT: [0, 30], MIN_WITHDRAW_USD: [1, 50], ADV_CPM_USD: [0.05, 25], INR_PER_USD: [50, 150] };
  if (!(Number(cfg.INR_PER_USD) > 0)) cfg.INR_PER_USD = 85;          // sirf ₹ dikhane ke liye (paisa $ me hi chalta hai)
  const RATE_DEF = {}; for (const k of Object.keys(RATE_KEYS)) RATE_DEF[k] = Number(cfg[k]);
  const ratesNow = () => { const o = {}; for (const k of Object.keys(RATE_KEYS)) o[k] = Number(cfg[k]); return o; };
  function applyRates(v) {
    for (const [k, [lo, hi]] of Object.entries(RATE_KEYS)) { const n = Number((v || {})[k]); cfg[k] = Number.isFinite(n) && n >= lo && n <= hi ? n : RATE_DEF[k]; }
    (cfg._rateHooks || []).forEach((f) => { try { f(); } catch (e) {} });
  }
  SET.get("rates").then((v) => { if (v) applyRates(v); }).catch(() => {});
  app.get("/api/admin/rates", (req, res) => res.json({ ok: true, now: ratesNow(), def: RATE_DEF, range: RATE_KEYS }));
  app.post("/api/admin/rates", jsonBody, async (req, res) => {
    const b = req.body || {};
    if (b.reset) { await SET.update("rates", { $set: { ...RATE_DEF, at: Date.now() } }, true); applyRates(RATE_DEF); return res.json({ ok: true, now: ratesNow() }); }
    const set = {};
    for (const [k, [lo, hi]] of Object.entries(RATE_KEYS)) {
      if (b[k] == null) continue;
      const n = Number(b[k]);
      if (!Number.isFinite(n) || n < lo || n > hi) return res.status(400).json({ ok: false, error: "range", key: k, min: lo, max: hi });
      set[k] = Math.round(n * 1e6) / 1e6;
    }
    if (!Object.keys(set).length) return res.status(400).json({ ok: false, error: "empty" });
    await SET.update("rates", { $set: { ...set, at: Date.now() } }, true);
    applyRates({ ...ratesNow(), ...((await SET.get("rates")) || {}) });
    res.json({ ok: true, now: ratesNow() });
  });
  app.get("/api/admin/settings", async (req, res) => res.json({ ok: true, site: await site() }));
  app.post("/api/admin/settings", jsonBody, async (req, res) => {
    const b = req.body || {}, set = {};
    const T1 = { brand: 30, heroTitle: 80, heroSub: 200, footer: 200, banner: 160, maintMsg: 200, announce: 300 };
    for (const [k, n] of Object.entries(T1)) if (b[k] != null) set[k] = clean(b[k], n);
    for (const k of ["c1", "c2"]) if (b[k] != null) set[k] = /^#[0-9a-fA-F]{6}$/.test(b[k]) ? b[k] : "";
    for (const k of ["logo", "bannerLink", "tgSupport"]) if (b[k] != null) set[k] = /^https:\/\/[^\s<>"']{4,300}$/.test(b[k]) || b[k] === "" ? b[k] : "";
    if (b.maint != null) { set.maint = !!b.maint; if (notify) notify.send(set.maint ? "🛠 Maintenance mode CHALU" : "✅ Maintenance mode band"); }
    await SET.update("site", { $set: set }, true); SITE.at = 0; res.json({ ok: true, site: await site() });
  });

  /* ---------- announcements (website par "Updates" + bot broadcast) ---------- */
  app.get("/api/announcements", async (req, res) => res.set("Cache-Control", "public, max-age=60").json({ ok: true, rows: (await ANN.find({}, { sort: { at: -1 }, limit: 30 })).map((x) => ({ id: x._id, title: x.title, text: x.text, at: x.at })) }));
  app.post("/api/admin/announce", jsonBody, async (req, res) => {
    const b = req.body || {}, title = clean(b.title, 100), text = clean(b.text, 3000);
    if (title.length < 3) return res.status(400).json({ ok: false, error: "bad" });
    const d = { _id: newId(8), title, text, at: Date.now() }; await ANN.insert(d);
    let sent = 0; if (b.broadcast && hub.broadcast) sent = await hub.broadcast("📢 <b>" + esc(title) + "</b>\n\n" + esc(text));
    res.json({ ok: true, id: d._id, queued: sent });
  });
  app.post("/api/admin/announce/:id/delete", async (req, res) => { await ANN.del(String(req.params.id)); res.json({ ok: true }); });
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  /* ---------- overview ---------- */
  app.get("/api/admin/overview", async (req, res) => {
    const day = new Date(Date.now() + cfg.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
    const [users, pend, tickets, ps] = await Promise.all([store.countAccounts({}), store.adminWithdrawals("pending"), T.count({ status: { $in: ["open", "pending"] } }), store.publicStats()]);
    const td = (await store.col("astat").sum({ day }, null, ["v", "c"]))[0] || {};
    res.json({ ok: true, users, links: ps.links, views: ps.views, today: { v: td.v || 0, c: td.c || 0 },
      pendingWd: pend.length, pendingUsd: Math.round(pend.reduce((x, w) => x + w.usd, 0) * 100) / 100, openTickets: tickets, mem: Math.round(process.memoryUsage().rss / 1048576), up: Math.round(process.uptime()), role: req.admin && req.admin.role });
  });

  /* ---------- users ---------- */
  const userPub = (a) => ({ id: a._id, name: a.name, email: a.email, tg: a.tg || null, tgUser: a.tgUser || "", at: a.createdAt, seen: a.lastSeen || 0, banned: !!a.banned, ref: a.refBy || null, refFlag: a.refFlag || null, ev: !!a.ev, twofa: !!(a.totp && a.totp.on), pay: a.pay ? a.pay.method : "", sv: a.sv || 0 });
  app.get("/api/admin/users", async (req, res) => {
    const q = String(req.query.q || "").trim().slice(0, 60), skip = Math.max(0, Number(req.query.skip) || 0);
    let f = {};
    if (q) f = /^\d{4,15}$/.test(q) ? { tg: Number(q) } : /@/.test(q) ? { email: q.toLowerCase() } : /^[A-Za-z0-9_-]{9}$/.test(q) ? { _id: q } : { name: { $regex: q.replace(/[^\p{L}\p{N} ]/gu, ""), $options: "i" } };
    const rows = await store.allAccounts(f, { skip, limit: 50 });
    res.json({ ok: true, total: await store.countAccounts(f), rows: rows.map(userPub) });
  });
  app.get("/api/admin/users/:id", async (req, res) => {
    const a = await store.getAccount(String(req.params.id)); if (!a) return res.status(404).json({ ok: false });
    const links = (await store.listByAcct(a._id)).filter((p) => p.kind === "short").slice(0, 50).map((p) => ({ code: p._id, link: p.link, views: p.views || 0, clicks: p.clicks || 0, off: !!p.off, hidden: !!p.hidden }));
    res.json({ ok: true, user: userPub(a), money: await money(a), links, ledger: await LED.find({ acct: a._id }, { sort: { at: -1 }, limit: 50 }), wd: (await store.listWithdrawals(a._id)).slice(0, 20), logins: (a.logins || []).slice(-5) });
  });
  app.post("/api/admin/ban", jsonBody, async (req, res) => {
    const b = req.body || {}, a = await store.getAccount(String(b.id || "")); if (!a) return res.status(404).json({ ok: false });
    const ban = b.ban !== false; await store.updateAccount(a._id, { banned: ban, banNote: clean(b.note, 120) });
    if (a.tg && hub.userMsg) hub.userMsg(a.tg, ban ? "🚫 Aapka ASB Links account band kiya gaya." + (b.note ? "\nWajah: " + esc(clean(b.note, 120)) : "") : "✅ Aapka ASB Links account wapas chalu kar diya gaya.").catch(() => {});
    res.json({ ok: true });
  });
  app.post("/api/admin/adjust", jsonBody, async (req, res) => {        // balance sudhaar — hamesha ledger me likha jaata hai
    const b = req.body || {}, a = await store.getAccount(String(b.id || "")), usd = Math.round(Number(b.usd) * 1e6) / 1e6, note = clean(b.note, 160);
    if (!a) return res.status(404).json({ ok: false }); if (!usd || Math.abs(usd) > 1000 || note.length < 3) return res.status(400).json({ ok: false, error: "bad" });
    await LED.insert({ _id: newId(10), acct: a._id, usd, note, by: String((req.admin || {}).who || "admin"), at: Date.now() });
    if (a.tg && hub.userMsg) hub.userMsg(a.tg, "💰 Aapke balance me sudhaar: " + (usd > 0 ? "+" : "") + "$" + usd + "\n" + esc(note)).catch(() => {});
    res.json({ ok: true, money: await money(a) });
  });

  /* ---------- links (admin) ---------- */
  app.get("/api/admin/links", async (req, res) => {
    const q = String(req.query.q || "").trim(); if (!/^[A-Za-z0-9_-]{6,32}$/.test(q)) return res.json({ ok: true, rows: [] });
    const p = await store.getPost(q); res.json({ ok: true, rows: p && p.kind === "short" ? [{ code: p._id, link: p.link, acct: p.acct, views: p.views || 0, clicks: p.clicks || 0, sus: p.sus || 0, off: !!p.off, hidden: !!p.hidden, flag: !!p.flag, at: p.createdAt, reports: p.reports || 0 }] : [] });
  });
  app.post("/api/admin/links/:id/delete", async (req, res) => { await store.delShort(String(req.params.id)); short.dropLink(String(req.params.id)); res.json({ ok: true }); });

  /* ---------- staff ---------- */
  app.get("/api/admin/staff", async (req, res) => res.json({ ok: true, roles: ROLES, rows: await STAFF.find({}, { limit: 200 }) }));
  app.post("/api/admin/staff", jsonBody, async (req, res) => {
    const b = req.body || {}, tg = String(b.tg || "").trim();
    if (!/^\d{3,15}$/.test(tg)) return res.status(400).json({ ok: false, error: "bad" });
    if (b.remove) await STAFF.del(tg); else { if (!ROLES.includes(b.role)) return res.status(400).json({ ok: false, error: "bad_role" }); await STAFF.update(tg, { $set: { role: b.role, name: clean(b.name, 40), at: Date.now() } }, true); }
    await loadStaff(); res.json({ ok: true });
  });
  app.get("/api/me/ledger", async (req, res) => { const a = await need(req, res); if (!a) return; res.json({ ok: true, rows: (await LED.find({ acct: a._id }, { sort: { at: -1 }, limit: 100 })).map((l) => ({ usd: l.usd, note: l.note, at: l.at })) }); });
  app.get("/api/admin/logs", async (req, res) => res.json({ ok: true, rows: await LOG.find({}, { sort: { at: -1 }, limit: 100 }) }));

  /* ---------- support tickets ---------- */
  const rlT = limiter({ windowMs: 3600e3, max: 15, key: (r) => "tk|" + ipOf(r) });
  const okImg = (u) => (/^https:\/\/[^\s<>"']{8,400}$/.test(String(u || "")) ? String(u) : "");
  const tPub = (t, admin) => ({ id: t._id, subject: t.subject, status: t.status, at: t.at, upd: t.upd, msgs: (t.msgs || []).map((m) => ({ from: m.from, text: m.text, img: m.img || "", tgImg: !!m.tgf, at: m.at })), ...(admin ? { acct: t.acct, name: t.name || "", tg: t.tg || null, link: t.link || "" } : {}) });
  async function createTicket(a, subject, text, img, link, tgf) {
    const open = await T.count({ acct: a._id, status: { $in: ["open", "pending"] } }); if (open >= 5) return { error: "too_many_tickets" };
    const now = Date.now(), d = { _id: "T" + newId(6).toUpperCase().replace(/[^A-Z0-9]/g, "X"), acct: a._id, name: a.name || "", tg: a.tg || null, subject: clean(subject, 100) || "Madad", status: "open", at: now, upd: now, link: clean(link, 300), msgs: [{ from: "user", text: clean(text, 2000), img: okImg(img), tgf: tgf || "", at: now }] };
    await T.insert(d);
    if (notify) notify.send("🎫 <b>Naya ticket " + d._id + "</b>\n" + esc(d.subject) + "\n" + esc(d.msgs[0].text.slice(0, 200)) + "\nJawab: bot me /reply " + d._id + " text");
    return { ok: true, t: d };
  }
  async function replyTicket(id, from, text, img, tgf, acct) {
    const t = await T.get(String(id)); if (!t || (acct && t.acct !== acct)) return { error: "not_found" };
    const m = { from, text: clean(text, 2000), img: okImg(img), tgf: tgf || "", at: Date.now() };
    if (!m.text && !m.img && !m.tgf) return { error: "empty" };
    await T.update(t._id, { $push: { msgs: { $each: [m], $slice: -100 } }, $set: { upd: m.at, status: from === "admin" ? "pending" : "open" } });
    if (from === "admin") { const a = await store.getAccount(t.acct); if (a && a.tg && hub.userMsg) hub.userMsg(a.tg, "🎫 <b>Ticket " + t._id + " ka jawab</b>\n" + esc(m.text) + "\n\nJawab dene ke liye: /ticket " + t._id + " aapka text").catch(() => {}); }
    else if (notify) notify.send("🎫 <b>Ticket " + t._id + "</b> par user ka jawab:\n" + esc(m.text.slice(0, 300)));
    return { ok: true };
  }
  app.get("/api/me/tickets", async (req, res) => { const a = await need(req, res); if (!a) return; res.json({ ok: true, rows: (await T.find({ acct: a._id }, { sort: { upd: -1 }, limit: 50 })).map((t) => tPub(t)) }); });
  app.post("/api/me/tickets", rlT, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return; const b = req.body || {};
    if (clean(b.text, 2000).length < 5) return res.status(400).json({ ok: false, error: "empty" });
    const r = await createTicket(a, b.subject, b.text, b.img, b.link); if (r.error) return res.status(400).json({ ok: false, error: r.error });
    res.json({ ok: true, ticket: tPub(r.t) });
  });
  app.post("/api/me/tickets/:id", rlT, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return; const b = req.body || {};
    if (b.close) { const t = await T.get(String(req.params.id)); if (!t || t.acct !== a._id) return res.status(404).json({ ok: false }); await T.update(t._id, { $set: { status: "resolved", upd: Date.now() } }); return res.json({ ok: true }); }
    const r = await replyTicket(req.params.id, "user", b.text, b.img, "", a._id); if (r.error) return res.status(400).json({ ok: false, error: r.error }); res.json({ ok: true });
  });
  // bina login: abuse report / contact (public form)
  app.post("/api/public/report", limiter({ windowMs: 3600e3, max: 6, key: (r) => "pr|" + ipOf(r) }), jsonBody, async (req, res) => {
    const b = req.body || {}, kind = b.kind === "contact" ? "contact" : "abuse", text = clean(b.text, 2000), link = clean(b.link, 300), email = clean(b.email, 120);
    if (text.length < 5) return res.status(400).json({ ok: false, error: "empty" });
    const now = Date.now(), d = { _id: "R" + newId(6).toUpperCase().replace(/[^A-Z0-9]/g, "X"), acct: null, name: email || "Visitor", subject: kind === "abuse" ? "🚩 Abuse report" : "✉️ Contact", status: "open", at: now, upd: now, link, email, msgs: [{ from: "user", text, at: now }] };
    await T.insert(d);
    if (kind === "abuse") { const m = /\/([A-Za-z0-9_-]{6,32})(?:[?#].*)?$/.exec(link); if (m) { const n = await store.addReport(m[1], "pub|" + S_hash(ipOf(req)), "public: " + text.slice(0, 100)).catch(() => 0); if (n) await store.setReports(m[1], n).catch(() => {}); } }
    if (notify) notify.send((kind === "abuse" ? "🚩 <b>Abuse report</b> " : "✉️ <b>Contact</b> ") + d._id + "\n" + esc(link) + "\n" + esc(text.slice(0, 300)));
    res.json({ ok: true, id: d._id });
  });
  const S_hash = (x) => require("crypto").createHash("sha256").update("pr|" + x).digest("hex").slice(0, 24);
  app.get("/api/admin/tickets", async (req, res) => { const st = String(req.query.status || ""); res.json({ ok: true, rows: (await T.find(st ? { status: st } : {}, { sort: { upd: -1 }, limit: 100 })).map((t) => tPub(t, true)) }); });
  app.post("/api/admin/tickets/:id", jsonBody, async (req, res) => {
    const b = req.body || {};
    if (b.status) { if (!["open", "pending", "resolved"].includes(b.status)) return res.status(400).json({ ok: false }); await T.update(String(req.params.id), { $set: { status: b.status, upd: Date.now() } }); return res.json({ ok: true }); }
    const r = await replyTicket(req.params.id, "admin", b.text, b.img); if (r.error) return res.status(400).json({ ok: false, error: r.error }); res.json({ ok: true });
  });

  /* ---------- backup (Telegram log channel par) ---------- */
  async function backup() {
    const tok = cfg.TG_BOT_TOKEN || cfg.LINKS_BOT_TOKEN, ch = cfg.TG_LOG_CHANNEL; if (!tok || !ch) return { ok: false, error: "no_telegram" };
    const parts = [];          // v52: accounts ek-ek karke (1 lakh bhi memory me ek saath nahi)
    await store.eachAccount({}, (a) => { const c = { ...a }; delete c.pw; delete c.totp; parts.push(JSON.stringify({ c: "accounts", d: c })); }, { pw: 0, totp: 0 });
    for (const st of ["pending", "approved", "complete", "cancelled", "returned"]) (await store.adminWithdrawals(st)).forEach((w) => parts.push(JSON.stringify({ c: "withdrawals", d: w })));
    for (const [n, col] of [["ledger", LED], ["tickets", T], ["settings", SET], ["staff", STAFF], ["announcements", ANN]]) (await col.find({}, { limit: 100000 })).forEach((d) => parts.push(JSON.stringify({ c: n, d })));
    const gz = zlib.gzipSync(Buffer.from(parts.join("\n"))), name = "asb-links-backup-" + new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-") + ".jsonl.gz";
    if (cfg.TG_SEND) return cfg.TG_SEND(name, gz, parts.length);
    const fd = new FormData(); fd.append("chat_id", ch); fd.append("caption", "🗄 ASB Links backup · " + parts.length + " rows"); fd.append("document", new Blob([gz]), name);
    try { const r = await fetch(`https://api.telegram.org/bot${tok}/sendDocument`, { method: "POST", body: fd }); const j = await r.json(); if (j.ok) { await SET.update("backup", { $set: { at: Date.now(), rows: parts.length, kb: Math.round(gz.length / 1024) } }, true); return { ok: true, rows: parts.length, kb: Math.round(gz.length / 1024) }; } return { ok: false, error: j.description || "tg" }; }
    catch (e) { return { ok: false, error: String(e.message || e) }; }
  }
  app.post("/api/admin/backup", async (req, res) => res.json(await backup()));
  app.get("/api/admin/backup", async (req, res) => res.json({ ok: true, last: (await SET.get("backup")) || null }));
  if (!cfg.NO_PURGE) { const tb = setInterval(async () => { const l = (await SET.get("backup").catch(() => null)) || {}; if (Date.now() - (l.at || 0) > 7 * 24 * 3600e3 - 2 * 3600e3) backup().then((r) => { if (!r.ok) console.error("[backup]", r.error); }); }, 3600e3); tb.unref(); }

  /* ---------- error alert ---------- */
  let lastErr = 0;
  const onErr = (e) => { console.error("[fatal]", e); if (notify && Date.now() - lastErr > 10 * 60e3) { lastErr = Date.now(); notify.send("🔥 <b>Server error</b>: " + esc(String((e && e.message) || e).slice(0, 200))); } };
  if (!cfg.NO_PURGE) { process.on("unhandledRejection", onErr); process.on("uncaughtException", (e) => { onErr(e); setTimeout(() => process.exit(1), 1500).unref(); }); }

  return { maintMw, staffRole, site, createTicket, replyTicket, backup, tPub, userPub, LED, T };
}
module.exports = { mount };
