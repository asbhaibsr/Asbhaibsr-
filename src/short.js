"use strict";
/* v50 · 🔗 ASB Links — link shortener (GPLinks / Shareus jaisa).
   - Koi bhi user (account se) link banata hai: website se ya API se (movies bot: /api?api=KEY&url=...)
   - Link kholne wala: page (ads + upload site ki cheezein) -> captcha code -> thoda intezaar -> asli link
   - Har asli visit par link banane wale ko kamai (SHORT_PER_1000_USD). Withdraw / ek-phone rule wahi purane.
   Tez rehne ke liye: page ek hi baar bana kar memory me (gzip), link memory cache me, ginti memory me jama ho kar
   har 10 sec ek saath MongoDB me (1000 log ek saath aayen to bhi DB par bojh nahi). */
const crypto = require("crypto");
const zlib = require("zlib");
const fs = require("fs");
const path = require("path");
const { newId, limiter } = require("./security");

const CODE_RE = /^[A-Za-z0-9_-]{6,32}$/;
const RESERVED = new Set(["api", "health", "img", "admin", "terms", "go", "app", "style", "favicon", "index", "login", "signup", "dash", "links", "create"]);
const CAP_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const DAY = 86400000;
const BOT_UA = /bot|crawl|spider|slurp|curl|wget|python|httpclient|okhttp|java\/|go-http|headless|phantom|puppeteer|playwright|selenium|preview|facebookexternalhit|whatsapp|telegram/i;
const REASONS = { piracy: "Copyright / piracy", adult: "18+ / adult", scam: "Scam / fraud", malware: "Virus / galat app", other: "Kuch aur" };

const esc = (v) => String(v || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);

/* captcha: 5 akshar ka chhota SVG (koi bahar ki service / library nahi — CPU par halka) */
function captchaSvg(ans) {
  const W = 190, H = 62, cols = ["#1d4ed8", "#b91c1c", "#047857", "#7c3aed", "#b45309", "#0f766e"];
  let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="captcha">` +
    `<rect width="100%" height="100%" rx="10" fill="#f4f6fb"/>`;
  for (let i = 0; i < 18; i++) o += `<circle cx="${rnd(0, W).toFixed(1)}" cy="${rnd(0, H).toFixed(1)}" r="${rnd(1, 3).toFixed(1)}" fill="${cols[i % 6]}" opacity=".35"/>`;
  for (let i = 0; i < 5; i++) o += `<path d="M${rnd(0, 30).toFixed(0)} ${rnd(5, H - 5).toFixed(0)} C ${rnd(40, 80).toFixed(0)} ${rnd(0, H).toFixed(0)}, ${rnd(100, 150).toFixed(0)} ${rnd(0, H).toFixed(0)}, ${rnd(160, W).toFixed(0)} ${rnd(5, H - 5).toFixed(0)}" stroke="${cols[(i + 2) % 6]}" stroke-width="${rnd(1, 2.2).toFixed(1)}" fill="none" opacity=".55"/>`;
  // asli akshar ulte-seedhe kram me + kuch nakli (lagbhag dikhte nahi) — seedha code padh kar bot na nikle
  const parts = [...ans].map((ch, i) => {
    const x = 18 + i * 33 + rnd(-4, 4), y = 42 + rnd(-6, 6), r = rnd(-28, 28);
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${r.toFixed(0)} ${x.toFixed(0)} ${(y - 10).toFixed(0)})" font-family="Verdana,Arial,sans-serif" font-size="${rnd(27, 33).toFixed(0)}" font-weight="700" fill="${cols[Math.floor(rnd(0, 6))]}">${ch}</text>`;
  });
  for (let i = 0; i < 4; i++) parts.push(`<text x="${rnd(10, 170).toFixed(1)}" y="${rnd(20, 55).toFixed(1)}" font-family="Verdana,Arial,sans-serif" font-size="${rnd(20, 30).toFixed(0)}" fill="#f4f6fb" fill-opacity="${rnd(0.02, 0.06).toFixed(2)}">${CAP_CHARS[Math.floor(rnd(0, CAP_CHARS.length))]}</text>`);
  for (let i = parts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [parts[i], parts[j]] = [parts[j], parts[i]]; }
  o += parts.join("");
  return o + `<path d="M5 ${rnd(20, 45).toFixed(0)} Q ${W / 2} ${rnd(0, H).toFixed(0)} ${W - 5} ${rnd(20, 45).toFixed(0)}" stroke="#334155" stroke-width="1.6" fill="none" opacity=".5"/></svg>`;
}
function newCaptcha() { let a = ""; const b = crypto.randomBytes(5); for (let i = 0; i < 5; i++) a += CAP_CHARS[b[i] % CAP_CHARS.length]; return a; }

