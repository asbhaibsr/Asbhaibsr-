"use strict";
/* Copyright by - @asbhaibsr
   v53: ASB Rewards Mini App + main website ke andar ASB Links.
   Mini App apne server (MAIN_APP_URL) se ek "link pass" leti hai (Telegram initData / app login se), yahan bhejti hai,
   yeh server MAIN_APP_URL se pass check karta hai (ek hi baar chalta hai, 2 min) aur us user ka ASB Links account deta hai.
   Koi secret frontend me nahi — pass sirf main server bana sakta hai, aur sirf main server bata sakta hai ki pass asli hai. */
const crypto = require("crypto");
const { limiter } = require("./security");

const APP_UID_BASE = 100000000000;            // main app: isse upar = Google / email account, neeche = Telegram id
const PASS_RE = /^[A-Za-z0-9_-]{20,400}\.[a-f0-9]{40}$/;
const SESSION_MS = 12 * 3600e3;               // Mini App ka token 12 ghante (website ka 90 din)

// CORS: sirf Mini App / main website ke origin se, Authorization header ke saath (routes se pehle lagta hai)
function cors(app, cfg) {
  const allowed = (o) => !!o && cfg.ALLOWED_ORIGINS.has(o);
  // CORS: sirf Mini App / main website ke origin se, Authorization header ke saath
  app.use(["/api/me", "/api/auth/mainpass"], (req, res, next) => {
    const o = req.get("origin");
    if (allowed(o)) res.set({ "Access-Control-Allow-Origin": o, "Vary": "Origin", "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Dev", "Access-Control-Max-Age": "600" });
    if (req.method === "OPTIONS") return res.status(allowed(o) ? 204 : 403).end();
    next();
  });
}

function mount(app, store, cfg, h) {
  const { S, jsonBody, ipOf, acc, lb, notify } = h;
  const used = new Map();                     // ek pass = ek baar
  const rl = limiter({ windowMs: 10 * 60e3, max: 40, key: (r) => "mp|" + ipOf(r) });
  async function check(pass) {
    if (!cfg.MAIN_APP_URL) return null;
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 5000);
    try {
      const r = await (h.fetch || fetch)(cfg.MAIN_APP_URL + "/api/links/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass }), signal: ctrl.signal });
      const j = await r.json().catch(() => null);
      return j && j.ok && /^\d{4,15}$/.test(String(j.u)) ? j : null;
    } catch (e) { return null; } finally { clearTimeout(tm); }
  }
  const clean = (v, n) => String(v || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
  async function accountFor(j) {
    const u = Number(j.u);
    if (u < APP_UID_BASE) return lb.acctOf({ id: u, first_name: clean(j.name, 40) || "User", username: clean(j.uname, 40) });
    let a = await store.getAccountByMain(u);
    if (a) return a.banned ? { banned: true } : a;
    a = { _id: require("./security").newId(9), email: `m${u}@app.links`, name: clean(j.name, 40) || "User", pw: acc.pwHash(crypto.randomBytes(18).toString("hex")),
      createdAt: Date.now(), refBy: null, pay: null, banned: false, mainUid: u, via: "app" };
    try { await store.createAccount(a); } catch (e) { const b = await store.getAccountByMain(u); if (b) return b; throw e; }
    if (notify) notify.send("🆕 <b>Naya user (ASB Rewards app)</b>\n" + notify.esc(a.name));
    return a;
  }
  app.post("/api/auth/mainpass", rl, jsonBody, async (req, res) => {
    try {
      const pass = String((req.body || {}).pass || "");
      if (!PASS_RE.test(pass)) return res.status(400).json({ ok: false, error: "bad_pass" });
      const k = crypto.createHash("sha256").update(pass).digest("hex");
      if (used.has(k)) return res.status(401).json({ ok: false, error: "pass_used" });
      used.set(k, Date.now()); if (used.size > 20000) for (const [x, t] of used) if (Date.now() - t > 600e3) used.delete(x);
      const j = await check(pass);
      if (!j) return res.status(401).json({ ok: false, error: "bad_pass" });
      const a = await accountFor(j);
      if (!a || a.banned) return res.status(403).json({ ok: false, error: "banned" });
      const token = S.sign({ t: "a", a: a._id, v: a.tv || 0, exp: Date.now() + SESSION_MS, via: "ma" });
      res.json({ ok: true, token, exp: Date.now() + SESSION_MS, me: acc.pub(a), botUser: (lb.status() || {}).username || cfg.LINKS_BOT_USERNAME || "" });
    } catch (e) { console.error("mainpass", e); res.status(500).json({ ok: false, error: "server" }); }
  });
  return { accountFor };
}
module.exports = { mount, cors };
