"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
/* Creator accounts (email + password), dashboard stats, referral, withdraw, admin payouts.
   Token: "Authorization: Bearer <signed {t:'a', a:<acctId>}>" — 90 din chalta hai. */
const crypto = require("crypto");
const { newId, limiter } = require("./security");

const EMAIL_RE = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
const OWNER_RE = /^[a-f0-9]{48}$/;
const WD_ID = /^[A-Za-z0-9_-]{8,32}$/;
const METHODS = { upi: "UPI", paytm: "Paytm", paypal: "PayPal", bank: "Bank (IMPS)", usdt: "USDT (TRC20)" };
const STATUSES = ["pending", "approved", "complete", "cancelled", "returned"];
const TOKEN_MS = 90 * 86400000;

const maskMail = (e) => { e = String(e || ""); const i = e.indexOf("@"); return i > 2 ? e.slice(0, 2) + "***" + e.slice(i) : i > 0 ? e.slice(0, 1) + "***" + e.slice(i) : "***"; };
function pwHash(pw, salt) { salt = salt || crypto.randomBytes(16).toString("hex"); return { s: salt, h: crypto.scryptSync(String(pw), salt, 32).toString("hex") }; }
function pwOk(pw, rec) {
  if (!rec || !rec.s || !rec.h) return false;
  const a = Buffer.from(pwHash(pw, rec.s).h, "hex"), b = Buffer.from(rec.h, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const r6 = (n) => Math.round((n || 0) * 1e6) / 1e6;
const clean = (v, n) => String(v || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);

function mount(app, store, cfg, h) {
  const { S, jsonBody, ipOf, ownerHashOf } = h; const touch = h.touch || (() => {});
  let AX = null;                                                                  // v51: account security (neeche mount) · v52: email nahi — sab Telegram bot se
  const RT = () => cfg.PAYOUT_PER_VIEW_USD, SRT = () => cfg.SHORT_PER_1000_USD / 1000;     // v50: shortener visit ka alag rate · v77: admin panel se badle to turant (getter)
  const dayKey = (ms) => new Date(ms + cfg.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
  const rlAuth = limiter({ windowMs: 10 * 60e3, max: 15, key: (r) => "a|" + ipOf(r) });
  const rlMe = limiter({ windowMs: 60e3, max: 90, key: (r) => "me|" + ipOf(r) });
  const rlWd = limiter({ windowMs: 3600e3, max: 6, key: (r) => "wd|" + ipOf(r) });
  const tokenFor = (a) => S.sign({ t: "a", a: a._id, v: a.tv || 0, exp: Date.now() + TOKEN_MS });      // v51: v = token version (sab device logout)
  const tokOf = (req) => { const m = /^Bearer\s+(.+)$/.exec(String(req.get("authorization") || "")); const t = m ? S.verify(m[1]) : null; return t && t.t === "a" && typeof t.a === "string" ? t : null; };
  const acctOf = (req) => { const t = tokOf(req); return t ? t.a : ""; };
  const DEV_RE = /^[a-f0-9]{24}$/, devSeen = new Map();
  const devOf = (req) => { const d = String(req.get("x-dev") || "").toLowerCase(); return DEV_RE.test(d) ? d : ""; };
  async function need(req, res) {
    const t = tokOf(req); const a = t ? await store.getAccount(t.a) : null;
    if (!a || (a.tv || 0) !== (t.v || 0)) { res.status(401).json({ ok: false, error: "login_required" }); return null; }
    if (a.banned) { res.status(403).json({ ok: false, error: "banned" }); return null; }
    touch(a._id, "");
    const dev = devOf(req);       // v49: kis phone / browser se account chala (ek phone = ek free withdraw)
    if (dev && devSeen.get(a._id + "|" + dev) !== 1) {
      if (devSeen.size > 50000) devSeen.clear(); devSeen.set(a._id + "|" + dev, 1);
      try { await store.addDev(a._id, dev); a.devs = (a.devs || []).concat([dev]); } catch (e) { console.error("addDev", e); }
    }
    return a;
  }
  // v49: is phone se pehle kisi doosre account ka withdraw ho chuka -> is account ka withdraw band (₹40 + UTR -> admin approve se khulta hai)
  async function phoneLock(a) {
    if (!cfg.PHONE_WD_LOCK || a.wdUnlock) return null;
    let lock = a.wdLock || null;
    if (!lock) {
      const devs = [...new Set(a.devs || [])]; if (!devs.length) return null;
      const sibs = await store.acctsWithDevs(devs, a._id); if (!sibs.length) return null;
      const other = await store.firstWithdrawal(sibs); if (!other) return null;
      const mine = await store.firstWithdrawal([a._id]); if (mine && mine.at <= other.at) return null;
      lock = { at: Date.now(), other: other.acct };
      await store.updateAccount(a._id, { wdLock: lock });
    }
    const last = await store.lastUnlock(a._id);
    return { feeInr: cfg.UNLOCK_FEE_INR, upi: cfg.UNLOCK_UPI, qr: "/img/unlock_qr.png", req: last ? last.status : "" };
  }
  const pub = (a) => ({ id: a._id, email: a.email, name: a.name || "", createdAt: a.createdAt, pay: a.pay || null, ref: a._id });
  async function claim(req, a) {         // purane (bina account) links isi account me jod do
    const o = String((req.body || {}).ownerId || req.get("x-owner-id") || "");
    if (OWNER_RE.test(o)) { try { return await store.claimOwner(S.hash("own|" + o), a._id); } catch (e) { return 0; } }
    return 0;
  }
  async function money(a) {
    const views = await store.viewsByAcct(a._id), sviews = await store.sviewsByAcct(a._id);
    const ref = await store.refInfo(a._id);
    const earned = r6(views * RT() + sviews * SRT()), refEarned = r6((ref.views * RT() + (ref.sviews || 0) * SRT()) * cfg.REF_PCT / 100);
    const wd = await store.sumWithdrawals(a._id);
    const ads = typeof store.adHeld === "function" ? r6(await store.adHeld(a._id)) : 0;          // v50.4: apne ad par lagaya paisa
    const adj = store.col ? r6((await store.col("ledger").find({ acct: a._id }, { limit: 2000 })).reduce((x, l) => x + (l.usd || 0), 0)) : 0;   // v51: admin ka sudhaar (ledger)
    const available = Math.max(0, r6(earned + refEarned - wd.paid - ads + adj));
    return { views: views + sviews, postViews: views, linkVisits: sviews, earned, refEarned, refCount: ref.count, pending: r6(wd.pending), withdrawn: r6(wd.done), adSpend: ads, adjust: adj, available };
  }

  // ---------- signup / login ----------
  app.post("/api/auth/signup", rlAuth, jsonBody, async (req, res) => {
    try {
      const b = req.body || {}, email = String(b.email || "").trim().toLowerCase(), pw = String(b.password || "");
      if (b.agree !== true) return res.status(400).json({ ok: false, error: "agree_required" });
      if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: "bad_email" });
      if (pw.length < 6 || pw.length > 100) return res.status(400).json({ ok: false, error: "weak_password" });
      let refBy = String(b.ref || "").trim();
      if (refBy && !(/^[A-Za-z0-9_-]{6,32}$/.test(refBy) && await store.getAccount(refBy))) refBy = "";
      const a = { _id: newId(9), email, name: clean(b.name, 40) || email.split("@")[0], pw: await AX.hashPw(pw), createdAt: Date.now(), refBy: refBy || null, pay: null, banned: false, ipHash: S.hash(ipOf(req)), logins: [] };
      try { await store.createAccount(a); } catch (e) { if (e && e.code === 11000) return res.status(409).json({ ok: false, error: "email_taken" }); throw e; }
      const claimed = await claim(req, a);
      await AX.refCheck(a, req, devOf(req)).catch((e) => console.error("refCheck", e));
      await AX.afterLogin(req, a).catch(() => {});
      if (h.notify) h.notify.send("🆕 <b>Naya user (website)</b>\n" + h.notify.esc(a.name) + " · " + h.notify.esc(maskMail(a.email)) + (a.refBy ? "\n👥 refer se" : ""));
      res.json({ ok: true, token: tokenFor(a), me: pub(a), claimed });
    } catch (e) { console.error("signup", e); res.status(500).json({ ok: false, error: "server" }); }
  });
  app.post("/api/auth/login", rlAuth, jsonBody, async (req, res) => {
    try {
      const b = req.body || {}, email = String(b.email || "").trim().toLowerCase();
      const a = EMAIL_RE.test(email) ? await store.getAccountByEmail(email) : null;
      if (a && AX.lockedAcct(a)) return res.status(429).json({ ok: false, error: "acct_locked" });
      if (!a || !(await AX.checkPw(b.password, a.pw))) { if (a) await AX.loginFail(a); return res.status(401).json({ ok: false, error: "wrong_login" }); }
      if (a.banned) return res.status(403).json({ ok: false, error: "banned" });
      if (AX.twofaOn(a)) {                                   // v51: 2-step login
        if (!b.code) return res.status(401).json({ ok: false, error: "need_2fa" });
        if (!AX.totpCheck(a, b.code)) { await AX.loginFail(a); return res.status(401).json({ ok: false, error: "bad_code" }); }
      }
      if (!a.pw.a) await store.updateAccount(a._id, { pw: await AX.hashPw(b.password) });     // purana scrypt -> Argon2id
      const claimed = await claim(req, a);
      await AX.afterLogin(req, a).catch(() => {});
      res.json({ ok: true, token: tokenFor(a), me: pub(a), claimed });
    } catch (e) { console.error("login", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  // ---------- v58: Google se login (same email = same account) ----------
  // Flow: /api/auth/google/start -> Google -> /api/auth/google/cb (server khud Google se code badalta hai) -> /#/g/<ek-baar-ka-code> -> /api/auth/google/finish
  const GOK = () => !!(cfg.GOOGLE_CLIENT_ID && cfg.GOOGLE_CLIENT_SECRET && /^https:\/\//.test(cfg.PUBLIC_URL || ""));
  const GCB = () => cfg.PUBLIC_URL + "/api/auth/google/cb";
  const GCBX = () => (cfg.PUBLIC_URL0 || cfg.PUBLIC_URL) + "/api/auth/google/cb";       // v62: Google Console me yahi address register hai
  const GONE = new Map();          // ek-baar-ka code -> { a, tfa, exp, n }
  const rlG = limiter({ windowMs: 10 * 60e3, max: 30, key: (r) => "g|" + ipOf(r) });
  const ck = (req, k) => { const m = new RegExp("(?:^|;\\s*)" + k + "=([A-Za-z0-9_-]{6,80})").exec(String(req.headers.cookie || "")); return m ? m[1] : ""; };
  const gBack = (res, msg) => res.redirect(302, "/#/login?g=" + encodeURIComponent(msg));
  /* Google ke claims se account: same email = wahi account; naya ho to banao */
  async function gAccount(req, c, ref) {
    const email = String(c.email || "").trim().toLowerCase(); if (!EMAIL_RE.test(email) || /@t\.links$/.test(email)) return { error: "google" };
    let a = await store.getAccountByEmail(email), fresh = false;
    if (a) {
      if (a.banned) return { error: "banned" };
      if (AX.lockedAcct(a)) return { error: "locked" };
      if (!a.gsub) await store.updateAccount(a._id, { gsub: String(c.sub || "").slice(0, 64) });
      else if (c.sub && a.gsub !== String(c.sub)) return { error: "google" };
    } else {
      let refBy = /^[A-Za-z0-9_-]{6,32}$/.test(String(ref || "")) ? String(ref) : ""; if (refBy && !(await store.getAccount(refBy))) refBy = "";
      a = { _id: newId(9), email, name: clean(c.name || c.given_name, 40) || email.split("@")[0], pw: await AX.hashPw(crypto.randomBytes(18).toString("hex")), createdAt: Date.now(), refBy: refBy || null, pay: null, banned: false, ipHash: S.hash(ipOf(req)), logins: [], via: "google", gsub: String(c.sub || "").slice(0, 64) };
      try { await store.createAccount(a); fresh = true; } catch (e) { const b = await store.getAccountByEmail(email); if (!b) throw e; a = b; }
      await AX.refCheck(a, req, devOf(req)).catch(() => {});
      if (h.notify) h.notify.send("🆕 <b>Naya user (Google)</b>\n" + h.notify.esc(a.name) + " · " + h.notify.esc(maskMail(a.email)) + (a.refBy ? "\n👥 refer se" : ""));
    }
    return { a, fresh };
  }
  /* v59: Google button (GIS) ka ID token yahin jaancho — Google ki public keys cache me (har login par Google ko call nahi) */
  const GK = { keys: {}, exp: 0, forced: 0 };
  async function gKeys(force) {
    if (Object.keys(GK.keys).length && Date.now() < GK.exp && (!force || Date.now() - GK.forced < 300e3)) return GK.keys;
    if (force) GK.forced = Date.now();
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 10000);
    try {
      const r = await fetch("https://www.googleapis.com/oauth2/v3/certs", { signal: ctrl.signal }); const j = await r.json().catch(() => ({}));
      const m = /max-age=(\d+)/.exec(r.headers.get("cache-control") || ""); const ttl = Math.min(Math.max(m ? +m[1] : 3600, 600), 86400) * 1000;
      const keys = {}; for (const k of (j && j.keys) || []) if (k && k.kty === "RSA" && k.kid && k.n && k.e) keys[k.kid] = k;
      if (Object.keys(keys).length) { GK.keys = keys; GK.exp = Date.now() + ttl; }
    } catch (e) { console.error("google certs", e.message || e); } finally { clearTimeout(tm); }
    return GK.keys;
  }
  async function gVerify(cred) {
    if (!cfg.GOOGLE_CLIENT_ID || typeof cred !== "string" || cred.length > 4096) return null;
    const p = cred.split("."); if (p.length !== 3) return null;
    let hd, c; try { hd = JSON.parse(Buffer.from(p[0], "base64url").toString("utf8")); c = JSON.parse(Buffer.from(p[1], "base64url").toString("utf8")); } catch (e) { return null; }
    if (!hd || hd.alg !== "RS256" || !hd.kid) return null;
    let jwk = (await gKeys())[hd.kid]; if (!jwk) jwk = (await gKeys(true))[hd.kid]; if (!jwk) return null;
    let ok = false; try { ok = crypto.verify("RSA-SHA256", Buffer.from(p[0] + "." + p[1]), crypto.createPublicKey({ key: { kty: "RSA", n: jwk.n, e: jwk.e }, format: "jwk" }), Buffer.from(p[2], "base64url")); } catch (e) { ok = false; }
    if (!ok) return null;
    if (c.aud !== cfg.GOOGLE_CLIENT_ID || !["accounts.google.com", "https://accounts.google.com"].includes(c.iss) || !(c.exp > Date.now() / 1000 - 60) || (c.email_verified !== true && c.email_verified !== "true")) return null;
    return c;
  }
  h.gVerify = gVerify;
  app.post("/api/auth/google/gis", rlAuth, jsonBody, async (req, res) => {
    try {
      const b = req.body || {}; const c = await gVerify(String(b.credential || ""));
      if (!c) return res.status(401).json({ ok: false, error: "google" });
      const ga = await gAccount(req, c, b.ref); if (ga.error) return res.status(ga.error === "banned" ? 403 : 401).json({ ok: false, error: ga.error });
      const a = ga.a;
      if (AX.twofaOn(a)) {
        if (!b.code) return res.status(401).json({ ok: false, error: "need_2fa" });
        if (!AX.totpCheck(a, b.code)) { await AX.loginFail(a); return res.status(401).json({ ok: false, error: "bad_code" }); }
      }
      const claimed = await claim(req, a);
      await AX.afterLogin(req, a).catch(() => {});
      res.json({ ok: true, token: tokenFor(a), me: pub(a), claimed, fresh: ga.fresh });
    } catch (e) { console.error("google gis", e); res.status(500).json({ ok: false, error: "server" }); }
  });
  app.get("/api/auth/google/on", (req, res) => { res.set("Cache-Control", "no-store"); res.json({ ok: true, on: GOK() || !!cfg.GOOGLE_CLIENT_ID, cid: cfg.GOOGLE_CLIENT_ID || "", gis: !!cfg.GOOGLE_CLIENT_ID, redirect: GOK() }); });
  app.get("/api/auth/google/start", rlG, (req, res) => {
    if (!GOK()) return gBack(res, "off");
    const n = crypto.randomBytes(18).toString("base64url"), ref = /^[A-Za-z0-9_-]{6,32}$/.test(String(req.query.ref || "")) ? String(req.query.ref) : "";
    const own = OWNER_RE.test(String(req.query.o || "")) ? String(req.query.o) : "";
    const state = S.sign({ t: "gs", n, ref, own, exp: Date.now() + 10 * 60e3 });
    res.set("Set-Cookie", "asbg=" + n + "; Path=/api/auth/google; Max-Age=600; HttpOnly; Secure; SameSite=Lax");
    const q = new URLSearchParams({ client_id: cfg.GOOGLE_CLIENT_ID, redirect_uri: GCB(), response_type: "code", scope: "openid email profile", state, prompt: "select_account", access_type: "online" });
    res.redirect(302, "https://accounts.google.com/o/oauth2/v2/auth?" + q.toString());
  });
  app.get("/api/auth/google/cb", rlG, async (req, res) => {
    try {
      if (!GOK()) return gBack(res, "off");
      if (req.query.error) return gBack(res, "cancel");
      const st = S.verify(String(req.query.state || "")); const n = ck(req, "asbg");
      if (!st || st.t !== "gs" || !n || n !== st.n) return gBack(res, "state");
      res.set("Set-Cookie", "asbg=; Path=/api/auth/google; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
      const code = String(req.query.code || ""); if (!code || code.length > 600) return gBack(res, "state");
      const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 12000);
      let j = {};
      try {
        const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal: ctrl.signal,
          body: new URLSearchParams({ code, client_id: cfg.GOOGLE_CLIENT_ID, client_secret: cfg.GOOGLE_CLIENT_SECRET, redirect_uri: GCB(), grant_type: "authorization_code" }).toString() });
        j = await r.json().catch(() => ({}));
      } finally { clearTimeout(tm); }
      const idt = String(j.id_token || "").split(".");
      if (idt.length !== 3) return gBack(res, "google");
      // id_token seedha Google ke token server se (HTTPS) aaya hai — Google ke hisaab se iska sign dobara jaanchna zaroori nahi; baaki sab jaancho
      let c = {}; try { c = JSON.parse(Buffer.from(idt[1], "base64url").toString("utf8")); } catch (e) { return gBack(res, "google"); }
      const now = Date.now() / 1000;
      if (c.aud !== cfg.GOOGLE_CLIENT_ID || !["accounts.google.com", "https://accounts.google.com"].includes(c.iss) || !(c.exp > now) || c.email_verified !== true && c.email_verified !== "true") return gBack(res, "google");
      const ga = await gAccount(req, c, st.ref); if (ga.error) return gBack(res, ga.error); const a = ga.a, fresh = ga.fresh;
      const one = crypto.randomBytes(24).toString("base64url");
      if (GONE.size > 5000) for (const [k, v] of GONE) if (v.exp < Date.now()) GONE.delete(k);
      GONE.set(one, { a: a._id, tfa: AX.twofaOn(a), exp: Date.now() + 5 * 60e3, n: 0, own: st.own, fresh });
      res.redirect(302, "/#/g/" + one);
    } catch (e) { console.error("google login", e); gBack(res, "server"); }
  });
  /* v62: Google button "redirect" tareeka (phone par popup ki jagah) — Google is address par POST karta hai (credential).
     Wahi address jo Google Console me "Authorized redirect URI" hai. Nonce cookie se pakka ki ye login isi browser ne shuru kiya. */
  const formBody = require("express").urlencoded({ extended: false, limit: "16kb" });
  app.post("/api/auth/google/cb", rlG, formBody, async (req, res) => {
    try {
      const b = req.body || {}; const n = ck(req, "asbgn");
      const c = await gVerify(String(b.credential || ""));
      if (!c) return gBack(res, "google");
      if (!n || c.nonce !== n) return gBack(res, "state");
      res.set("Set-Cookie", "asbgn=; Path=/api/auth/google; Max-Age=0; HttpOnly; Secure; SameSite=None");
      const rr = String(ck(req, "asbgr") || ""); const ref = /^[A-Za-z0-9_-]{6,32}$/.test(rr) ? rr : "";
      const ga = await gAccount(req, c, ref); if (ga.error) return gBack(res, ga.error);
      const one = crypto.randomBytes(24).toString("base64url");
      if (GONE.size > 5000) for (const [k, v] of GONE) if (v.exp < Date.now()) GONE.delete(k);
      GONE.set(one, { a: ga.a._id, tfa: AX.twofaOn(ga.a), exp: Date.now() + 5 * 60e3, n: 0, own: "", fresh: ga.fresh });
      res.redirect(303, "/#/g/" + one);
    } catch (e) { console.error("google cb post", e); gBack(res, "server"); }
  });
  /* nonce: button banne se pehle — HttpOnly cookie (Google ke POST ke saath wapas aati hai: SameSite=None) */
  app.post("/api/auth/google/nonce", rlG, jsonBody, (req, res) => {
    const n = crypto.randomBytes(18).toString("base64url"); const ref = /^[A-Za-z0-9_-]{6,32}$/.test(String((req.body || {}).ref || "")) ? String(req.body.ref) : "";
    res.set("Cache-Control", "no-store").append("Set-Cookie", "asbgn=" + n + "; Path=/api/auth/google; Max-Age=900; HttpOnly; Secure; SameSite=None");
    if (ref) res.append("Set-Cookie", "asbgr=" + ref + "; Path=/api/auth/google; Max-Age=900; HttpOnly; Secure; SameSite=None");
    res.json({ ok: true, nonce: n, login_uri: GCBX() });
  });
  app.post("/api/auth/google/finish", rlAuth, jsonBody, async (req, res) => {
    try {
      const b = req.body || {}, k = String(b.c || ""), g = GONE.get(k);
      if (!g || g.exp < Date.now()) { GONE.delete(k); return res.status(400).json({ ok: false, error: "expired" }); }
      const a = await store.getAccount(g.a); if (!a || a.banned) { GONE.delete(k); return res.status(403).json({ ok: false, error: "banned" }); }
      if (g.tfa) {
        if (!b.code) return res.status(401).json({ ok: false, error: "need_2fa" });
        if (!AX.totpCheck(a, b.code)) { if (++g.n >= 5) GONE.delete(k); await AX.loginFail(a); return res.status(401).json({ ok: false, error: "bad_code" }); }
      }
      GONE.delete(k);
      if (g.own && !b.ownerId) b.ownerId = g.own;
      const claimed = await claim(req, a);
      await AX.afterLogin(req, a).catch(() => {});
      res.json({ ok: true, token: tokenFor(a), me: pub(a), claimed, fresh: g.fresh });
    } catch (e) { console.error("google finish", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  // ---------- me ----------
  app.get("/api/me", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    res.json({ ok: true, me: pub(a), money: await money(a), cfg: { perViewUsd: RT(), per1000Usd: r6(RT() * 1000), short1000Usd: cfg.SHORT_PER_1000_USD, shortWait: cfg.SHORT_WAIT_SECONDS, ptsPerUsd: cfg.PTS_PER_USD, inactiveDays: cfg.INACTIVE_DAYS, minWithdrawUsd: cfg.MIN_WITHDRAW_USD, refPct: cfg.REF_PCT, methods: METHODS, support: cfg.SUPPORT_URL } });
  });
  app.post("/api/me/password", rlAuth, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const b = req.body || {};
    if (!(await AX.checkPw(b.old, a.pw))) return res.status(400).json({ ok: false, error: "wrong_password" });
    if (String(b.password || "").length < 6 || String(b.password).length > 100) return res.status(400).json({ ok: false, error: "weak_password" });
    const tv = (a.tv || 0) + 1;                                       // v51: password badla = baaki device logout
    await store.updateAccount(a._id, { pw: await AX.hashPw(b.password), tv });
    if (a.tg && h.hub && h.hub.userMsg) h.hub.userMsg(a.tg, "🔑 Aapka password badla gaya. Aap nahi the to turant support se baat karo.").catch(() => {});
    res.json({ ok: true, token: tokenFor({ ...a, tv }) });
  });
  app.post("/api/me/profile", rlMe, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const b = req.body || {}, set = {};
    if (b.name != null) set.name = clean(b.name, 40) || a.name;
    if (b.pay) {
      const m = String(b.pay.method || ""), id = clean(b.pay.id, 120);
      if (!METHODS[m]) return res.status(400).json({ ok: false, error: "bad_method" });
      if (id.length < 4) return res.status(400).json({ ok: false, error: "bad_pay_id" });
      set.pay = { method: m, id };
    }
    await store.updateAccount(a._id, set); res.json({ ok: true, me: pub({ ...a, ...set }) });
  });

  // ---------- stats (dashboard) ----------
  app.get("/api/me/stats", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const now = Date.now(), today = dayKey(now);
    let month = String(req.query.month || today.slice(0, 7)); if (!/^\d{4}-\d{2}$/.test(month)) month = today.slice(0, 7);
    const [y, mo] = month.split("-").map(Number), days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const rows = await store.dailyRange(a._id, month + "-01", month + "-" + String(days).padStart(2, "0"));
    const usdOf = (r) => (r ? (r.views || 0) * RT() + (r.sv || 0) * SRT() : 0), cnt = (r) => (r ? (r.views || 0) + (r.sv || 0) : 0);
    const by = {}; rows.forEach((r) => { by[r.day] = r; });
    const list = []; for (let d = 1; d <= days; d++) { const k = month + "-" + String(d).padStart(2, "0"); list.push({ day: k, views: cnt(by[k]), usd: r6(usdOf(by[k])) }); }
    const last7 = await store.dailyRange(a._id, dayKey(now - 7 * 86400000), dayKey(now - 86400000));
    const avg7usd = last7.reduce((s, r) => s + usdOf(r), 0) / 7;
    const tRow = (await store.dailyRange(a._id, today, today))[0];
    const tv = cnt(tRow);
    const months = []; const c0 = new Date(a.createdAt || now); const cy = c0.getUTCFullYear(), cm = c0.getUTCMonth();
    for (let k = 0; k < 24; k++) { const d = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 - k, 1)); if (d.getUTCFullYear() < cy || (d.getUTCFullYear() === cy && d.getUTCMonth() < cm)) break; months.push(d.toISOString().slice(0, 7)); }
    res.json({ ok: true, month, months: months.length ? months : [today.slice(0, 7)], days: list, today: { views: tv, usd: r6(usdOf(tRow)) },
      expected: r6(avg7usd), money: await money(a), per1000Usd: r6(RT() * 1000), short1000Usd: cfg.SHORT_PER_1000_USD, tz: "Asia/Kolkata" });
  });

  // ---------- referrals ----------
  app.get("/api/me/referrals", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const r = await store.refInfo(a._id);
    res.json({ ok: true, code: a._id, pct: cfg.REF_PCT, count: r.count, earned: r6((r.views * RT() + (r.sviews || 0) * SRT()) * cfg.REF_PCT / 100), list: r.list });
  });

  // ---------- withdraw ----------
  const wdPub = (w) => ({ id: w._id, usd: w.usd, method: METHODS[w.method] || w.method, payId: w.payId, status: w.status, at: w.at, doneAt: w.doneAt || null, note: w.note || "" });
  app.get("/api/me/withdrawals", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    res.json({ ok: true, rows: (await store.listWithdrawals(a._id)).map(wdPub), money: await money(a), min: cfg.MIN_WITHDRAW_USD, pay: a.pay || null, methods: METHODS });
  });
  // v50.3: website aur ASB Links bot dono yahi use karte hain (ek hi rule: min, balance, 2 pending, ek phone ek free withdraw)
  async function withdrawCore(a, usdIn) {
    const lock = await phoneLock(a);
    if (lock) return { st: 403, ok: false, error: "phone_lock", lock };
    if (!a.pay || !METHODS[a.pay.method]) return { st: 400, ok: false, error: "set_payment" };
    const m = await money(a), usd = r6(Number(usdIn || 0));
    if (!(usd > 0)) return { st: 400, ok: false, error: "bad_amount" };
    if (usd < cfg.MIN_WITHDRAW_USD) return { st: 400, ok: false, error: "below_min", min: cfg.MIN_WITHDRAW_USD };
    if (usd > m.available + 1e-9) return { st: 400, ok: false, error: "low_balance", available: m.available };
    const open = (await store.listWithdrawals(a._id)).filter((w) => w.status === "pending").length;
    if (open >= 2) return { st: 400, ok: false, error: "too_many_pending" };
    const w = { _id: newId(9), acct: a._id, email: a.email, usd, method: a.pay.method, payId: a.pay.id, status: "pending", at: Date.now(), doneAt: null, note: "" };
    await store.createWithdrawal(w);
    if (h.notify) h.notify.send("💸 <b>Withdraw request</b>\n$" + usd.toFixed(2) + " · " + h.notify.esc(METHODS[a.pay.method]) + "\n" + h.notify.esc(a.name || "") + " · " + h.notify.esc(a.tg ? "Telegram bot" : maskMail(a.email)) + "\nAdmin panel me check karo.");
    return { st: 200, ok: true, row: wdPub(w), money: await money(a) };
  }
  app.post("/api/me/withdrawals", rlWd, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const r = await withdrawCore(a, (req.body || {}).usd); const st = r.st; delete r.st;
    res.status(st).json(r);
  });

  // ---------- v49: ₹40 unlock (UTR) ----------
  const UTR_RE = /^[A-Z0-9]{10,30}$/;
  const rlUl = limiter({ windowMs: 3600e3, max: 10, key: (r) => "ul|" + ipOf(r) });
  app.post("/api/me/unlock", rlUl, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const utr = String((req.body || {}).utr || "").replace(/[\s-]/g, "").toUpperCase().slice(0, 40);
    if (!UTR_RE.test(utr)) return res.status(400).json({ ok: false, error: "bad_utr" });
    if (a.wdUnlock || !a.wdLock) return res.status(400).json({ ok: false, error: "not_locked" });
    const last = await store.lastUnlock(a._id);
    if (last && last.status === "pending") return res.status(400).json({ ok: false, error: "unlock_pending" });
    if (await store.countUnlocksSince(a._id, Date.now() - 86400000) >= 5) return res.status(429).json({ ok: false, error: "too_many_requests" });
    try { await store.createUnlock({ _id: newId(9), acct: a._id, email: a.email, utr, feeInr: cfg.UNLOCK_FEE_INR, upi: cfg.UNLOCK_UPI, other: (a.wdLock || {}).other || "", status: "pending", at: Date.now() }); }
    catch (e) { if (e && e.code === 11000) return res.status(400).json({ ok: false, error: "utr_used" }); console.error("unlock", e); return res.status(500).json({ ok: false, error: "server" }); }
    res.json({ ok: true });
  });

  // ---------- public numbers (landing page) ----------
  let pubCache = { at: 0, v: null };
  app.get("/api/stats", async (req, res) => {
    try {
      if (!pubCache.v || Date.now() - pubCache.at > 5 * 60e3) pubCache = { at: Date.now(), v: await store.publicStats() };
      res.set("Cache-Control", "public, max-age=120");
      res.json({ ok: true, ...pubCache.v, per1000Usd: r6(RT() * 1000), short1000Usd: cfg.SHORT_PER_1000_USD, ptsPerUsd: cfg.PTS_PER_USD, minWithdrawUsd: cfg.MIN_WITHDRAW_USD, refPct: cfg.REF_PCT, advCpm: cfg.ADV_CPM_USD, advMin: cfg.ADV_MIN_USD, advOn: cfg.ADV_ON, wait: cfg.SHORT_WAIT_SECONDS, pages: cfg.SHORT_PAGES });
    } catch (e) { res.json({ ok: true, views: 0, posts: 0, links: 0, creators: 0, per1000Usd: r6(RT() * 1000), short1000Usd: cfg.SHORT_PER_1000_USD, ptsPerUsd: cfg.PTS_PER_USD, minWithdrawUsd: cfg.MIN_WITHDRAW_USD, refPct: cfg.REF_PCT, advCpm: cfg.ADV_CPM_USD, advMin: cfg.ADV_MIN_USD, advOn: cfg.ADV_ON, wait: cfg.SHORT_WAIT_SECONDS, pages: cfg.SHORT_PAGES }); }
  });

  // ---------- admin: payouts ----------
  const isAdmin = h.isAdmin || ((req) => { if (!cfg.ADMIN_KEY) return false; const a = crypto.createHash("sha256").update(String(req.get("x-admin-key") || "")).digest(), b = crypto.createHash("sha256").update(cfg.ADMIN_KEY).digest(); return crypto.timingSafeEqual(a, b); });
  app.get("/api/admin/unlocks", async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const st = ["pending", "approved", "rejected"].includes(String(req.query.status)) ? String(req.query.status) : "";
    res.json({ ok: true, rows: await store.adminUnlocks(st) });
  });
  app.post("/api/admin/unlocks/:id", jsonBody, async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const st = String((req.body || {}).status || "");
    if (!WD_ID.test(req.params.id) || !["approved", "rejected"].includes(st)) return res.status(400).json({ ok: false });
    const u = await store.setUnlock(req.params.id, "pending", { status: st, doneAt: Date.now() });
    if (!u) return res.json({ ok: false, error: "already" });
    if (st === "approved") await store.updateAccount(u.acct, { wdUnlock: true, wdUnlockAt: Date.now() });
    res.json({ ok: true });
  });
  app.get("/api/admin/withdrawals", async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const st = STATUSES.includes(String(req.query.status)) ? String(req.query.status) : "";
    res.json({ ok: true, rows: (await store.adminWithdrawals(st)).map((w) => ({ ...wdPub(w), email: w.email, acct: w.acct })) });
  });
  app.post("/api/admin/withdrawals/:id", jsonBody, async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const st = String((req.body || {}).status || "");
    if (!WD_ID.test(req.params.id) || !STATUSES.includes(st)) return res.status(400).json({ ok: false });
    res.json({ ok: await wdSet(req.params.id, st, (req.body || {}).note) });
  });
  // v51: withdraw ka status badlo + user ko Telegram / email par khabar (website admin aur bot admin dono yahi use karte hain)
  const WD_MSG = { approved: "✅ Aapki withdraw request approve ho gayi — payment jald.", complete: "💸 Payment bhej diya gaya!", cancelled: "❌ Withdraw request cancel hui.", returned: "↩ Withdraw ka paisa balance me wapas aaya." };
  async function wdSet(id, st, note) {
    if (!WD_ID.test(String(id)) || !STATUSES.includes(st)) return false;
    const ok = await store.setWithdrawal(String(id), { status: st, note: clean(note, 200), doneAt: Date.now() });
    if (ok && WD_MSG[st]) {
      const w = (await store.adminWithdrawals(st)).find((x) => x._id === String(id)); const a = w && await store.getAccount(w.acct);
      if (a) {
        const txt = WD_MSG[st] + " ($" + Number(w.usd).toFixed(2) + ")" + (note ? "\nNote: " + clean(note, 200) : "");
        if (a.tg && h.hub && h.hub.userMsg) h.hub.userMsg(a.tg, "💸 <b>Withdraw update</b>\n" + txt.replace(/[<>&]/g, "")).catch(() => {});
      }
    }
    return ok;
  }
  app.post("/api/admin/accounts/:id/ban", jsonBody, async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    res.json({ ok: await store.updateAccount(String(req.params.id), { banned: (req.body || {}).banned !== false }) });
  });

  AX = require("./acctx").mount(app, store, cfg, { S, jsonBody, ipOf, need, notify: h.notify, hub: h.hub || {}, pub, tokenFor, money });
  return { wdSet, acctOf, need, isAdmin, money, withdrawCore, tokenFor, pub, METHODS, pwHash, AX };
}
module.exports = { mount, pwHash, pwOk };