function okUrl(u, selfHosts, blocked) {
  if (typeof u !== "string" || u.length < 8 || u.length > 2000) return "";
  let x; try { x = new URL(u.trim()); } catch (e) { return ""; }
  if (!(x.protocol === "https:" || x.protocol === "http:") || !x.hostname || x.username || x.password) return "";
  const host = x.hostname.toLowerCase().replace(/^www\./, "");
  if (selfHosts.has(host)) return "";                                     // apne hi short link ka short link nahi (chakkar)
  if (/^(localhost|127\.|10\.|192\.168\.|0\.)/.test(host)) return "";
  if (blocked.some((d) => host === d || host.endsWith("." + d))) return "";
  return x.toString();
}

function mount(app, store, cfg, h) {
  const { S, jsonBody, ipOf, need, isAdmin } = h;
  const touch = h.touch || (() => {});
  const ipHash = (req) => S.hash(ipOf(req));
  const dayKey = (ms) => new Date(ms + cfg.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
  const WAIT = cfg.SHORT_WAIT_SECONDS;
  const selfHosts = new Set();
  [cfg.PUBLIC_URL, cfg.MAIN_APP_URL].forEach((u) => { try { if (u) selfHosts.add(new URL(u).hostname.toLowerCase().replace(/^www\./, "")); } catch (e) {} });
  const baseOf = (req) => {
    if (cfg.PUBLIC_URL) return cfg.PUBLIC_URL;
    const host = String(req.get("x-forwarded-host") || req.get("host") || "").split(",")[0].trim().replace(/[^a-zA-Z0-9.:-]/g, "");
    if (host) selfHosts.add(host.split(":")[0].toLowerCase().replace(/^www\./, ""));
    return (/^(localhost|127\.)/.test(host) ? "http://" : "https://") + host;
  };

  /* ---------- link cache (60 sec) — page / start / get par DB baar baar nahi ---------- */
  const LC = new Map();
  async function getLink(code) {
    if (!CODE_RE.test(code)) return null;
    const c = LC.get(code), now = Date.now();
    if (c && now - c.at < (c.v ? 60e3 : 20e3)) return c.v;
    const p = await store.getPost(code);
    const v = p && p.kind === "short" ? { _id: p._id, acct: p.acct, link: p.link, title: p.title || "", hidden: !!p.hidden, creatorIpHash: p.creatorIpHash || "" } : null;
    if (LC.size > 20000) LC.clear();
    LC.set(code, { at: now, v }); return v;
  }
  const dropLink = (code) => LC.delete(code);

  /* ---------- ginti memory me, har 10 sec MongoDB me ek saath ---------- */
  let HITS = new Map(), DAILY = new Map();
  const hit = (code) => { let x = HITS.get(code); if (!x) { x = { clicks: 0, views: 0, last: 0 }; HITS.set(code, x); } return x; };
  async function flush() {
    if (!HITS.size && !DAILY.size) return;
    const hs = HITS, ds = DAILY; HITS = new Map(); DAILY = new Map();
    try { await store.flushShort(hs, ds); }
    catch (e) {                      // DB thodi der na mile to ginti kho na jaye — wapas jod do
      console.error("short flush", e && e.message);
      for (const [k, x] of hs) { const y = hit(k); y.clicks += x.clicks; y.views += x.views; y.last = Math.max(y.last, x.last); }
      for (const [k, n] of ds) DAILY.set(k, (DAILY.get(k) || 0) + n);
    }
  }
  const ft = setInterval(flush, 10e3); if (ft.unref) ft.unref();
  app.locals.shortFlush = flush;

  /* ---------- ek IP: ek link par 24h me 1 paid visit, saare links mila kar SHORT_IP_DAILY_CAP ---------- */
  const SEEN = new Map(), IPDAY = new Map(), USED = new Map(), HOPDAY = new Map();
  // asli connection wala address (proxy ne joda) — koi header badal kar IP na badal sake, uske liye alag (badi) limit
  const hopOf = (req) => { const a = String(req.get("x-forwarded-for") || "").split(",").map((x) => x.trim()).filter(Boolean); return S.hash("hop|" + (a.length ? a[a.length - 1] : String(req.socket.remoteAddress || ""))); };
  const gc = setInterval(() => { const now = Date.now();
    for (const [k, t] of SEEN) if (now - t > DAY) SEEN.delete(k);
    for (const [k, v] of IPDAY) if (v.reset <= now) IPDAY.delete(k);
    for (const [k, v] of HOPDAY) if (v.reset <= now) HOPDAY.delete(k);
    for (const [k, t] of USED) if (t <= now) USED.delete(k); }, 10 * 60e3); if (gc.unref) gc.unref();
  function canCount(link, ip, req, tk) {
    const now = Date.now();
    if (link.hidden || !link.acct) return false;
    if (BOT_UA.test(String(req.get("user-agent") || "")) || !req.get("user-agent")) return false;
    if (tk.i !== ip) return false;                                   // captcha ek network se, link doosre se = nahi ginta
    if (link.creatorIpHash && link.creatorIpHash === ip) return false; // link banane wale ka apna network
    const sk = ip + "|" + link._id; const t = SEEN.get(sk); if (t && now - t < DAY) return false;
    let d = IPDAY.get(ip); if (!d || d.reset <= now) { d = { n: 0, reset: now + DAY }; IPDAY.set(ip, d); }
    if (d.n >= cfg.SHORT_IP_DAILY_CAP) return false;
    const hk = hopOf(req); let hd = HOPDAY.get(hk); if (!hd || hd.reset <= now) { hd = { n: 0, reset: now + DAY }; HOPDAY.set(hk, hd); }
    if (hd.n >= cfg.SHORT_HOP_DAILY_CAP) return false;
    if (SEEN.size > 400000) SEEN.clear(); if (IPDAY.size > 200000) IPDAY.clear(); if (HOPDAY.size > 200000) HOPDAY.clear();
    SEEN.set(sk, now); d.n++; hd.n++; return true;
  }

  /* ---------- ads: Main App (/ads) ki website zone — har 5 min naya ---------- */
  let ADS = { tags: [], link: "" }, adsAt = 0, adsBusy = null;
  const okSrc = (s) => /^https:\/\/[A-Za-z0-9.-]+\/[\w./-]*$/.test(String(s || ""));
  function loadAds() {
    if (!cfg.SHORT_ADS || !cfg.AD_CFG_URL) return Promise.resolve(ADS);
    if (adsBusy) return adsBusy;
    if (Date.now() - adsAt < 5 * 60e3) return Promise.resolve(ADS);
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 5000);
    adsBusy = fetch(cfg.AD_CFG_URL, { signal: ctrl.signal }).then((r) => r.json()).then((j) => {
      const tags = [];
      if (j && j.on !== false) (j.tags || []).forEach((t) => { if (t && okSrc(t.src) && /^\d{4,12}$/.test(String(t.zone))) tags.push({ src: t.src, zone: String(t.zone) }); });
      (j && j.games || []).forEach((t) => { if (t && okSrc(t.src) && /^\d{4,12}$/.test(String(t.zone)) && !tags.some((x) => x.zone === String(t.zone))) tags.push({ src: t.src, zone: String(t.zone) }); });
      const link = j && typeof j.link === "string" && /^https:\/\/[A-Za-z0-9.-]+\/\S*$/.test(j.link) ? j.link : "";
      ADS = { tags: tags.slice(0, 4), link }; adsAt = Date.now(); rebuild(); return ADS;
    }).catch(() => { adsAt = Date.now() - 4 * 60e3; return ADS; }).finally(() => { clearTimeout(tm); adsBusy = null; });
    return adsBusy;
  }
  setTimeout(loadAds, 1500).unref();

  /* ---------- visitor page: ek hi HTML (saare links ke liye), memory me gzip ---------- */
  const TPL = fs.readFileSync(path.join(__dirname, "..", "public", "go.html"), "utf8");
  let PAGE = { html: "", gz: null, etag: "" };
  function rebuild() {
    const c = JSON.stringify({ wait: WAIT, ads: cfg.SHORT_ADS ? ADS : { tags: [], link: "" }, reasons: REASONS }).replace(/</g, "\\u003c");
    const html = TPL.replace("__CFG__", c);
    if (html === PAGE.html) return;
    PAGE = { html, gz: zlib.gzipSync(html, { level: 9 }), etag: '"' + crypto.createHash("sha1").update(html).digest("hex").slice(0, 16) + '"' };
  }
  rebuild();
  const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; " +
    "connect-src 'self' https:; frame-src https:; child-src https:; object-src 'none'; base-uri 'self'; form-action 'self' https://www.google.com";
  function sendPage(req, res) {
    loadAds();
    res.set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=120", "Content-Security-Policy": CSP, "ETag": PAGE.etag,
      "Referrer-Policy": "strict-origin-when-cross-origin", "Cross-Origin-Opener-Policy": "unsafe-none", "X-Robots-Tag": "noindex", "Vary": "Accept-Encoding" });
    if (req.get("if-none-match") === PAGE.etag) return res.status(304).end();
    if (/\bgzip\b/.test(String(req.get("accept-encoding") || ""))) { res.set("Content-Encoding", "gzip"); return res.send(PAGE.gz); }
    res.send(PAGE.html);
  }

  /* ---------- link banana (website + API dono) ---------- */
  async function createLink(acct, b, req) {
    const url = okUrl(String(b.url || ""), selfHosts, cfg.SHORT_BLOCK_DOMAINS);
    if (!url) return { error: "bad_url" };
    const alias = String(b.alias || "").trim();
    if (alias && (!CODE_RE.test(alias) || RESERVED.has(alias.toLowerCase()))) return { error: "bad_alias" };
    const now = Date.now();
    if (!alias) { const old = await store.findShortByUrl(acct, url); if (old && !old.hidden) return { code: old._id, old: true }; }
    if (await store.countShortSince(acct, now - DAY) >= cfg.SHORT_API_DAILY) return { error: "daily_limit" };
    if (alias && await store.getPost(alias)) return { error: "alias_taken" };
    const title = String(b.title || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, cfg.MAX_TITLE);
    for (let i = 0; i < 4; i++) {
      const code = alias || newId(6);
      if (!alias && await store.getPost(code)) continue;
      try {
        await store.createPost({ _id: code, kind: "short", acct, ownerHash: null, title, text: "", link: url, photo: null, image: null, hasImage: false, hasText: false,
          createdAt: now, ownerSeen: now, views: 0, clicks: 0, hidden: false, creatorIpHash: b.api ? "" : ipHash(req), reports: 0, list: !!(b.list && title), via: b.api ? "api" : "web" });
        dropLink(code); return { code };
      } catch (e) { if (e && e.code === 11000) { if (alias) return { error: "alias_taken" }; continue; } throw e; }
    }
    return { error: "server" };
  }

  // website dashboard se
  const rlMk = limiter({ windowMs: 60e3, max: 30, key: (r) => "mk|" + ipOf(r) });
  app.post("/api/me/links", rlMk, jsonBody, async (req, res) => {
    try {
      const a = await need(req, res); if (!a) return;
      const b = req.body || {}; if (b.agree !== true) return res.status(400).json({ ok: false, error: "agree_required" });
      const r = await createLink(a._id, { url: b.url, alias: b.alias, title: b.title, list: b.list !== false }, req);
      if (r.error) return res.status(400).json({ ok: false, error: r.error });
      res.json({ ok: true, code: r.code, old: !!r.old, short: baseOf(req) + "/" + r.code });
    } catch (e) { console.error("mklink", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  // 🔑 API key (movies bot / doosre bot ke liye)
  const newKey = () => crypto.randomBytes(20).toString("hex");
  const KC = new Map();
  app.get("/api/me/apikey", async (req, res) => {
    const a = await need(req, res); if (!a) return;
    let k = a.apiKey; if (!k) { k = newKey(); await store.updateAccount(a._id, { apiKey: k }); }
    res.json({ ok: true, key: k, base: baseOf(req), wait: WAIT, short1000Usd: cfg.SHORT_PER_1000_USD, daily: cfg.SHORT_API_DAILY });
  });
  app.post("/api/me/apikey/new", rlMk, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const k = newKey(); if (a.apiKey) KC.delete(a.apiKey); await store.updateAccount(a._id, { apiKey: k });
    res.json({ ok: true, key: k });
  });

  // 🤖 public API — GPLinks / Shareus jaisa format (movies bot me SHORTLINK_URL + SHORTLINK_API daalte hi chal jata hai)
  //   GET /api?api=KEY&url=https://...&alias=naam(optional)&format=text(optional)
  const rlApi = limiter({ windowMs: 60e3, max: 120, key: (r) => "api|" + String(r.query.api || "").slice(0, 60) + "|" + ipOf(r) });
  async function apiAcct(key) {
    if (!/^[a-f0-9]{40}$/.test(key)) return null;
    const c = KC.get(key), now = Date.now(); if (c && now - c.at < 120e3) return c.a;
    const a = await store.getAccountByApiKey(key); if (KC.size > 5000) KC.clear(); KC.set(key, { at: now, a: a || null }); return a || null;
  }
  app.get("/api", rlApi, async (req, res) => {
    const text = String(req.query.format || "").toLowerCase() === "text";
    const fail = (st, m) => (text ? res.status(st).type("text/plain").send("") : res.status(st).json({ status: "error", message: m }));
    res.set("Access-Control-Allow-Origin", "*");
    try {
      const a = await apiAcct(String(req.query.api || ""));
      if (!a) return fail(401, "Invalid API key");
      if (a.banned) return fail(403, "Account banned");
      touch(a._id, "");
      const r = await createLink(a._id, { url: req.query.url, alias: req.query.alias, title: req.query.title, list: String(req.query.list || "") === "1", api: true }, req);
      if (r.error) return fail(400, { bad_url: "Invalid URL", bad_alias: "Invalid alias", alias_taken: "Alias already taken", daily_limit: "Daily limit reached" }[r.error] || "Error");
      const short = baseOf(req) + "/" + r.code;
      if (text) return res.type("text/plain").send(short);
      res.json({ status: "success", shortenedUrl: short });
    } catch (e) { console.error("api", e); fail(500, "Server error"); }
  });

  /* ---------- visitor flow ---------- */
  const rlGo = limiter({ windowMs: 60e3, max: 60, key: (r) => "go|" + ipOf(r) });
  const rlSolve = limiter({ windowMs: 60e3, max: 20, key: (r) => "sv|" + ipOf(r) });
  function capPack(code, ip) {
    const ans = newCaptcha(), n = newId(6), now = Date.now();
    return { captcha: captchaSvg(ans), token: S.sign({ t: "c", k: code, n, a: S.hash("cap|" + ans + "|" + n), i: ip, exp: now + 10 * 60e3 }) };
  }
  app.get("/api/go/:code/start", rlGo, async (req, res) => {
    try {
      const code = String(req.params.code), L = await getLink(code);
      if (!L) return res.status(404).json({ ok: false, error: "not_found" });
      if (L.hidden) return res.status(410).json({ ok: false, error: "blocked" });
      if (!req.query.again) hit(code).clicks++;
      res.json({ ok: true, title: L.title, wait: WAIT, ...capPack(code, ipHash(req)) });
    } catch (e) { console.error("go start", e); res.status(500).json({ ok: false, error: "server" }); }
  });
  app.post("/api/go/:code/solve", rlSolve, jsonBody, async (req, res) => {
    const code = String(req.params.code), b = req.body || {}, tk = S.verify(String(b.token || ""));
    if (!tk || tk.t !== "c" || tk.k !== code) return res.status(401).json({ ok: false, error: "expired", ...capPack(code, ipHash(req)) });
    const ans = String(b.answer || "").toUpperCase().replace(/\s+/g, "").slice(0, 10);
    const a1 = Buffer.from(S.hash("cap|" + ans + "|" + tk.n)), a2 = Buffer.from(String(tk.a));
    if (a1.length !== a2.length || !crypto.timingSafeEqual(a1, a2)) return res.json({ ok: false, error: "wrong_code", ...capPack(code, ipHash(req)) });
    const now = Date.now();
    res.json({ ok: true, wait: WAIT, token: S.sign({ t: "w", k: code, i: tk.i, n: newId(6), s: now, exp: now + 30 * 60e3 }) });
  });
  app.post("/api/go/:code/get", rlSolve, jsonBody, async (req, res) => {
    try {
      const code = String(req.params.code), tk = S.verify(String((req.body || {}).token || ""));
      if (!tk || tk.t !== "w" || tk.k !== code) return res.status(401).json({ ok: false, error: "expired" });
      const now = Date.now(), left = tk.s + WAIT * 1000 - 400 - now;
      if (left > 0) return res.json({ ok: false, error: "too_early", wait: Math.ceil(left / 1000) });
      const L = await getLink(code);
      if (!L) return res.status(404).json({ ok: false, error: "not_found" });
      if (L.hidden) return res.status(410).json({ ok: false, error: "blocked" });
      let counted = false;
      if (!USED.has(tk.n)) {
        if (USED.size > 300000) USED.clear(); USED.set(tk.n, tk.exp);
        if (canCount(L, ipHash(req), req, tk)) {
          const x = hit(code); x.views++; x.last = now; counted = true;
          const dk = L.acct + ":" + dayKey(now); DAILY.set(dk, (DAILY.get(dk) || 0) + 1);
        }
      }
      res.json({ ok: true, url: L.link, counted });
    } catch (e) { console.error("go get", e); res.status(500).json({ ok: false, error: "server" }); }
  });
  app.post("/api/go/:code/report", rlSolve, jsonBody, async (req, res) => {
    try {
      const code = String(req.params.code), b = req.body || {}, tk = S.verify(String(b.token || ""));
      if (!tk || (tk.t !== "c" && tk.t !== "w") || tk.k !== code) return res.status(401).json({ ok: false, error: "expired" });
      const reason = REASONS[b.reason] ? b.reason : "other";
      const n = await store.addReport(code, ipHash(req), reason + (b.note ? ": " + String(b.note).replace(/[\u0000-\u001f<>]/g, " ").slice(0, 150) : ""));
      await store.setReports(code, n);
      if (n >= cfg.SHORT_REPORT_HIDE_AT) { await store.setHidden(code, true); dropLink(code); }
      res.json({ ok: true });
    } catch (e) { console.error("report", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  /* ---------- Mini App: sabke links ki list (sirf title wale + "list me dikhao") ---------- */
  let FEED = { at: 0, v: null };
  const rlFeed = limiter({ windowMs: 60e3, max: 60, key: (r) => "lf|" + ipOf(r) });
  app.get("/api/public/links", rlFeed, async (req, res) => {
    try {
      const bq = Number(req.query.before), first = !(Number.isFinite(bq) && bq > 0);
      if (first && FEED.v && Date.now() - FEED.at < 30e3) { res.set("Cache-Control", "public, max-age=30"); return res.json(FEED.v); }
      const rows = await store.feedLinks(first ? Date.now() + 1000 : Math.min(bq, Date.now() + 1000), 20);
      const names = await store.accountNames([...new Set(rows.map((p) => p.acct).filter(Boolean))]);
      const base = baseOf(req);
      const v = { ok: true, next: rows.length === 20 ? rows[rows.length - 1].createdAt : null, note: "Ye links doosre users ke banaye hue hain", short1000Usd: cfg.SHORT_PER_1000_USD, wait: WAIT,
        links: rows.map((p) => ({ code: p._id, title: String(p.title || "").slice(0, 80), name: String((p.acct && names[p.acct]) || "User").slice(0, 30),
          clicks: p.clicks || 0, at: p.createdAt, url: base + "/" + p._id })) };
      if (first) FEED = { at: Date.now(), v };
      res.set("Cache-Control", "public, max-age=30"); res.json(v);
    } catch (e) { console.error("links feed", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  /* ---------- admin: report hue links ---------- */
  app.get("/api/admin/reported", async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const rows = await store.adminReported();
    res.json({ ok: true, rows: rows.map((p) => ({ id: p._id, kind: p.kind || "post", title: p.title || "", link: p.link || "", reports: p.reports || 0, hidden: !!p.hidden, acct: p.acct || "", at: p.createdAt })) });
  });
  app.post("/api/admin/links/:id/hide", jsonBody, async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const ok = await store.setHidden(String(req.params.id), (req.body || {}).hidden !== false); dropLink(String(req.params.id));
    res.json({ ok });
  });

  // purane (bina visit ke) links saaf — DB chhota rahe
  if (!cfg.NO_PURGE && typeof store.purgeIdleShort === "function") {
    const run = () => store.purgeIdleShort(Date.now() - cfg.SHORT_IDLE_DAYS * DAY).then((n) => { if (n) console.log("purge: " + n + " bina visit ke short links hataye"); }).catch((e) => console.error("purge short", e));
    const t1 = setTimeout(run, 120e3), t2 = setInterval(run, 6 * 3600e3); if (t1.unref) t1.unref(); if (t2.unref) t2.unref();
  }

  /* page route — static files ke baad lagta hai (app.js / style.css jaisi files pehle milti hain) */
  function pageRoute(req, res, next) {
    const code = String(req.params.code || "");
    if (!CODE_RE.test(code) || RESERVED.has(code.toLowerCase())) return next();
    sendPage(req, res);
  }
  return { pageRoute, baseOf, flush, CODE_RE };
}

module.exports = { mount, captchaSvg, okUrl, CODE_RE };
