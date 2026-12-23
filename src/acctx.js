"use strict";
/* Copyright by - @asbhaibsr
   v51 · Account security
   - Password: Argon2id (hash-wasm, bina native build). Purane scrypt password login par apne aap Argon2id ban jaate hain.
   - Sessions: token me version (tv). "Sab device se logout" = tv+1, purane saare token band.
   - Login: account par 8 galat = 15 min band + Telegram alert. Naye browser se login = Telegram alert. Pichhle 10 login ki list.
   - 2FA: authenticator app (TOTP, 6 ank) — optional.
   - Email verify + password reset: mail key ho to email se; Telegram juda ho to bot se reset link bhi.
   - Telegram jodna: website par 8 akshar ka ek-baar code → bot me /link CODE. Ek account = ek Telegram. Hatana bhi.
   - Referral galat-istemal: referrer ka hi IP / phone = refer nahi ginta + admin ko khabar. */
const crypto = require("crypto");
const { argon2id, argon2Verify } = require("hash-wasm");
const { newId, limiter } = require("./security");

const ARGON = { parallelism: 1, iterations: 2, memorySize: 19456, hashLength: 32, outputType: "encoded" };
async function hashPw(pw) { return { a: await argon2id({ password: String(pw), salt: crypto.randomBytes(16), ...ARGON }) }; }
async function checkPw(pw, rec) {
  if (!rec) return false;
  if (rec.a) { try { return await argon2Verify({ password: String(pw || ""), hash: rec.a }); } catch (e) { return false; } }
  if (!rec.s || !rec.h) return false;
  const a = Buffer.from(crypto.scryptSync(String(pw || ""), rec.s, 32).toString("hex"), "hex"), b = Buffer.from(rec.h, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ---------- TOTP (RFC 6238) ---------- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function b32enc(buf) { let bits = 0, v = 0, out = ""; for (const x of buf) { v = (v << 8) | x; bits += 8; while (bits >= 5) { out += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits > 0) out += B32[(v << (5 - bits)) & 31]; return out; }
function b32dec(s) { let bits = 0, v = 0; const out = []; for (const c of String(s).replace(/=+$/, "").toUpperCase()) { const i = B32.indexOf(c); if (i < 0) continue; v = (v << 5) | i; bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } } return Buffer.from(out); }
function totp(secret, t = Date.now()) {
  const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(Math.floor(t / 30000)));
  const hm = crypto.createHmac("sha1", b32dec(secret)).update(c).digest(), o = hm[hm.length - 1] & 15;
  return String(((hm.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, "0");
}
function totpOk(secret, code, now = Date.now()) {
  code = String(code || "").replace(/\s/g, ""); if (!/^\d{6}$/.test(code)) return false;
  for (const d of [-30000, 0, 30000]) { const x = totp(secret, now + d); if (crypto.timingSafeEqual(Buffer.from(x), Buffer.from(code))) return true; }
  return false;
}

function mount(app, store, cfg, h) {
  const { S, jsonBody, ipOf, need, notify, mail, hub, pub, tokenFor } = h;
  const rlAuth = limiter({ windowMs: 10 * 60e3, max: 15, key: (r) => "ax|" + ipOf(r) });
  const rlMe = limiter({ windowMs: 60e3, max: 30, key: (r) => "mx|" + ipOf(r) });
  const site = () => cfg.PUBLIC_URL || "";
  const uaShort = (req) => { const u = String(req.get("user-agent") || ""); const os = /Android/i.test(u) ? "Android" : /iPhone|iPad/i.test(u) ? "iPhone" : /Windows/i.test(u) ? "Windows" : /Mac OS/i.test(u) ? "Mac" : /Linux/i.test(u) ? "Linux" : "Other"; const br = /Edg\//.test(u) ? "Edge" : /Chrome\//.test(u) ? "Chrome" : /Firefox\//.test(u) ? "Firefox" : /Safari\//.test(u) ? "Safari" : "Browser"; return br + " · " + os; };
  const uaH = (req) => S.hash("ua|" + String(req.get("user-agent") || "")).slice(0, 12);
  const tellUser = (a, html) => { if (a && a.tg && hub.userMsg) hub.userMsg(a.tg, html).catch(() => {}); };
  const encS = (x) => { const iv = crypto.randomBytes(12), k = crypto.createHash("sha256").update("totp|" + cfg.SECRET).digest(), c = crypto.createCipheriv("aes-256-gcm", k, iv); const e = Buffer.concat([c.update(x, "utf8"), c.final()]); return [iv, c.getAuthTag(), e].map((b) => b.toString("base64url")).join("."); };
  const decS = (x) => { try { const [iv, tg, e] = String(x).split(".").map((b) => Buffer.from(b, "base64url")); const k = crypto.createHash("sha256").update("totp|" + cfg.SECRET).digest(), d = crypto.createDecipheriv("aes-256-gcm", k, iv); d.setAuthTag(tg); return Buffer.concat([d.update(e), d.final()]).toString("utf8"); } catch (e) { return ""; } };

  /* ---------- login ke baad: history, naya browser alert ---------- */
  async function afterLogin(req, a) {
    const ent = { at: Date.now(), ua: uaShort(req), u: uaH(req), c: String(req.get("cf-ipcountry") || "").slice(0, 2) };
    const known = (a.logins || []).some((x) => x.u === ent.u);
    await store.updateAccount(a._id, { logins: [...(a.logins || []), ent].slice(-10), lf: null });
    if ((a.logins || []).length && !known) tellUser(a, "🔐 <b>Naye browser se login</b>: " + ent.ua + "\nAap nahi the to website → Profile → \"Sab device se logout\" dabao aur password badlo.");
  }
  // login fail ginti (account par)
  async function loginFail(a) {
    const now = Date.now(); let lf = a.lf && a.lf.reset > now ? a.lf : { n: 0, reset: now + 15 * 60e3, until: 0 };
    lf.n++; if (lf.n >= 8 && !(lf.until > now)) { lf.until = now + 15 * 60e3; tellUser(a, "⚠️ <b>Security alert</b>: aapke account par 8 galat password. Login 15 minute ke liye band kiya."); if (notify) notify.send("⚠️ Ek account par 8 galat login — 15 min band."); }
    await store.updateAccount(a._id, { lf });
  }
  const lockedAcct = (a) => !!(a.lf && a.lf.until > Date.now());

  /* ---------- sessions ---------- */
  app.get("/api/me/security", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    res.json({ ok: true, logins: (a.logins || []).slice().reverse().map((x) => ({ at: x.at, ua: x.ua, c: x.c, me: x.u === uaH(req) })), twofa: !!(a.totp && a.totp.on),
      email: a.email, emailVerified: !!a.ev, mailOn: mail.on, tg: !!a.tg, tgUser: a.tgUser || "", lang: a.lang || "hi", np: { daily: true, weekly: true, milestone: true, ...(a.np || {}) }, botUser: hub.botUser ? hub.botUser() : "", domains: cfg.SHORT_DOMAINS || [], dom: a.dom || "" });
  });
  app.post("/api/me/logout-all", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const tv = (a.tv || 0) + 1; await store.updateAccount(a._id, { tv }); a.tv = tv;
    tellUser(a, "🔐 Aapke account se saare device logout kar diye gaye.");
    res.json({ ok: true, token: tokenFor({ ...a, tv }) });
  });
  app.post("/api/me/prefs", rlMe, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const b = req.body || {}, set = {};
    if (b.lang === "hi" || b.lang === "en") set.lang = b.lang;
    if (b.np && typeof b.np === "object") set.np = { daily: b.np.daily !== false, weekly: b.np.weekly !== false, milestone: b.np.milestone !== false };
    if (typeof b.domain === "string" && (cfg.SHORT_DOMAINS || []).includes(b.domain)) set.dom = b.domain;
    await store.updateAccount(a._id, set); res.json({ ok: true });
  });

  /* ---------- 2FA (authenticator app) ---------- */
  app.post("/api/me/2fa/setup", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    if (a.totp && a.totp.on) return res.status(400).json({ ok: false, error: "twofa_on" });
    const sec = b32enc(crypto.randomBytes(20));
    await store.updateAccount(a._id, { totp: { on: false, s: encS(sec) } });
    const uri = "otpauth://totp/ASB%20Links:" + encodeURIComponent(a.email) + "?secret=" + sec + "&issuer=ASB%20Links";
    let svg = ""; try { svg = await require("qrcode").toString(uri, { type: "svg", margin: 1 }); } catch (e) {}
    res.json({ ok: true, secret: sec, uri, svg });
  });
  app.post("/api/me/2fa/enable", rlMe, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const s = a.totp && decS(a.totp.s); if (!s) return res.status(400).json({ ok: false, error: "twofa_setup" });
    if (!totpOk(s, (req.body || {}).code)) return res.status(400).json({ ok: false, error: "bad_code" });
    await store.updateAccount(a._id, { totp: { ...a.totp, on: true } }); tellUser(a, "🔐 2-step login (authenticator) chalu ho gaya.");
    res.json({ ok: true });
  });
  app.post("/api/me/2fa/disable", rlMe, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const s = a.totp && decS(a.totp.s), b = req.body || {};
    if (!(s && totpOk(s, b.code)) && !(await checkPw(b.password, a.pw))) return res.status(400).json({ ok: false, error: "bad_code" });
    await store.updateAccount(a._id, { totp: null }); tellUser(a, "⚠️ 2-step login band kiya gaya. Aap nahi the to turant password badlo.");
    res.json({ ok: true });
  });

  /* ---------- email verify ---------- */
  app.post("/api/me/email/verify", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    if (!mail.on) return res.status(400).json({ ok: false, error: "mail_off" });
    if (a.ev) return res.json({ ok: true, already: true });
    const t = S.sign({ t: "ev", a: a._id, e: a.email, exp: Date.now() + 24 * 3600e3 });
    await mail.send(a.email, "ASB Links: email verify karo", mail.wrap("Email verify karo", "Neeche button dabao — aapka email verify ho jayega (24 ghante tak).", ["Email verify karo", site() + "/#/verify/" + t]));
    res.json({ ok: true });
  });
  app.post("/api/auth/verify", rlAuth, jsonBody, async (req, res) => {
    const t = S.verify(String((req.body || {}).t || ""));
    if (!t || t.t !== "ev") return res.status(400).json({ ok: false, error: "expired" });
    const a = await store.getAccount(t.a); if (!a || a.email !== t.e) return res.status(400).json({ ok: false, error: "expired" });
    await store.updateAccount(a._id, { ev: Date.now() }); res.json({ ok: true });
  });

  /* ---------- password bhool gaye ---------- */
  const fp = (a) => S.hash("pwfp|" + JSON.stringify(a.pw || {})).slice(0, 12);
  app.post("/api/auth/forgot", rlAuth, jsonBody, async (req, res) => {
    const email = String((req.body || {}).email || "").trim().toLowerCase();
    const a = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? await store.getAccountByEmail(email) : null;
    let via = [];
    if (a && !a.banned) {
      const t = S.sign({ t: "pr", a: a._id, f: fp(a), exp: Date.now() + 30 * 60e3 }), link = site() + "/#/reset/" + t;
      if (mail.on && !/@t\.links$/.test(a.email)) { await mail.send(a.email, "ASB Links: naya password", mail.wrap("Naya password banao", "Kisi ne (shayad aapne) password reset maanga. 30 minute tak chalega.", ["Naya password banao", link])); via.push("email"); }
      if (a.tg && hub.userMsg) { await hub.userMsg(a.tg, "🔑 <b>Password reset</b>\nNaya password banane ke liye ye link kholo (30 min, kisi ko mat bhejo):\n" + link).catch(() => {}); via.push("telegram"); }
    }
    res.json({ ok: true, mailOn: mail.on });       // account hai ya nahi — kabhi nahi batate
  });
  app.post("/api/auth/reset", rlAuth, jsonBody, async (req, res) => {
    const b = req.body || {}, t = S.verify(String(b.t || ""));
    if (!t || t.t !== "pr") return res.status(400).json({ ok: false, error: "expired" });
    const a = await store.getAccount(t.a); if (!a || fp(a) !== t.f) return res.status(400).json({ ok: false, error: "expired" });
    const pw = String(b.password || ""); if (pw.length < 6 || pw.length > 100) return res.status(400).json({ ok: false, error: "weak_password" });
    const tv = (a.tv || 0) + 1;
    await store.updateAccount(a._id, { pw: await hashPw(pw), tv, lf: null });
    tellUser(a, "🔑 Aapka password badal diya gaya aur saare device logout ho gaye.");
    res.json({ ok: true, token: tokenFor({ ...a, tv }), me: pub(a) });
  });

  /* ---------- Telegram jodna / hatana ---------- */
  app.post("/api/me/tg/code", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    if (a.tg) return res.status(400).json({ ok: false, error: "tg_linked" });
    const code = crypto.randomBytes(5).toString("hex").slice(0, 8).toUpperCase();
    await store.col("tglink").delWhere({ a: a._id });
    await store.col("tglink").insert({ _id: code, a: a._id, exp: Date.now() + 10 * 60e3 });
    res.json({ ok: true, code, bot: hub.botUser ? hub.botUser() : "" });
  });
  app.post("/api/me/tg/disconnect", rlMe, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    if (!a.tg) return res.json({ ok: true });
    tellUser(a, "🔌 Aapka Telegram website account se hata diya gaya.");
    await store.updateAccount(a._id, { tg: null, tgOld: a.tg }); res.json({ ok: true });
  });
  // bot se: /link CODE
  async function linkByCode(code, tgId, tgUser) {
    code = String(code || "").trim().toUpperCase(); if (!/^[A-F0-9]{8}$/.test(code)) return { error: "bad_code" };
    const L = await store.col("tglink").get(code); if (!L || L.exp < Date.now()) return { error: "bad_code" };
    await store.col("tglink").del(code);
    const a = await store.getAccount(L.a); if (!a || a.banned) return { error: "bad_code" };
    if (a.tg && a.tg !== tgId) return { error: "tg_linked" };
    const cur = await store.getAccountByTg(tgId);
    if (cur && cur._id !== a._id) {
      const links = (await store.listByAcct(cur._id)).length, m = h.money ? await h.money(cur) : { earned: 0 };
      if (links > 0 || m.earned > 0) return { error: "bot_has_data" };
      await store.updateAccount(cur._id, { tg: null, tgOld: tgId });
    }
    await store.updateAccount(a._id, { tg: tgId, tgUser: tgUser || "" });
    return { ok: true, a };
  }

  /* ---------- referral galat-istemal ---------- */
  async function refCheck(a, req, dev) {
    if (!a.refBy) return;
    const r = await store.getAccount(a.refBy); if (!r) return;
    const same = (r.ipHash && r.ipHash === a.ipHash) || (dev && (r.devs || []).includes(dev));
    if (same) {
      await store.updateAccount(a._id, { refBy: null, refFlag: { by: r._id, at: Date.now(), why: r.ipHash === a.ipHash ? "same_ip" : "same_device" } });
      if (notify) notify.send("🚩 <b>Referral abuse?</b> Naya account referrer ke hi " + (r.ipHash === a.ipHash ? "IP" : "phone") + " se bana — refer nahi gina.");
    } else tellUser(r, "👥 <b>Naya referral juda!</b> " + String(a.name || "Dost").replace(/[<>&]/g, "") + " ne aapke link se account banaya. Unki kamai ka hissa aapko milega.");
  }

  return { hashPw, checkPw, afterLogin, loginFail, lockedAcct, totpCheck: (a, code) => { const s = a.totp && a.totp.on && decS(a.totp.s); return s ? totpOk(s, code) : true; }, twofaOn: (a) => !!(a.totp && a.totp.on), linkByCode, refCheck, uaShort };
}
module.exports = { mount, hashPw, checkPw, totp, totpOk, b32enc };
