"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
/* v50.4 · 🔐 Admin panel ka pakka taala
   - Panel ka address chhupa: /cp-<lamba code> (ADMIN_KEY se banta hai, ya ADMIN_PATH). /admin.html ab 404.
   - Login: ADMIN_KEY + (ADMIN_TG_ID ho to) Telegram par 6 ank ka code. Phir 8 ghante ka session (browser se juda).
   - Galat key: ek IP se 15 min me 5 baar galat = 30 min band. Sab IP mila kar ghante me 50 galat = 1 ghanta login band.
   - ADMIN_TG_ID set ho to seedha x-admin-key header nahi chalta — sirf session.
   - Har login / band hone ki khabar Asad ko Telegram par. */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { newId } = require("./security");

function mount(app, cfg, h) {
  const { S, jsonBody, ipOf, notify } = h;
  const KEY = cfg.ADMIN_KEY || "";
  const sha = (x) => crypto.createHash("sha256").update(String(x)).digest();
  const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
  const OTP = !!(notify && notify.canDirect);
  const PATH = KEY ? (/^\/[A-Za-z0-9_-]{12,64}$/.test(cfg.ADMIN_PATH || "") ? cfg.ADMIN_PATH : "/cp-" + sha("adm-path|" + KEY).toString("hex").slice(0, 22)) : "";
  const SESSION_MS = 8 * 3600e3;
  if (KEY && KEY.length < 16) console.warn("[admin] ADMIN_KEY chhota hai — kam se kam 16 akshar ka lamba key rakho");
  let revokedBefore = 0;
  const uaH = (req) => sha("ua|" + String(req.get("user-agent") || "")).toString("hex").slice(0, 16);

  /* ---------- galat koshish ka hisaab ---------- */
  const FAIL = new Map(); let globalFail = { n: 0, reset: Date.now() + 3600e3 }, globalLock = 0;
  const ipKey = (req) => sha("ip|" + ipOf(req)).toString("hex").slice(0, 20);
  function locked(req) {
    const now = Date.now(); if (globalLock > now) return true;
    const f = FAIL.get(ipKey(req)); return !!(f && f.lock > now);
  }
  function fail(req, why) {
    const now = Date.now(), k = ipKey(req);
    let f = FAIL.get(k); if (!f || f.reset < now) f = { n: 0, reset: now + 15 * 60e3, lock: 0 };
    f.n++; if (f.n >= 5 && f.lock < now) { f.lock = now + 30 * 60e3; if (notify) notify.send("⚠️ <b>Admin login</b>: ek IP se 5 baar galat koshish (" + notify.esc(why) + ") — 30 min band."); }
    if (FAIL.size > 50000) FAIL.clear(); FAIL.set(k, f);
    if (globalFail.reset < now) globalFail = { n: 0, reset: now + 3600e3 };
    if (++globalFail.n >= 50 && globalLock < now) { globalLock = now + 3600e3; if (notify) notify.send("🚨 <b>Admin login</b>: ghante me 50 galat koshish — 1 ghante ke liye admin login band."); }
  }

  // v51: role — owner (ADMIN_KEY wala), super, mod, support, finance (staff Telegram id se login)
  function roleOf(req) {
    const t = S.verify(String(req.get("x-admin-session") || ""));
    if (t && t.t === "adm" && t.u === uaH(req) && t.iat > revokedBefore) { if (t.r && t.r !== "owner" && h.staffRole && !h.staffRole(t.w)) return null; return { role: t.r || "owner", who: t.w || "owner" }; }
    if (KEY && !OTP) { const k = String(req.get("x-admin-key") || ""); if (k && same(k, KEY)) return { role: "owner", who: "key" }; }
    return null;
  }
  const PERM = [[/^\/(withdrawals|unlocks|adjust)/, ["finance", "super"]], [/^\/(uads|reported|links|posts|domains|ban|unban)/, ["mod", "super"]], [/^\/tickets/, ["support", "mod", "super"]],
    [/^\/users/, ["support", "mod", "finance", "super"]], [/^\/(staff|bots|logout-all)/, []], [/^\/(overview|logs|me)/, ["support", "mod", "finance", "super"]]];
  function allowed(r, path) {
    if (!r) return false; if (r.role === "owner") return true;
    for (const [re, roles] of PERM) if (re.test(path)) return roles.includes(r.role);
    return r.role === "super";                          // baaki sab (settings, storage, backup…) = super
  }
  function isAdmin(req) { const r = roleOf(req); return !!r && allowed(r, String(req.path || req.url || "").replace(/^\/api\/admin/, "")); }

  /* ---------- panel ka page (chhupa address) ---------- */
  app.get("/admin.html", (req, res) => res.status(404).type("text/plain").send("Not found"));
  if (PATH) {
    const html = () => fs.readFileSync(path.join(__dirname, "..", "public", "admin.html"), "utf8");
    app.get(PATH, (req, res) => {
      if (locked(req)) return res.status(429).type("text/plain").send("Thodi der baad");
      res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" }).type("html").send(html());
    });
  }

  /* ---------- login ---------- */
  const PEND = new Map();
  app.post("/api/admin/login", jsonBody, (req, res) => {
    res.set("Cache-Control", "no-store");
    if (!KEY) return res.status(403).json({ ok: false, error: "off" });
    if (locked(req)) return res.status(429).json({ ok: false, error: "locked" });
    const k = String((req.body || {}).key || "");
    if (!k || !same(k, KEY)) { fail(req, "galat key"); return res.status(403).json({ ok: false, error: "wrong" }); }
    if (!OTP) return res.json({ ok: true, token: issue(req), role: "owner" });
    const code = String(crypto.randomInt(0, 1e6)).padStart(6, "0"), pid = newId(12);
    for (const [x, p] of PEND) if (p.exp < Date.now()) PEND.delete(x);
    if (PEND.size > 50) PEND.clear();
    PEND.set(pid, { h: sha("otp|" + code).toString("hex"), exp: Date.now() + 5 * 60e3, tries: 0, ip: ipKey(req), u: uaH(req) });
    notify.direct("🔐 <b>ASB Links admin login code</b>: <code>" + code + "</code>\n5 minute tak. Aapne login nahi kiya to ADMIN_KEY turant badlo.").then((ok) => { if (!ok) console.error("[admin] Telegram code nahi gaya"); });
    res.json({ ok: true, otp: true, pid });
  });
  app.post("/api/admin/otp", jsonBody, (req, res) => {
    res.set("Cache-Control", "no-store");
    if (locked(req)) return res.status(429).json({ ok: false, error: "locked" });
    const b = req.body || {}, p = PEND.get(String(b.pid || ""));
    if (!p || p.exp < Date.now() || p.ip !== ipKey(req) || p.u !== uaH(req)) { fail(req, "code expire"); return res.status(403).json({ ok: false, error: "expired" }); }
    if (crypto.timingSafeEqual(Buffer.from(sha("otp|" + String(b.code || "").trim()).toString("hex")), Buffer.from(p.h))) {
      PEND.delete(String(b.pid)); return res.json({ ok: true, token: issue(req, p.role, p.who), role: p.role || "owner" });
    }
    p.tries++; if (p.tries >= 5) PEND.delete(String(b.pid)); fail(req, "galat code");
    res.status(403).json({ ok: false, error: "wrong_code" });
  });
  function issue(req, role, who) {
    const now = Date.now();
    if (notify) notify.send("✅ <b>Admin panel me login hua</b> (" + (role || "owner") + ") — aap nahi the to ADMIN_KEY turant badlo.");
    audit({ who: who || "owner", role: role || "owner" }, "login", "/api/admin/login", {});
    return S.sign({ t: "adm", n: newId(6), u: uaH(req), iat: now, exp: now + SESSION_MS, r: role || "owner", w: who || "owner" });
  }
  // v51: staff (Telegram id) login — code unke Telegram par
  app.post("/api/admin/staff-login", jsonBody, async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (locked(req)) return res.status(429).json({ ok: false, error: "locked" });
    const tg = String((req.body || {}).tg || "").trim(), role = /^\d{3,15}$/.test(tg) && h.staffRole ? h.staffRole(tg) : null;
    if (!role || !h.sendTo) { fail(req, "staff"); return res.status(403).json({ ok: false, error: "wrong" }); }
    const code = String(crypto.randomInt(0, 1e6)).padStart(6, "0"), pid = newId(12);
    PEND.set(pid, { h: sha("otp|" + code).toString("hex"), exp: Date.now() + 5 * 60e3, tries: 0, ip: ipKey(req), u: uaH(req), role, who: tg });
    const ok = await h.sendTo(tg, "🔐 <b>ASB Links staff login code</b>: <code>" + code + "</code>\n5 minute tak.");
    if (!ok) return res.status(500).json({ ok: false, error: "tg_fail" });
    res.json({ ok: true, otp: true, pid });
  });
  app.post("/api/admin/logout-all", (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    revokedBefore = Date.now(); res.json({ ok: true });
  });

  /* ---------- baaki saare /api/admin/* ke aage pehra ---------- */
  app.use("/api/admin", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (locked(req)) return res.status(429).json({ ok: false, error: "locked" });
    const r = roleOf(req);
    if (!r) { if (req.get("x-admin-session") || req.get("x-admin-key")) fail(req, "galat session"); return res.status(403).json({ ok: false }); }
    if (!allowed(r, req.path)) return res.status(403).json({ ok: false, error: "no_permission", role: r.role });
    req.admin = r;
    if (req.method !== "GET") res.on("finish", () => { if (res.statusCode < 400) audit(r, req.method, "/api/admin" + req.path, req.body); });
    next();
  });
  // v51: audit log — kaun, kab, kya (secret / password kabhi nahi)
  function audit(r, act, path, body) {
    if (!h.store) return;
    const safe = {}; for (const [k, v] of Object.entries(body || {})) { if (/key|pass|token|secret|code/i.test(k)) continue; safe[k] = typeof v === "string" ? v.slice(0, 80) : typeof v === "number" || typeof v === "boolean" ? v : "…"; }
    h.store.col("admin_logs").insert({ _id: newId(10), at: Date.now(), who: String(r.who), role: r.role, act, path, body: safe }).catch(() => {});
  }
  app.get("/api/admin/me", (req, res) => { const r = roleOf(req); res.json({ ok: !!r, role: r && r.role }); });
  if (PATH) console.log("[admin] panel: " + (cfg.PUBLIC_URL || "") + PATH + (OTP ? " (Telegram code ke saath)" : ""));
  return { isAdmin, roleOf, allowed, audit, adminUrl: () => (PATH ? (cfg.PUBLIC_URL || "") + PATH : ""), otp: OTP };
}
module.exports = { mount };
