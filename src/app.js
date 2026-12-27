"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   Ref: 0x62686169
   ────────────────────────────────────────────────────────────── */
const express = require("express");
const helmet = require("helmet");
const path = require("path");
const crypto = require("crypto");
const { makeSigner, newId, limiter, sniffImage, pickIp } = require("./security");
const { DAY } = require("./store");

const ID_RE = /^[A-Za-z0-9_-]{8,32}$/;
const VID_RE = /^[A-Za-z0-9_-]{16,64}$/;
const OWNER_RE = /^[a-f0-9]{48}$/;
const SESSION_TTL = 45 * 60 * 1000;       // start-token validity
const UNLOCK_TTL = 6 * 60 * 60 * 1000;    // content link validity after unlock

function createApp(store, cfg) {
  const app = express();
  const S = makeSigner(cfg.SECRET);
  app.disable("x-powered-by");
  app.set("trust proxy", cfg.TRUST_PROXY);
  app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },   // main app (other origin) must be able to show the image
    // v62: Google login ka popup wapas site se baat kar sake (same-origin isse rok deta tha) + Google ko site ka origin dikhe
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    contentSecurityPolicy: { directives: {
      // v59: "Google se login" ka button (sirf accounts.google.com — aur kuch nahi)
      // v61: Google ka button apne style andar likhta hai (inline style) — bina 'unsafe-inline' (sirf style, script nahi) wo bada / toota dikhta tha
      defaultSrc: ["'self'"], scriptSrc: ["'self'", "https://accounts.google.com/gsi/client"], styleSrc: ["'self'", "'unsafe-inline'", "https://accounts.google.com/gsi/style"], imgSrc: ["'self'", "data:", "blob:", "https:"],
      connectSrc: ["'self'", "https://accounts.google.com/gsi/", "https://asbrewards.online"], frameSrc: ["https://accounts.google.com/gsi/"], objectSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"],
    } },
  }));

  // v55: copyright jaanch — copy wali jagah par log asli ASB Links par (Asad ki apni jagah par kabhi nahi)
  const GUARD = require("./guard"), LIC = { ok: cfg.FORCE_COPY ? false : GUARD.licenseOk() };
  if (!LIC.ok) console.error("⛔ Copyright notice hataya / badla gaya — copy wali jagah par log asli ASB Links par bheje jaayenge.");
  app.use(GUARD.middleware(LIC));
  app.locals.lic = LIC;
  // v60: Koyeb / doosra address = noindex (Google me sirf up.asbrewards.online aaye). API / admin / quick link bhi noindex.
  const SEO_OK = new Set(String(process.env.SEO_HOSTS || "up.asbrewards.online").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));
  // asli domain: Worker ka X-Forwarded-Host, ya Cloudflare ka apna "CF-Worker: asbrewards.online" (purane Worker me bhi aata hai)
  const seoOk = (req) => { const xf = String(req.get("x-forwarded-host") || "").split(",")[0].trim().split(":")[0].toLowerCase(); if (SEO_OK.has(xf)) return true;
    const cw = String(req.get("cf-worker") || "").trim().toLowerCase(); if (cw && [...SEO_OK].some((x) => x === cw || x.endsWith("." + cw))) return true;
    return SEO_OK.has(String(req.get("host") || "").split(":")[0].toLowerCase()); };
  app.locals.seoOk = seoOk;
  app.use((req, res, next) => {
    const ok = seoOk(req);
    if (!ok) res.set("X-Robots-Tag", "noindex, nofollow"); else if (/^\/(api|cp-|st\b|tg\/|admin)/.test(req.path)) res.set("X-Robots-Tag", "noindex");
    next();
  });
  app.get("/api/whoami", (req, res) => { res.set("Cache-Control", "no-store"); res.json({ asb: "links", k: S.hash("asb-who").slice(0, 16) }); });
  app.use(require("compression")({ threshold: 1024 }));          // v52: chhote page = tez + kam data (1 lakh users)
  // v54: asli visitor IP — Koyeb ka aakhri (pakka) hop, Cloudflare Worker se aaya ho to uske pehle wala (security.pickIp)
  const EDGE_H = cfg.EDGE_SECRET ? crypto.createHash("sha256").update(cfg.EDGE_SECRET).digest() : null;
  const edgeOk = (req) => !EDGE_H || crypto.timingSafeEqual(crypto.createHash("sha256").update(String(req.get("x-asb-edge") || "")).digest(), EDGE_H);
  const ipOf = (req) => pickIp(req.get("x-forwarded-for"), req.socket.remoteAddress, edgeOk(req));
  const ipHash = (req) => S.hash(ipOf(req));
  /* v88 (Asad): attack / bot se bachao — ek IP se ek minute me bahut zyada /api request = thodi der ruko (Jio/Airtel CGNAT ke liye had badi) */
  app.use("/api", limiter({ windowMs: 60e3, max: Number(process.env.FLOOD_MAX || 1500), key: (r) => "fl|" + ipOf(r) }));
  const ownerHashOf = (req) => { const o = String(req.get("x-owner-id") || ""); return OWNER_RE.test(o) ? S.hash("own|" + o) : ""; };
  const money = (views) => Math.round((views || 0) * cfg.PAYOUT_PER_VIEW_USD * 1e6) / 1e6;
  const smoney = (v) => Math.round((v || 0) * cfg.SHORT_PER_1000_USD / 1000 * 1e6) / 1e6;     // v50: shortener visit
  let SH = null;                                                                              // v50: short.js (neeche mount)
  // v15: "aakhri baar kab khola" — 21 din na khole to links hat jaate hain (ghante me ek baar likho)
  const seen = new Map();
  const touch = (acct, h) => {
    const k = acct ? "a|" + acct : (h ? "o|" + h : ""); if (!k) return; const now = Date.now();
    if (now - (seen.get(k) || 0) < 3600e3) return; if (seen.size > 50000) seen.clear(); seen.set(k, now);
    (acct ? store.touchAcct(acct, now) : store.touchOwner(h, now)).catch((e) => console.error("touch", e));
  };
  const dayKey = (ms) => new Date(ms + cfg.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
  const acctOf = (req) => { const m = /^Bearer\s+(.+)$/.exec(String(req.get("authorization") || "")); const t = m ? S.verify(m[1]) : null; return t && t.t === "a" && typeof t.a === "string" ? t.a : ""; };

  // ---------- CORS: only the main app (and listed origins) may call the viewer API ----------
  app.use("/api/public", (req, res, next) => {
    const o = req.get("origin");
    if (o && cfg.ALLOWED_ORIGINS.has(o)) {
      res.set({ "Access-Control-Allow-Origin": o, "Vary": "Origin", "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "600" });
    }
    if (req.method === "OPTIONS") return res.status(o && cfg.ALLOWED_ORIGINS.has(o) ? 204 : 403).end();
    next();
  });
  require("./miniapp").cors(app, cfg);                // v53: ASB Rewards Mini App / main website se ASB Links
  app.use("/api", (req, res, next) => { if (!req.path.endsWith("/media")) res.set("Cache-Control", "no-store"); next(); });

  const jsonBody = express.json({ limit: "1200kb" });
  const NT = require("./notify").create(cfg);          // v50.4: Asad ko Telegram par khabar
  const EW = require("./errwatch").install(NT);       // v73: har chhoti galti Asad ko
  const HUB = {};                                      // v51: bot ke kaam (userMsg / broadcast) — tgbot baad me bharta hai
  const ADMH = { S, jsonBody, ipOf, notify: NT, store, staffRole: () => null, sendTo: (tg, html) => (HUB.userMsg ? HUB.userMsg(tg, html) : Promise.resolve(false)) };
  const ADM = require("./adminsec").mount(app, cfg, ADMH);   // v50.4: admin ka pakka taala (sabse pehle) · v51: roles + audit
  // v51: maintenance (adminx baad me set karta hai) + CSRF: dusri website se /api/me, /api/auth par likhna mana
  let MAINT = null;
  app.use((req, res, next) => (MAINT && req.path.startsWith("/api/") ? MAINT(req, res, next) : next()));
  app.use(["/api/me", "/api/auth", "/api/admin"], (req, res, next) => {
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return next();
    const o = req.get("origin"); if (!o) return next();
    // v62/v64: Google ka wapas bhejna — browser yahan Origin "null" bhi bhejta hai. Is ek address par origin jaanch nahi (Google ka sign + nonce cookie se jaancha jaata hai)
    if (req.method === "POST" && req.originalUrl.split("?")[0] === "/api/auth/google/cb") return next();
    let host = ""; try { host = new URL(o).host; } catch (e) {}
    if (host && (host === req.get("host") || cfg.ALLOWED_ORIGINS.has(o))) return next();
    return res.status(403).json({ ok: false, error: "bad_origin" });
  });
  const rlCreate = limiter({ windowMs: 3600e3, max: 12, key: (r) => "c|" + ipOf(r) });
  const rlPublic = limiter({ windowMs: 60e3, max: 90, key: (r) => "p|" + ipOf(r) });
  const rlMe = limiter({ windowMs: 60e3, max: 60, key: (r) => "m|" + ipOf(r) });

  // v50.1: http:// se aaye to https:// par bhejo ("Not secure" na dikhe)
  app.use((req, res, next) => {
    const proto = String(req.get("x-forwarded-proto") || "").split(",")[0].trim(), host = String(req.get("host") || "");
    if (proto === "http" && host && !/^(localhost|127\.|0\.0\.0\.0)/.test(host) && req.path !== "/health") return res.redirect(301, "https://" + host.replace(/[^A-Za-z0-9.:-]/g, "") + req.originalUrl);
    next();
  });
  app.get("/health", (req, res) => res.json({ ok: true, store: store.kind }));
  app.get("/api/config", (req, res) => res.json({
    ok: true, unlockSeconds: cfg.UNLOCK_SECONDS, perViewUsd: cfg.PAYOUT_PER_VIEW_USD, per1000Usd: Math.round(cfg.PAYOUT_PER_VIEW_USD * 1000 * 100) / 100,
    maxImageKb: cfg.MAX_IMAGE_KB, maxText: cfg.MAX_TEXT, maxTitle: cfg.MAX_TITLE, mainAppUrl: cfg.MAIN_APP_URL,
  }));

  // ---------- 1) uploader: create a link ----------
  app.post("/api/posts", rlCreate, jsonBody, async (req, res) => {
    try {
      const b = req.body || {};
      if (b.agree !== true) return res.status(400).json({ ok: false, error: "agree_required" });
      const title = String(b.title || "").trim().slice(0, cfg.MAX_TITLE);
      const text = String(b.text || "").replace(/\r\n/g, "\n").trim();
      if (text.length > cfg.MAX_TEXT) return res.status(400).json({ ok: false, error: "text_too_long" });
      // v15: link post — koi bhi https link (video / channel / app) + photo ka link
      const link = String(b.link || "").trim().slice(0, 500), photo = String(b.photo || "").trim().slice(0, 500);
      const okUrl = (u) => { try { const x = new URL(u); return (x.protocol === "https:" || x.protocol === "http:") && !!x.hostname; } catch (e) { return false; } };
      if (link && !okUrl(link)) return res.status(400).json({ ok: false, error: "bad_link" });
      if (photo && !(okUrl(photo) && /^https:/i.test(photo))) return res.status(400).json({ ok: false, error: "bad_photo_link" });
      if (b.image && !cfg.ALLOW_IMAGE_UPLOAD) return res.status(400).json({ ok: false, error: "photo_link_only" });
      let image = null;
      if (b.image) {
        const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.image));
        if (!m) return res.status(400).json({ ok: false, error: "bad_image" });
        const buf = Buffer.from(m[2], "base64");
        if (buf.length > cfg.MAX_IMAGE_KB * 1024) return res.status(413).json({ ok: false, error: "image_too_big" });
        const mime = sniffImage(buf);
        if (!mime) return res.status(400).json({ ok: false, error: "bad_image" });
        image = { mime, data: buf };
      }
      if (!text && !image && !link && !photo) return res.status(400).json({ ok: false, error: "empty" });
      const acct = acctOf(req);
      let owner = String(req.get("x-owner-id") || "");
      if (!OWNER_RE.test(owner)) owner = crypto.randomBytes(24).toString("hex");
      const viewId = newId(8);
      await store.createPost({
        _id: viewId, ownerHash: S.hash("own|" + owner), acct: acct || null, title, text, link: link || null, photo: photo || null, image, hasImage: !!(image || photo), hasText: !!text,
        createdAt: Date.now(), ownerSeen: Date.now(), views: 0, hidden: false, creatorIpHash: ipHash(req), reports: 0,
      });
      const base = cfg.MAIN_APP_URL || `${req.protocol}://${req.get("host")}`;
      res.json({ ok: true, viewId, link: `${base}/?view=${viewId}`, ownerId: owner, mainAppConfigured: !!cfg.MAIN_APP_URL });
    } catch (e) { console.error("create", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  // ---------- 2) uploader: dashboard ----------
  app.get("/api/me/posts", rlMe, async (req, res) => {
    const acct = acctOf(req), h = ownerHashOf(req); if (!acct && !h) return res.json({ ok: true, posts: [], totals: { views: 0, usd: 0 } });
    touch(acct, h);
    const rows = acct ? await store.listByAcct(acct) : await store.listByOwner(h);
    const base = cfg.MAIN_APP_URL || `${req.protocol}://${req.get("host")}`;
    let tv = 0, tu = 0; const sbase = SH ? SH.baseOf(req) : `${req.protocol}://${req.get("host")}`;
    const posts = rows.map((p) => { const sh = p.kind === "short", u = sh ? smoney(p.views) : money(p.views); tv += p.views || 0; tu += u; return {
      viewId: p._id, kind: sh ? "short" : "post", title: p.title || "", createdAt: p.createdAt, views: p.views || 0, clicks: p.clicks || 0, usd: u, pts: Math.round(u * cfg.PTS_PER_USD), link2: p.link || "",
      hidden: !!p.hidden, reports: p.reports || 0, sus: p.sus || 0, via: p.via || "", list: !!p.list, hasImage: !!(p.hasImage || p.image), link: sh ? `${sbase}/${p._id}` : `${base}/?view=${p._id}` }; });
    res.json({ ok: true, posts, totals: { views: tv, usd: Math.round(tu * 1e6) / 1e6 }, perViewUsd: cfg.PAYOUT_PER_VIEW_USD, short1000Usd: cfg.SHORT_PER_1000_USD });
  });
  app.delete("/api/me/posts/:id", rlMe, async (req, res) => {
    const acct = acctOf(req), h = ownerHashOf(req); if ((!acct && !h) || !ID_RE.test(req.params.id)) return res.status(400).json({ ok: false });
    res.json({ ok: acct ? await store.deleteByAcct(req.params.id, acct) : await store.deleteOwned(req.params.id, h) });
  });

  // ---------- 3) visitor (called from the main app) ----------
  const live = async (id) => { const p = ID_RE.test(id) ? await store.getPost(id) : null; return p && !p.hidden ? p : null; };

  // v15.1: Mini App ke "Reels" — sabke naye posts (content locked rehta hai; unlock 2 min wale flow se)
  const FEED_N = 12, clip = (v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").slice(0, n);
  app.get("/api/public/feed", rlPublic, async (req, res) => {
    try {
      const b = Number(req.query.before), before = Number.isFinite(b) && b > 0 ? Math.min(b, Date.now() + 1000) : Date.now() + 1000;
      const rows = await store.feed(before, FEED_N);
      const names = await store.accountNames([...new Set(rows.map((p) => p.acct).filter(Boolean))]);
      res.set("Cache-Control", "public, max-age=30");
      res.json({ ok: true, need: cfg.UNLOCK_SECONDS, next: rows.length === FEED_N ? rows[rows.length - 1].createdAt : null,
        posts: rows.map((p) => ({ viewId: p._id, title: clip(p.title, 80), name: clip((p.acct && names[p.acct]) || "Creator", 30), views: p.views || 0, at: p.createdAt,
          photo: /^https:\/\//i.test(p.photo || "") ? p.photo : "", hasText: !!p.hasText, hasLink: !!p.link, hasImage: !!p.hasImage })) });
    } catch (e) { console.error("feed", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  app.get("/api/public/posts/:id", rlPublic, async (req, res) => {
    const p = await live(req.params.id); if (!p) return res.status(404).json({ ok: false, error: "not_found" });
    res.json({ ok: true, id: p._id, title: p.title || "", hasImage: !!p.hasImage, hasText: !!p.hasText, need: cfg.UNLOCK_SECONDS, createdAt: p.createdAt });
  });

  /* v73: website / dashboard ki JS galti — Asad ko (ek IP se 10/min) */
  const rlErr = limiter({ windowMs: 60e3, max: 10, key: (r) => "ce|" + ipOf(r) });
  app.post("/api/cerr", rlErr, jsonBody, (req, res) => {
    const b = req.body || {}, m = String(b.m || "").replace(/[\u0000-\u001f<>]/g, " ").slice(0, 220);
    if (m && !/Script error|ResizeObserver|extension|Non-Error promise/i.test(m)) EW.client(m + " · " + String(b.s || "").split("/").pop().slice(0, 60) + ":" + String(b.l || "").slice(0, 8), b.p);
    res.json({ ok: true });
  });
  app.post("/api/public/posts/:id/start", rlPublic, jsonBody, async (req, res) => {
    const p = await live(req.params.id); if (!p) return res.status(404).json({ ok: false, error: "not_found" });
    const vid = String((req.body || {}).vid || "");
    if (!VID_RE.test(vid)) return res.status(400).json({ ok: false, error: "bad_vid" });
    const key = `${p._id}:${vid}`, now = Date.now();
    let s = await store.getSession(key);
    if (!s) s = await store.createSession({ _id: key, viewId: p._id, vid, ipHash: ipHash(req), startedAt: now, lastBeat: now, active: 0, verifiedAt: null, counted: false, countedAt: 0 });
    else await store.touchBeat(key, now);                       // returning visitor: keep earned seconds, but no free credit for the time away
    const out = { ok: true, need: cfg.UNLOCK_SECONDS, active: Math.floor(s.active || 0), token: S.sign({ k: key, t: "s", exp: now + SESSION_TTL }) };
    if (s.verifiedAt) { out.unlocked = true; out.unlock = S.sign({ k: key, t: "u", p: p._id, exp: now + UNLOCK_TTL }); }
    res.json(out);
  });

  app.post("/api/public/posts/:id/beat", rlPublic, jsonBody, async (req, res) => {
    const tk = S.verify((req.body || {}).token);
    if (!tk || tk.t !== "s" || !String(tk.k).startsWith(req.params.id + ":")) return res.status(401).json({ ok: false, error: "bad_token" });
    const s = await store.getSession(tk.k); if (!s) return res.status(404).json({ ok: false, error: "no_session" });
    const now = Date.now();
    if (req.body.resume === true) { await store.touchBeat(tk.k, now); return res.json({ ok: true, active: Math.floor(s.active), need: cfg.UNLOCK_SECONDS }); }
    const d = (now - s.lastBeat) / 1000;
    if (!s.verifiedAt && d >= cfg.BEAT_MIN_STEP) {
      const add = Math.min(d, cfg.BEAT_MAX_STEP);
      if (await store.creditActive(tk.k, s.lastBeat, add, now)) s.active += add;
    }
    res.json({ ok: true, active: Math.floor(s.active), need: cfg.UNLOCK_SECONDS });
  });

  // main app se poochho: ye "pass" asli login kiye hue user ka hai? (bina login ke view nahi ginta — script / fake visitor band)
  async function passUid(pass, viewId) {
    if (!cfg.REQUIRE_LOGIN_VIEWS || !pass || typeof pass !== "string" || pass.length > 400) return "";
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 4000);
    try {
      const r = await fetch(cfg.MAIN_APP_URL + "/api/view/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass }), signal: ctrl.signal });
      const j = await r.json();
      return j && j.ok === true && j.p === viewId && j.u ? String(j.u) : "";
    } catch (e) { return ""; } finally { clearTimeout(tm); }
  }

  async function shouldCount(p, s) {
    if (p.hidden) return false;
    if (s.ipHash && s.ipHash === p.creatorIpHash) return false;                                   // uploader's own device/network
    const since = Date.now() - DAY;
    if (cfg.STRICT_IP_DEDUPE && await store.ipCountedForPost(s.ipHash, p._id, since)) return false; // same IP, same post, 24h
    if (await store.countIpSince(s.ipHash, since) >= cfg.IP_DAILY_VIEW_CAP) return false;          // one IP cannot farm many views
    return true;
  }

  app.post("/api/public/posts/:id/verify", rlPublic, jsonBody, async (req, res) => {
    const tk = S.verify((req.body || {}).token);
    if (!tk || tk.t !== "s" || !String(tk.k).startsWith(req.params.id + ":")) return res.status(401).json({ ok: false, error: "bad_token" });
    const p = await live(req.params.id); if (!p) return res.status(404).json({ ok: false, error: "not_found" });
    const s = await store.getSession(tk.k); if (!s) return res.status(404).json({ ok: false, error: "no_session" });
    const now = Date.now(), need = cfg.UNLOCK_SECONDS;
    if (!s.verifiedAt) {
      const wall = (now - s.startedAt) / 1000;
      const waitWall = need - wall, waitActive = need - cfg.ACTIVE_SLACK - s.active;
      if (waitWall > 0 || waitActive > 0) return res.json({ ok: false, error: "too_early", wait: Math.max(1, Math.ceil(Math.max(waitWall, waitActive))), active: Math.floor(s.active), need });
      await store.markVerified(tk.k, now);
    }
    let counted = false, login = true;
    let uid = "";
    if (cfg.REQUIRE_LOGIN_VIEWS && !s.counted) {
      uid = await passUid((req.body || {}).pass, p._id);
      login = !!uid;
      if (uid && await store.countUserSince(uid, now - DAY) >= cfg.USER_DAILY_VIEW_CAP) uid = "";
    }
    const userOk = !cfg.REQUIRE_LOGIN_VIEWS || !!uid;
    if (!s.counted && userOk && await shouldCount(p, s) && (!uid || await store.markUserView(p._id, uid, now)) && await store.markCounted(tk.k, now)) {
      await store.incViews(p._id); counted = true;
      if (p.acct) { try { await store.incDaily(p.acct, dayKey(now)); } catch (e) { console.error("daily", e); } }
    }
    const unlock = S.sign({ k: tk.k, t: "u", p: p._id, exp: now + UNLOCK_TTL });
    res.json({ ok: true, counted, login, unlock, content: {
      title: p.title || "", text: p.text || "", hasImage: !!p.hasImage, link: p.link || "", photoUrl: p.photo || "",
      imageUrl: p.photo ? "" : `/api/public/posts/${p._id}/media?u=${encodeURIComponent(unlock)}` } });
  });

  app.get("/api/public/posts/:id/media", rlPublic, async (req, res) => {
    const u = S.verify(String(req.query.u || ""));
    if (!u || u.t !== "u" || u.p !== req.params.id) return res.status(401).end();
    const p = await store.getPost(req.params.id, true);
    if (!p || p.hidden || !p.image || !p.image.data) return res.status(404).end();
    const data = Buffer.isBuffer(p.image.data) ? p.image.data : Buffer.from(p.image.data.buffer || p.image.data);
    res.set({ "Content-Type": p.image.mime, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=3600", "Content-Disposition": "inline" });
    res.send(data);
  });

  app.post("/api/public/posts/:id/report", rlPublic, jsonBody, async (req, res) => {
    const u = S.verify(String((req.body || {}).unlock || ""));
    if (!u || u.t !== "u" || u.p !== req.params.id) return res.status(401).json({ ok: false, error: "bad_token" });
    const n = await store.addReport(req.params.id, ipHash(req), (req.body || {}).reason);
    try { await store.setReports(req.params.id, n); } catch (e) {}
    if (n >= cfg.REPORT_HIDE_AT) await store.setHidden(req.params.id, true);
    res.json({ ok: true });
  });

  // ---------- 4) admin ----------
  const isAdmin = ADM.isAdmin;
  app.post("/api/admin/posts/:id/hide", jsonBody, async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    res.json({ ok: await store.setHidden(req.params.id, (req.body || {}).hidden !== false) });
  });
  app.get("/api/admin/ip", (req, res) => {           // use this once on Koyeb to confirm the visitor IP is read correctly
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    res.json({ ok: true, ip: ipOf(req), xff: req.get("x-forwarded-for") || "", trustProxy: cfg.TRUST_PROXY });
  });

  const ACC = require("./accounts").mount(app, store, cfg, { S, jsonBody, ipOf, ownerHashOf, money, touch, notify: NT, isAdmin: ADM.isAdmin, hub: HUB });
  SH = require("./short").mount(app, store, cfg, { S, jsonBody, ipOf, need: ACC.need, isAdmin: ACC.isAdmin, touch });
  let LB = null;
  const LX = require("./linkx").mount(app, store, cfg, { jsonBody, ipOf, need: ACC.need, short: SH, isAdmin: ACC.isAdmin, notify: NT, onVisits: (code) => { if (LB) LB.onVisits(code).catch(() => {}); } });   // v51: link stats, blocklist
  SH.setLX(LX);
  const AXN = require("./adminx").mount(app, store, cfg, { jsonBody, ipOf, need: ACC.need, isAdmin: ACC.isAdmin, notify: NT, hub: HUB, money: ACC.money, short: SH, adm: ADM });   // v51: tickets, settings, users, backup
  MAINT = AXN.maintMw; ADMH.staffRole = AXN.staffRole;
  const API1 = require("./apiv1").mount(app, store, cfg, { short: SH, lx: LX, money: ACC.money });   // v51: API v1
  SH.setApiUse(API1.use);
  const ADV = require("./adv").mount(app, store, cfg, { S, jsonBody, ipOf, need: ACC.need, isAdmin: ACC.isAdmin, money: ACC.money, okUrl: SH.okUrl });   // v50.4: advertiser
  LB = require("./tgbot").mount(app, store, cfg, { S, jsonBody, acc: ACC, short: SH, touch, notify: NT, adminUrl: ADM.adminUrl, hub: HUB, adminx: AXN, lx: LX, adm: ADM, isAdmin: ACC.isAdmin, lic: LIC });   // v51: ASB Links bot(s)
  require("./miniapp").mount(app, store, cfg, { S, jsonBody, ipOf, acc: ACC, lb: LB, notify: NT });   // v53: Mini App login (main app ka pass)
  // v55: domain band -> Koyeb address (testing me band)
  if (!cfg.NO_PURGE) require("./domain").start(cfg, { key: S.hash("asb-who").slice(0, 16), rehook: () => LB.rehook(), say: (t) => NT.send(t) });
  // v55: neeche ASB parivaar ke link (domain band ho to Koyeb wale)
  app.get("/api/family", (req, res) => {
    const G = require("./guard").REAL, st = LB && LB.status ? LB.status() : null, base = cfg.PUBLIC_URL || (req.protocol + "://" + req.get("host"));
    res.set("Cache-Control", "public, max-age=300");
    res.json({ ok: true, main: cfg.MAIN_APP_URL || G.main, app: "https://t.me/" + (cfg.MAIN_BOT_USERNAME || "ASBFreeCodesBot"), links: base, lbot: st && st.username ? "https://t.me/" + st.username : "" });
  });
  app.locals.linksBot = LB; app.locals.hub = HUB; app.locals.adminx = AXN;
  { const f1 = app.locals.shortFlush; app.locals.shortFlush = () => Promise.all([f1 && f1(), ADV.flush(), LX.flush(), API1.flush()]); }
  // v15: har 6 ghante: 21 din se na khule accounts / links saaf (MongoDB chhota rahe)
  if (typeof store.purgeInactive === "function" && !cfg.NO_PURGE) {
    const run = () => store.purgeInactive(Date.now() - cfg.INACTIVE_DAYS * 86400000).then((r) => { if (r && r.posts) console.log("purge: " + r.posts + " purane link hataye"); }).catch((e) => console.error("purge", e));
    const t1 = setTimeout(run, 90e3), t2 = setInterval(run, 6 * 3600e3); if (t1.unref) t1.unref(); if (t2.unref) t2.unref();
  }

  // v3: share link (?view=ID) ki WhatsApp / Telegram jhalak — post ka title + ASB ki chamakdaar photo (asli photo gated rehti hai)
  const fs = require("fs");
  const INDEX = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  const esc = (v) => String(v || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  app.get("/", async (req, res, next) => {
    const vid = String(req.query.view || "");
    if (!ID_RE.test(vid)) return next();
    let p = null;
    try { p = await live(vid); } catch (e) { p = null; }
    const host = "https://" + String(req.get("x-forwarded-host") || req.get("host") || "up.asbrewards.online").split(",")[0].trim().replace(/[^a-zA-Z0-9.:-]/g, "");
    const title = p ? `🔥 ${String(p.title || "Ye dekho").slice(0, 80)}` : "ASB Upload — Upload. Share. Kamao.";
    const desc = p ? "Kholo aur dekho 👀 — ASB Upload par" : "Link share karo, har asli view par kamai.";
    const tags = `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">` +
      `<meta property="og:image" content="${esc(host)}/img/up_hero.webp"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="600">` +
      `<meta property="og:url" content="${esc(host)}/?view=${esc(vid)}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">`;
    const html = INDEX.replace(/<meta property="og:title"[^>]*>/, "").replace(/<meta property="og:description"[^>]*>/, "").replace(/<meta property="og:image"[^>]*>/, "").replace(/<meta property="og:url"[^>]*>/, "").replace("</head>", tags + "</head>")
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
    res.set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" }).send(html);
  });
  app.get(["/terms", "/terms/"], (req, res) => res.sendFile(path.join(__dirname, "..", "public", "terms.html"), { maxAge: "1h" }));
  // v51: Help Center, Contact, Privacy, Disclaimer, Report Abuse, About, Blog (updates) — ek jaisa header / footer
  const PAGES = ["guide", "help", "contact", "privacy", "disclaimer", "report", "about", "blog", "status", "shortlink", "earn-money"];
  // v60: 🔎 Google ke liye — robots.txt + sitemap.xml. Sirf asli domain index ho (Koyeb wala address nahi).
  const SEO_HOSTS = new Set(String(process.env.SEO_HOSTS || "up.asbrewards.online").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));
  const SEO_BASE = "https://" + [...SEO_HOSTS][0];
  app.get("/robots.txt", (req, res) => {
    res.type("text/plain").set("Cache-Control", "public, max-age=3600");
    if (!app.locals.seoOk(req)) return res.send("User-agent: *\nDisallow: /\n");
    res.send("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /api\nDisallow: /cp-\nDisallow: /st\nDisallow: /tg/\nDisallow: /admin\n" +
      "Sitemap: " + SEO_BASE + "/sitemap.xml\nSitemap: https://asbrewards.online/sitemap.xml\n");
  });
  app.get("/sitemap.xml", (req, res) => {
    const day = new Date().toISOString().slice(0, 10);
    const U = [["/", "daily", "1.0"], ["/shortlink", "weekly", "0.9"], ["/earn-money", "weekly", "0.9"], ["/guide", "weekly", "0.8"], ["/help", "monthly", "0.6"], ["/about", "monthly", "0.5"],
      ["/blog", "weekly", "0.5"], ["/contact", "yearly", "0.3"], ["/terms", "yearly", "0.3"], ["/privacy", "yearly", "0.3"], ["/disclaimer", "yearly", "0.2"]];
    res.type("application/xml").set("Cache-Control", "public, max-age=86400").send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      U.map((u) => `<url><loc>${SEO_BASE}${u[0]}</loc><lastmod>${day}</lastmod><changefreq>${u[1]}</changefreq><priority>${u[2]}</priority></url>`).join("") + "</urlset>");
  });
  app.get(PAGES.flatMap((p) => ["/" + p, "/" + p + "/"]), (req, res) => res.sendFile(path.join(__dirname, "..", "public", "pages", req.path.replace(/\//g, "") + ".html"), { maxAge: "10m" }));
  // v50.3: Monetag push service worker — site ki root par /sw.js (CSP nahi, warna importScripts ruk jata)
  const SWJS = (() => { const [d, z] = String(cfg.MONETAG_SW || "").split("|").map((x) => (x || "").trim());
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d || "") || !/^\d{4,12}$/.test(z || "")) return "";
    return `self.options = {\n    "domain": "${d}",\n    "zoneId": ${z}\n}\nself.lary = ""\nimportScripts('https://${d}/act/files/service-worker.min.js?r=sw')\n`; })();
  app.get("/sw.js", (req, res) => {
    if (!SWJS) return res.status(404).end();
    res.removeHeader("Content-Security-Policy");
    res.set({ "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600", "Service-Worker-Allowed": "/" }).send(SWJS);
  });
  app.use("/img", express.static(path.join(__dirname, "..", "public", "img"), { maxAge: "7d" }));     // v50: photos 7 din cache (1000 log ek saath)
  app.use(express.static(path.join(__dirname, "..", "public"), { maxAge: "5m", index: "index.html" }));
  app.get("/:code", SH.pageRoute);                                                                   // v50: short link page
  app.use((req, res) => {                                                                           // v51: insaan ke liye 404 page
    if (req.method === "GET" && !req.path.startsWith("/api") && /text\/html/.test(req.get("accept") || "")) return res.status(404).sendFile(path.join(__dirname, "..", "public", "pages", "404.html"));
    res.status(404).json({ ok: false, error: "not_found" });
  });
  return app;
}
module.exports = { createApp };
