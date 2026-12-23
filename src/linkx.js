"use strict";
/* Copyright by - @asbhaibsr
   v51 · Links ka poora control + stats
   - My Links: title, naam (alias) badlo, band/chalu, delete, folder, favourite, password, expiry, bulk (50 ek saath)
   - Har link ke roz ke stats: clicks, asli visits, country, device (mobile/desktop/tablet), kahan se aaye (referrer). 180 din tak.
   - Account ke stats (sab links mila kar). CSV website par hi banta hai.
   - QR code (SVG) sirf apni site ke short link ka.
   - Link security: blocklist / allowlist (admin), IP-address wale link, user@host wale link band; punycode / ajeeb TLD = admin ke liye flag;
     v52: apna khatarnaak-link check (koi bahar ki service nahi): khatarnaak file, phishing jaisa naam, bahut lamba / ajeeb host;
     report se 3 link band hue to us domain ko apne aap block (admin ko khabar). Visit ke time bhi blocklist check. */
const crypto = require("crypto");
const { limiter } = require("./security");

const DAY = 86400000;
const SUS_TLD = /\.(zip|mov|tk|ml|ga|cf|gq|cam|rest|click|country|kim|xyz)$/i;

function mount(app, store, cfg, h) {
  const { jsonBody, ipOf, need, short, isAdmin } = h;
  const C = store.col("lstat"), AC = store.col("astat");      // v52: astat = account ka roz ka jod (1 lakh users par bhi halka)
  const KEEP = Math.max(7, Math.min(180, Number(cfg.LSTAT_DAYS) || 35));
  const dayKey = (ms) => new Date(ms + cfg.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
  const rlMe = limiter({ windowMs: 60e3, max: 60, key: (r) => "lx|" + ipOf(r) });
  if (store.db) {
    C.c.createIndex({ acct: 1, day: 1 }).catch(() => {}); C.c.createIndex({ code: 1, day: 1 }).catch(() => {});
    C.c.createIndex({ at: 1 }, { expireAfterSeconds: KEEP * 86400 }).catch(() => {}); C.c.createIndex({ day: 1 }).catch(() => {});
    AC.c.createIndex({ acct: 1, day: 1 }).catch(() => {}); AC.c.createIndex({ day: 1 }).catch(() => {}); AC.c.createIndex({ at: 1 }, { expireAfterSeconds: KEEP * 86400 }).catch(() => {});
  }

  /* ---------- block / allow list ---------- */
  let BL = { at: 0, block: new Set(), allow: new Set(), allowOnly: false };
  async function lists() {
    if (Date.now() - BL.at < 60e3) return BL;
    try {
      const b = await store.col("blocked").find({}, { limit: 5000 }), a = await store.col("allowed").find({}, { limit: 5000 }), st = await store.col("settings").get("site");
      BL = { at: Date.now(), block: new Set(b.map((x) => x._id).concat(cfg.SHORT_BLOCK_DOMAINS || [])), allow: new Set(a.map((x) => x._id)), allowOnly: !!(st && st.allowOnly) };
    } catch (e) { BL.at = Date.now(); }
    return BL;
  }
  const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch (e) { return ""; } };
  const inSet = (host, set) => { for (const d of set) if (host === d || host.endsWith("." + d)) return true; return false; };
  // apna risk check: { block } / { flag } / {}
  const BAD_EXT = /\.(scr|bat|cmd|vbs|vbe|ps1|jse|wsf|hta|pif|cpl|lnk)(\?|#|$)/i, RISKY_EXT = /\.(exe|msi|apk|jar|dmg|iso)(\?|#|$)/i;
  const PHISH = /(log-?in|sign-?in|verify|verification|secure|account|wallet|recover|unlock|update|kyc|otp|bonus|claim|reward|free-?diamond|diamonds?-?free|gift-?card|lucky|prize|winner)/i;
  function risk(u, host) {
    if (BAD_EXT.test(u.pathname)) return { block: "unsafe_url" };
    const labels = host.split("."), hy = (host.match(/-/g) || []).length;
    if (PHISH.test(host) && (hy >= 2 || labels.length >= 4)) return { block: "unsafe_url" };      // jaise secure-login-verify.example.top
    if (labels.length > 6 || host.length > 70) return { flag: true };
    if (RISKY_EXT.test(u.pathname) || PHISH.test(host)) return { flag: true };
    if (/(^|\.)xn--/.test(host) || SUS_TLD.test(host)) return { flag: true };
    return {};
  }
  // report se link band hua -> us domain par 1 strike; 3 strike = domain apne aap block
  async function strike(url) {
    const host = hostOf(url); if (!host) return;
    const L = await lists(); if (inSet(host, L.allow)) return;
    await store.col("domain_strikes").update(host, { $inc: { n: 1 }, $set: { at: Date.now() } }, true);
    const d = await store.col("domain_strikes").get(host);
    if (d && d.n >= 3 && !inSet(host, L.block)) { await store.col("blocked").update(host, { $set: { at: Date.now(), auto: true } }, true); BL.at = 0; short.clearCache(); if (h.notify) h.notify.send("🚫 <b>Domain apne aap block</b>: " + host + " (3 link report se band hue). Galat ho to admin panel → Domains se hatao."); }
  }
  // naya link banne se pehle: { block: "wajah" } ya { flag: true } ya {}
  async function checkUrl(url) {
    let u; try { u = new URL(url); } catch (e) { return { block: "bad_url" }; }
    if (u.username || u.password) return { block: "bad_url" };
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return { block: "ip_url" };
    const L = await lists();
    if (inSet(host, L.block)) return { block: "blocked_domain" };
    if (L.allowOnly && !inSet(host, L.allow)) return { block: "not_allowed" };
    return risk(u, host);
  }
  async function visitBlocked(link) { const L = await lists(); return inSet(hostOf(link), L.block); }

  /* ---------- stats ginti (memory me jodo, 15 sec me DB) ---------- */
  let BUF = new Map();
  const key = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9-]/g, "_").slice(0, 40) || "direct";
  function devOf(ua) { return /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua) ? "t" : /Mobi|Android|iPhone|iPod/i.test(ua) ? "m" : "d"; }
  function slot(L) { const d = dayKey(Date.now()), k = L._id + "|" + d; let x = BUF.get(k); if (!x) { x = { code: L._id, acct: L.acct || null, day: d, v: 0, c: 0, ct: {}, dv: {}, rf: {} }; BUF.set(k, x); } return x; }
  function click(L) { slot(L).c++; }
  function visit(L, req, ref) {
    const x = slot(L); x.v++;
    const ct = /^[A-Z]{2}$/.test(String(req.get("cf-ipcountry") || "")) ? req.get("cf-ipcountry") : "XX"; x.ct[ct] = (x.ct[ct] || 0) + 1;
    const dv = devOf(String(req.get("user-agent") || "")); x.dv[dv] = (x.dv[dv] || 0) + 1;
    let rh = "direct"; try { if (ref) rh = new URL(String(ref)).hostname.replace(/^www\./, ""); } catch (e) {}
    if (/(^|\.)t\.me$|telegram/i.test(rh)) rh = "telegram"; else if (/whatsapp|wa\.me/i.test(rh)) rh = "whatsapp"; else if (/instagram/i.test(rh)) rh = "instagram"; else if (/youtube|youtu\.be/i.test(rh)) rh = "youtube"; else if (/facebook|fb\./i.test(rh)) rh = "facebook";
    rh = key(rh); x.rf[rh] = (x.rf[rh] || 0) + 1;
  }
  async function flush() {
    if (!BUF.size) return; const b = BUF; BUF = new Map();
    for (const [id, x] of b) {
      const inc = { v: x.v, c: x.c }; for (const [k, n] of Object.entries(x.ct)) inc["ct." + k] = n; for (const [k, n] of Object.entries(x.dv)) inc["dv." + k] = n; for (const [k, n] of Object.entries(x.rf)) inc["rf." + k] = n;
      try { await C.update(id, { $inc: inc, $set: { code: x.code, acct: x.acct, day: x.day, at: new Date() } }, true); } catch (e) { console.error("lstat", e && e.message); }
      if (x.acct) { const k = x.acct + "|" + x.day, a = ACC.get(k) || { acct: x.acct, day: x.day, inc: {} }; for (const [f, n] of Object.entries(inc)) a.inc[f] = (a.inc[f] || 0) + n; ACC.set(k, a); }
      if (x.v && x.acct && h.onVisits) h.onVisits(x.code, x.acct, x.v);
    }
    for (const [k, a] of ACC) { try { await AC.update(k, { $inc: a.inc, $set: { acct: a.acct, day: a.day, at: new Date() } }, true); } catch (e) { console.error("astat", e && e.message); } }
    ACC.clear();
  }
  const t = setInterval(() => flush().catch(() => {}), 15e3); if (t.unref) t.unref();
  function merge(rows) {
    const out = { v: 0, c: 0, ct: {}, dv: {}, rf: {}, days: {} };
    for (const r of rows) {
      out.v += r.v || 0; out.c += r.c || 0; const d = out.days[r.day] || (out.days[r.day] = { day: r.day, v: 0, c: 0 }); d.v += r.v || 0; d.c += r.c || 0;
      for (const f of ["ct", "dv", "rf"]) for (const [k, n] of Object.entries(r[f] || {})) out[f][k] = (out[f][k] || 0) + n;
    }
    const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => ({ k, v }));
    return { v: out.v, c: out.c, countries: top(out.ct, 15), devices: top(out.dv, 3), refs: top(out.rf, 12), days: Object.values(out.days).sort((a, b) => (a.day < b.day ? -1 : 1)) };
  }
  const sinceDay = (n) => dayKey(Date.now() - (Math.max(1, Math.min(KEEP, n)) - 1) * DAY);

  /* ---------- user: link details + stats ---------- */
  const CODE = /^[A-Za-z0-9_-]{6,32}$/;
  async function mine(req, res) {
    const a = await need(req, res); if (!a) return null;
    const code = String(req.params.code || ""); if (!CODE.test(code)) { res.status(404).json({ ok: false, error: "not_found" }); return null; }
    const p = await store.getPost(code); if (!p || p.kind !== "short" || p.acct !== a._id) { res.status(404).json({ ok: false, error: "not_found" }); return null; }
    return { a, p };
  }
  const pubLink = (p, base) => ({ code: p._id, short: base + "/" + p._id, link: p.link, title: p.title || "", views: p.views || 0, clicks: p.clicks || 0, sus: p.sus || 0, at: p.createdAt, off: !!p.off, hidden: !!p.hidden,
    folder: p.folder || "", fav: !!p.fav, pw: !!p.pwh, exp: p.expAt ? +new Date(p.expAt) : 0, list: !!p.list, flag: !!p.flag, via: p.via || "web" });
  app.get("/api/me/links/:code", rlMe, async (req, res) => {
    const m = await mine(req, res); if (!m) return;
    const days = Number(req.query.days) || 30;
    await flush();
    const rows = await C.find({ code: m.p._id, day: { $gte: sinceDay(days) } }, { limit: 200 });
    res.json({ ok: true, link: pubLink(m.p, short.baseFor(m.a)), stats: merge(rows) });
  });
  app.get("/api/me/analytics", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const days = Number(req.query.days) || 30; await flush();
    const since = sinceDay(days), rows = await AC.find({ acct: a._id, day: { $gte: since } }, { limit: 200 });
    const top = await C.sum({ acct: a._id, day: { $gte: since } }, "code", ["v"], { sort: { v: -1 }, limit: 10 });
    res.json({ ok: true, keep: KEEP, stats: merge(rows), top: top.map((x) => ({ code: x._id, v: x.v })) });
  });
  app.get("/api/me/links-all", rlMe, async (req, res) => {       // My Links (sab, filter/sort website par)
    const a = await need(req, res); if (!a) return;
    const base = short.baseFor(a);
    const rows = (await store.listByAcct(a._id)).filter((p) => p.kind === "short").map((p) => pubLink(p, base));
    res.json({ ok: true, links: rows, total: await store.countLinks(a._id), folders: [...new Set(rows.map((r) => r.folder).filter(Boolean))].sort() });
  });

  /* ---------- user: badlo / band / delete ---------- */
  const pwh = (pw, code) => crypto.scryptSync(String(pw), "lpw|" + code + "|" + cfg.SECRET, 16).toString("hex");
  app.patch("/api/me/links/:code", rlMe, jsonBody, async (req, res) => {
    try {
      const m = await mine(req, res); if (!m) return;
      const b = req.body || {}, set = {}, unset = [];
      if (b.title != null) { const t = String(b.title).replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, cfg.MAX_TITLE || 80); if (t) set.title = t; else unset.push("title"); }
      if (b.off != null) { if (b.off) set.off = true; else unset.push("off"); }
      if (b.fav != null) { if (b.fav) set.fav = true; else unset.push("fav"); }
      if (b.list != null) { if (b.list && (set.title || m.p.title)) set.list = true; else unset.push("list"); }
      if (b.folder != null) { const f = String(b.folder).replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 30); if (f) set.folder = f; else unset.push("folder"); }
      if (b.password != null) { const pw = String(b.password); if (pw) { if (pw.length < 3 || pw.length > 50) return res.status(400).json({ ok: false, error: "bad_link_pw" }); set.pwh = pwh(pw, m.p._id); } else unset.push("pwh"); }
      if (b.exp != null) { const e = Number(b.exp); if (e > 0) { if (e < Date.now() + 5 * 60e3 || e > Date.now() + 3650 * DAY) return res.status(400).json({ ok: false, error: "bad_exp" }); set.expAt = new Date(e); } else unset.push("expAt"); }
      let code = m.p._id;
      if (b.alias != null && String(b.alias) !== code) {
        const al = String(b.alias).trim(); if (!short.CODE_RE.test(al) || short.reserved(al)) return res.status(400).json({ ok: false, error: "bad_alias" });
        if (await store.getPost(al)) return res.status(400).json({ ok: false, error: "alias_taken" });
        const doc = { ...m.p, _id: al, ...set }; unset.forEach((k) => delete doc[k]); delete doc._db;
        if (doc.pwh && b.password == null) delete doc.pwh;           // password code par bandha tha — naye naam par dobara rakho
        await store.createPost(doc); await store.delShort(code); short.dropLink(code); code = al;
      } else await store.setShort(code, set, unset);
      short.dropLink(code);
      const p = await store.getPost(code); res.json({ ok: true, link: pubLink(p, short.baseFor(m.a)) });
    } catch (e) { if (e && e.code === 11000) return res.status(400).json({ ok: false, error: "alias_taken" }); console.error("link patch", e); res.status(500).json({ ok: false, error: "server" }); }
  });
  app.delete("/api/me/links/:code", rlMe, async (req, res) => {
    const m = await mine(req, res); if (!m) return;
    await store.delShort(m.p._id); short.dropLink(m.p._id); res.json({ ok: true });     // kamai account me bachi rehti hai
  });
  app.post("/api/me/links/bulk", limiter({ windowMs: 60e3, max: 5, key: (r) => "lb|" + ipOf(r) }), jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const urls = [...new Set((Array.isArray((req.body || {}).urls) ? req.body.urls : []).map((u) => String(u || "").trim()).filter(Boolean))].slice(0, 50);
    if (!urls.length) return res.status(400).json({ ok: false, error: "bad_url" });
    const out = [], base = short.baseFor(a);
    for (const u of urls) { const r = await short.createLink(a._id, { url: u, via: "bulk" }, req); out.push(r.code ? { url: u, short: base + "/" + r.code } : { url: u, error: r.error }); }
    res.json({ ok: true, rows: out });
  });

  /* ---------- QR (sirf apni site ke short link) ---------- */
  const QRC = new Map();
  app.get("/api/qr", limiter({ windowMs: 60e3, max: 60, key: (r) => "qr|" + ipOf(r) }), async (req, res) => {
    const u = String(req.query.u || "");
    const ok = (cfg.SHORT_DOMAINS || []).concat([cfg.PUBLIC_URL, cfg.PUBLIC_URL0].filter(Boolean)).some((b) => u.startsWith(String(b).replace(/\/$/, "") + "/")) || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(u);
    if (!ok || u.length > 200) return res.status(400).type("text/plain").send("bad");
    let svg = QRC.get(u);
    if (!svg) { svg = await require("qrcode").toString(u, { type: "svg", margin: 1, color: { dark: "#100D20", light: "#ffffff" } }); if (QRC.size > 2000) QRC.clear(); QRC.set(u, svg); }
    res.set({ "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" }).send(svg);
  });

  /* ---------- admin: block / allow ---------- */
  app.get("/api/admin/domains", async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const st = (await store.col("settings").get("site")) || {};
    res.json({ ok: true, blocked: (await store.col("blocked").find({}, { limit: 2000 })).map((x) => x._id), allowed: (await store.col("allowed").find({}, { limit: 2000 })).map((x) => x._id), allowOnly: !!st.allowOnly });
  });
  app.post("/api/admin/domains", jsonBody, async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const b = req.body || {}, d = String(b.domain || "").toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    const col = b.list === "allow" ? "allowed" : "blocked";
    if (b.allowOnly != null) await store.col("settings").update("site", { $set: { allowOnly: !!b.allowOnly } }, true);
    if (d) { if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return res.status(400).json({ ok: false, error: "bad_domain" }); if (b.remove) await store.col(col).del(d); else await store.col(col).update(d, { $set: { at: Date.now() } }, true); }
    BL.at = 0; short.clearCache(); res.json({ ok: true });
  });

  const ACC = new Map();
  // v52: DB bharne lage (free 512 MB) to har link ke purane (7 din se purane) stats hatao — account ka jod (astat) bacha rehta hai
  async function trim() {
    if (typeof store.dbSizes !== "function") return 0;
    const s = (await store.dbSizes()).find((x) => x.i === 0); if (!s || s.mb < cfg.ARCHIVE_AT_MB) return 0;
    const n = await C.delWhere({ day: { $lt: sinceDay(7) } }); if (n && h.notify) h.notify.send("🧹 DB " + Math.round(s.mb) + " MB — " + n + " purane link-stats (7 din se purane) hataye. Account ka roz ka hisaab bacha hai.");
    return n;
  }
  if (!cfg.NO_PURGE) { const tt = setInterval(() => trim().catch(() => {}), 6 * 3600e3); if (tt.unref) tt.unref(); }
  return { trim, AC, KEEP, strike, checkUrl, visitBlocked, click, visit, flush, pwOk: (pw, code, h0) => !!h0 && crypto.timingSafeEqual(Buffer.from(pwh(pw, code)), Buffer.from(h0)), merge, sinceDay, C };
}
module.exports = { mount };
