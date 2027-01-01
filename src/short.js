"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
/* v50 · 🔗 ASB Links — link shortener.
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
const archive = require("./archive");

const CODE_RE = /^[A-Za-z0-9_-]{6,32}$/;
const RESERVED = new Set(["api", "health", "img", "admin", "terms", "go", "app", "style", "favicon", "index", "login", "signup", "dash", "links", "create", "privacy", "disclaimer", "help", "contact", "report", "about", "blog", "pages", "status", "support", "register", "dashboard"]);
const DAY = 86400000;
const BOT_UA = /bot|crawl|spider|slurp|curl|wget|python|httpclient|okhttp|java\/|go-http|headless|phantom|puppeteer|playwright|selenium|preview|facebookexternalhit|whatsapp|telegram/i;
const REASONS = { piracy: "Copyright / piracy", adult: "18+ / adult", scam: "Scam / fraud", malware: "Virus / galat app", other: "Kuch aur" };

const esc = (v) => String(v || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);

/* v75 (Asad): captcha = chhota sawaal (a + b ya a − b) — "4D" sone ke ank.
   Ank <text> nahi, SVG path se bante hain (har baar thoda tedha / hila hua) taaki seedha padh kar bot na nikle.
   3D: har ank ke peeche 5 parat (gehra → halka) + upar sone ki chamak. CPU par halka, koi library / bahar ki service nahi. */
const GL = {
  "0": "M5 1C9 1 9.5 4 9.5 8C9.5 12 9 15 5 15C1 15 .5 12 .5 8C.5 4 1 1 5 1Z",
  "1": "M2.5 4L6 1L6 15M2.5 15L9 15",
  "2": "M1 4.5C1.5 1.5 4 1 5.5 1C8 1 9.5 2.8 9.5 4.8C9.5 7.5 6 9.5 1 15L9.5 15",
  "3": "M1.5 2.5C3 1 8.5 .5 8.8 4.2C9 6.8 6.5 7.8 4.5 8C7 8.1 9.5 9.2 9.5 11.6C9.5 15.5 3 15.8 1 13.4",
  "4": "M7.5 15L7.5 1L.8 11L9.7 11",
  "5": "M9 1L2 1L1.5 7.3C3.2 6.2 9.5 5.6 9.5 10.6C9.5 15.6 3 15.8 1 13.3",
  "6": "M8.5 2C7 1 5.5 .8 4.5 1.2C1.5 2.3 .8 6 .8 9.5C.8 13 2.5 15 5 15C8 15 9.5 13 9.5 10.5C9.5 8 7.8 6.5 5.2 6.5C3 6.5 1.4 7.8 .9 9.3",
  "7": "M.8 1L9.5 1L4 15",
  "8": "M5 8C2 8 1 6 1 4.5C1 2.2 2.8 1 5 1C7.2 1 9 2.2 9 4.5C9 6 8 8 5 8C1.8 8 .6 10 .6 11.8C.6 14 2.6 15 5 15C7.4 15 9.4 14 9.4 11.8C9.4 10 8.2 8 5 8Z",
  "9": "M9.1 6.7C8.6 8.2 7 9.5 4.8 9.5C2.2 9.5 .5 8 .5 5.5C.5 3 2 1 5 1C7.5 1 9.2 3 9.2 6.5C9.2 10 8.5 13.7 5.5 14.8C4.5 15.2 3 15 1.5 14",
  "+": "M5 4L5 12M1 8L9 8", "-": "M1 8L9 8", "=": "M1 6L9 6M1 10.5L9 10.5",
  "?": "M1.5 4.2C1.8 1.8 3.5 1 5 1C7.3 1 9 2.4 9 4.5C9 7 5.2 7.6 5.2 10.5M5.2 14.6L5.25 14.7",
};
/* path ke har ank ko thoda hilao (har sawaal me alag) — aankh ko same, mashine ko har baar naya */
const jit = (d, a) => d.replace(/-?\d*\.?\d+/g, (n) => (Number(n) + rnd(-a, a)).toFixed(2));
function captchaSvg(q) {
  const W = 236, H = 74, id = "g" + crypto.randomBytes(3).toString("hex");
  const glyphs = String(q).split("");
  let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="captcha">` +
    `<defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b1277"/><stop offset="1" stop-color="#120a33"/></linearGradient>` +
    `<linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c4"/><stop offset=".45" stop-color="#ffd34d"/><stop offset="1" stop-color="#e09a12"/></linearGradient></defs>` +
    `<rect width="100%" height="100%" rx="14" fill="url(#${id}b)"/>`;
  for (let i = 0; i < 26; i++) o += `<circle cx="${rnd(0, W).toFixed(1)}" cy="${rnd(0, H).toFixed(1)}" r="${rnd(.6, 2.2).toFixed(1)}" fill="${i % 3 ? "#a78bfa" : "#ffd34d"}" opacity="${rnd(.15, .45).toFixed(2)}"/>`;
  for (let i = 0; i < 3; i++) o += `<path d="M${rnd(0, 30).toFixed(0)} ${rnd(8, H - 8).toFixed(0)} C ${rnd(50, 90).toFixed(0)} ${rnd(0, H).toFixed(0)}, ${rnd(130, 170).toFixed(0)} ${rnd(0, H).toFixed(0)}, ${rnd(200, W).toFixed(0)} ${rnd(8, H - 8).toFixed(0)}" stroke="#7c5cff" stroke-width="${rnd(1, 2).toFixed(1)}" fill="none" opacity=".45"/>`;
  const step = (W - 24) / glyphs.length;
  glyphs.forEach((ch, i) => {
    const d0 = GL[ch]; if (!d0) return;
    const mx = Math.min(3.15, step / 10.6), sc = rnd(mx * .9, mx), d = jit(d0, .28), x = 12 + i * step + (step - 10 * sc) / 2 + rnd(-1.5, 1.5), y = (H - 16 * sc) / 2 - 2 + rnd(-3, 3), r = rnd(-14, 14);
    const g = `transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)} ${(5 * sc).toFixed(1)} ${(8 * sc).toFixed(1)}) scale(${sc.toFixed(2)})"`;
    let sh = "";                                                              // 3D: neeche se upar parten
    for (let k = 5; k >= 1; k--) sh += `<path d="${d}" transform="translate(${(k * .32).toFixed(2)} ${(k * .4).toFixed(2)})" stroke="${["#2a1300", "#3e1f00", "#5a3000", "#7a4300", "#9a5a00"][5 - k]}" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    o += `<g ${g}>${sh}<path d="${d}" stroke="url(#${id}t)" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d}" transform="translate(-.18 -.22)" stroke="#fffbe6" stroke-opacity=".55" stroke-width=".55" fill="none" stroke-linecap="round"/></g>`;
  });
  o += `<path d="M6 ${rnd(26, 50).toFixed(0)} Q ${W / 2} ${rnd(0, H).toFixed(0)} ${W - 6} ${rnd(26, 50).toFixed(0)}" stroke="#c4b5fd" stroke-width="1.2" fill="none" opacity=".4"/>`;
  return o + "</svg>";
}
/* sawaal: jod (a + b) ya ghatao (a − b), jawab 1..29 */
function newCaptcha() {
  const b = crypto.randomBytes(3), plus = b[0] % 2 === 0;
  let x, y; if (plus) { x = 2 + (b[1] % 17); y = 1 + (b[2] % 9); } else { x = 10 + (b[1] % 11); y = 1 + (b[2] % 9); }
  const ans = String(plus ? x + y : x - y);
  return { q: `${x}${plus ? "+" : "-"}${y}=?`, ans };
}

function okUrl(u, selfHosts, blocked, allowSelf) {
  if (typeof u !== "string" || u.length < 8 || u.length > 2000) return "";
  let x; try { x = new URL(u.trim()); } catch (e) { return ""; }
  if (!(x.protocol === "https:" || x.protocol === "http:") || !x.hostname || x.username || x.password) return "";
  const host = x.hostname.toLowerCase().replace(/^www\./, "");
  if (selfHosts.has(host) && !(allowSelf && allowSelf(host, x))) return "";   // apne hi short link ka short link nahi (chakkar)
  if (/^(localhost|127\.|10\.|192\.168\.|0\.)/.test(host)) return "";
  if (blocked.some((d) => host === d || host.endsWith("." + d))) return "";
  return x.toString();
}

function mount(app, store, cfg, h) {
  const { S, jsonBody, ipOf, need, isAdmin } = h;
  const AR = archive.create(store, cfg); app.locals.archive = AR;
  const touch = h.touch || (() => {});
  const ipHash = (req) => S.hash(ipOf(req));
  const dayKey = (ms) => new Date(ms + cfg.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
  const WAIT = cfg.SHORT_WAIT_SECONDS;
  let API_USE = null;
  let LX = null;                 // v51: linkx (stats, blocklist, password) — app.js jodta hai
  const selfHosts = new Set();
  /* v73 (Asad): ASB Rewards ka "Inam x2" page (asbrewards.online/sl/…) short ho sake — pehle main site ko bhi "chakkar" maan kar mana ho jaata tha */
  /* v74.1: bot ka x2 link Koyeb wale pate (MAIN_APP_FALLBACK) par bhi hota hai — wo bhi main site hai, uska /sl/ bhi chalega */
  const mainHosts = new Set();
  [cfg.MAIN_APP_URL, cfg.MAIN_APP_FALLBACK].forEach((u) => { try { if (u) mainHosts.add(new URL(u).hostname.toLowerCase().replace(/^www\./, "")); } catch (e) {} });
  const mainSl = (host, x) => mainHosts.has(host) && /^\/sl\/[A-Za-z0-9_-]{20,40}$/.test(x.pathname);
  [cfg.PUBLIC_URL, cfg.MAIN_APP_URL].concat(cfg.SELF_EXTRA || []).forEach((u) => { try { if (u) selfHosts.add(new URL(u).hostname.toLowerCase().replace(/^www\./, "")); } catch (e) {} });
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
    if (c && now - c.at < (c.v ? 60e3 : 20e3) && !(c.v && c.v.exp && c.v.exp < now)) return c.v;
    let p = await store.getPost(code);
    if (!p && await AR.restore(code)) p = await store.getPost(code);  // v50.1: Telegram archive me ho to wapas laao
    let v = p && p.kind === "short" ? { _id: p._id, acct: p.acct, link: p.link, title: p.title || "", hidden: !!p.hidden, creatorIpHash: p.creatorIpHash || "", db: p._db || 0, exp: p.expAt ? +new Date(p.expAt) : 0, off: !!p.off, pwh: p.pwh || "" } : null;
    if (v && v.exp && v.exp < now) v = null;          // v50.4: bina login wala link 1 ghante baad band
    if (LC.size > 20000) LC.clear();
    LC.set(code, { at: now, v }); return v;
  }
  const dropLink = (code) => LC.delete(code);

  /* ---------- ginti memory me, har 10 sec MongoDB me ek saath ---------- */
  let HITS = new Map(), DAILY = new Map();
  const hit = (L) => { let x = HITS.get(L._id); if (!x) { x = { clicks: 0, views: 0, sus: 0, last: 0, acct: L.acct, db: L.db || 0 }; HITS.set(L._id, x); } return x; };
  async function flush() {
    if (!HITS.size && !DAILY.size) return;
    const hs = HITS, ds = DAILY; HITS = new Map(); DAILY = new Map();
    try { await store.flushShort(hs, ds); }
    catch (e) {                      // DB thodi der na mile to ginti kho na jaye — wapas jod do
      console.error("short flush", e && e.message);
      for (const [k, x] of hs) { const y = hit({ _id: k, acct: x.acct, db: x.db }); y.clicks += x.clicks; y.views += x.views; y.sus += x.sus; y.last = Math.max(y.last, x.last); }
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
  const DEVDAY = new Map(), DSEEN = new Map(), PXC = new Map();
  const gc2 = setInterval(() => { const now = Date.now(); for (const [k, v] of DEVDAY) if (v.reset <= now) DEVDAY.delete(k); for (const [k, t] of DSEEN) if (now - t > DAY) DSEEN.delete(k); for (const [k, v] of PXC) if (now - v.at > DAY) PXC.delete(k); }, 10 * 60e3); if (gc2.unref) gc2.unref();
  const IN_TZ = /^Asia\/(Kolkata|Calcutta)$/;
  // v52: apna "farm" check (koi bahar ki service nahi): ek IP se 24 ghante me bahut alag-alag logon ke link par paid visit = VPN / server / click farm
  const IPOWN = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of IPOWN) if (v.reset <= now) IPOWN.delete(k); }, 10 * 60e3).unref();
  function isFarm(ip, owner) {
    const now = Date.now(); let x = IPOWN.get(ip); if (!x || x.reset <= now) { x = { s: new Set(), reset: now + DAY }; IPOWN.set(ip, x); }
    if (IPOWN.size > 200000) IPOWN.clear();
    x.s.add(owner); return x.s.size > cfg.SHORT_IP_OWNER_CAP;
  }
  /* kaun sa visit paisa wala? — naqli ho to "sus" (roka gaya) me ginta hai. Wajah: r */
  async function judge(link, ip, req, tk) {
    const now = Date.now(), ua = String(req.get("user-agent") || "");
    if (link.hidden || !link.acct) return { ok: false };
    if (!ua || BOT_UA.test(ua)) return { ok: false, r: "bot" };
    if (!req.get("accept-language")) return { ok: false, r: "bot" };           // asli browser hamesha bhejta hai
    if (tk.b) return { ok: false, r: "bot" };                                   // browser khud bata raha hai: automation / headless
    if (tk.f) return { ok: false, r: "fast" };                                  // captcha insaan se tez bhara
    if (tk.i !== ip) return { ok: false, r: "ip" };                             // captcha ek network se, link doosre se
    if (link.creatorIpHash && link.creatorIpHash === ip) return { ok: false, r: "own" };
    const cc = String(req.get("cf-ipcountry") || "").toUpperCase();
    if (cc && tk.z && ((cc === "IN") !== IN_TZ.test(tk.z))) return { ok: false, r: "vpn" };   // IP India ka, phone ka time zone kahin aur (ya ulta) = VPN
    const sk = ip + "|" + link._id; const t = SEEN.get(sk); if (t && now - t < DAY) return { ok: false };
    if (tk.d) { const dk = tk.d + "|" + link._id, t2 = DSEEN.get(dk); if (t2 && now - t2 < DAY) return { ok: false }; }
    let d = IPDAY.get(ip); if (!d || d.reset <= now) { d = { n: 0, reset: now + DAY }; IPDAY.set(ip, d); }
    if (d.n >= cfg.SHORT_IP_DAILY_CAP) return { ok: false, r: "cap" };
    let dd = null; if (tk.d) { dd = DEVDAY.get(tk.d); if (!dd || dd.reset <= now) { dd = { n: 0, reset: now + DAY }; DEVDAY.set(tk.d, dd); } if (dd.n >= cfg.SHORT_DEV_DAILY_CAP) return { ok: false, r: "cap" }; }
    const hk = hopOf(req); let hd = HOPDAY.get(hk); if (!hd || hd.reset <= now) { hd = { n: 0, reset: now + DAY }; HOPDAY.set(hk, hd); }
    if (hd.n >= cfg.SHORT_HOP_DAILY_CAP) return { ok: false, r: "cap" };
    if (isFarm(ip, link.acct)) return { ok: false, r: "vpn" };
    if (SEEN.size > 400000) SEEN.clear(); if (IPDAY.size > 200000) IPDAY.clear(); if (HOPDAY.size > 200000) HOPDAY.clear(); if (DSEEN.size > 400000) DSEEN.clear(); if (DEVDAY.size > 200000) DEVDAY.clear();
    SEEN.set(sk, now); d.n++; hd.n++; if (tk.d) { DSEEN.set(tk.d + "|" + link._id, now); dd.n++; }
    return { ok: true };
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
  const PAGES = cfg.SHORT_PAGES || 1, PW = cfg.SHORT_PAGE_WAIT || 6, TW = PAGES > 1 ? (PAGES - 1) * PW : WAIT;   // TW = kul intezaar (server bhi check karta hai)
  const MT = (() => { const [src, zone] = String(cfg.MONETAG_MULTITAG || "").split("|").map((x) => (x || "").trim()); return okSrc(src) && /^\d{4,12}$/.test(zone || "") ? { src, zone } : null; })();
  let LBU = cfg.LINKS_BOT_USERNAME || "";
  const TPL = fs.readFileSync(path.join(__dirname, "..", "public", "go.html"), "utf8");
  let PAGE = { html: "", gz: null, etag: "" }, PAGE_FR = { html: "", gz: null, etag: "" };
  /* v76 (Asad): 🎁 Free Recharge ke share link (fr-…) ka WhatsApp / Telegram preview — giveaway ka naam + photo (baaki page wahi) */
  const FR_MAIN = String(cfg.MAIN_APP_URL || "https://asbrewards.online").replace(/\/$/, "");
  const frHead = (h) => h.replace(/<title>[^<]*<\/title>/, "<title>🎁 1 Mahine ka FREE Recharge — ASB Rewards</title>")
    .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="🎁 1 Mahine ka FREE Recharge — ASB Rewards giveaway">')
    .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="Jio · Airtel · Vi · BSNL · Registration free — koi paisa, OTP ya PIN nahi. Tap karke register karo.">' +
      '<meta property="og:image" content="' + FR_MAIN + '/brand/fr_og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">');
  const pack = (html) => ({ html, gz: zlib.gzipSync(html, { level: 9 }), etag: '"' + crypto.createHash("sha1").update(html).digest("hex").slice(0, 16) + '"' });
  function rebuild() {
    // v50.3: kai page (har page par wait + ek ASB feature) · Monetag multitag (Asad ka zone) — wo ho to Main App ke tag nahi (double ads se page bhaari)
    const ad = cfg.SHORT_ADS ? (MT ? { tags: [MT], link: ADS.link } : ADS) : { tags: [], link: "" };
    const c = JSON.stringify({ wait: WAIT, pages: PAGES, pw: PW, ads: ad, rate: cfg.SHORT_PER_1000_USD, reasons: REASONS, main: cfg.MAIN_APP_URL || "", bot: cfg.MAIN_BOT_USERNAME, lb: LBU }).replace(/</g, "\\u003c");
    const html = TPL.replace("__CFG__", c);
    if (html === PAGE.html) return;
    PAGE = pack(html); PAGE_FR = pack(frHead(html));
  }
  rebuild();
  (cfg._rateHooks = cfg._rateHooks || []).push(rebuild);      // v77: admin panel se rate badla = visitor page dobara (naya rate)
  const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; " +
    "connect-src 'self' https:; frame-src https:; child-src https:; object-src 'none'; base-uri 'self'; form-action 'self'";
  function sendPage(req, res, fr) {
    loadAds();
    const P = fr ? PAGE_FR : PAGE;
    res.set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=120", "Content-Security-Policy": CSP, "ETag": P.etag,
      "Referrer-Policy": "strict-origin-when-cross-origin", "Cross-Origin-Opener-Policy": "unsafe-none", "X-Robots-Tag": "noindex", "Vary": "Accept-Encoding" });
    if (req.get("if-none-match") === P.etag) return res.status(304).end();
    if (/\bgzip\b/.test(String(req.get("accept-encoding") || ""))) { res.set("Content-Encoding", "gzip"); return res.send(P.gz); }
    res.send(P.html);
  }

  /* ---------- link banana (website + API dono) ---------- */
  const MKDAY = new Map();         // aaj kitne link bane (DB se ek baar, phir memory me) — har link par count query nahi
  async function dayCount(acct) {
    const now = Date.now(); let c = MKDAY.get(acct);
    if (!c || c.reset <= now) { c = { n: await store.countShortSince(acct, now - DAY), reset: now + 3600e3 }; if (MKDAY.size > 20000) MKDAY.clear(); MKDAY.set(acct, c); }
    return c;
  }
  const lhOf = (u) => crypto.createHash("sha1").update(u).digest("base64url").slice(0, 12);
  async function createLink(acct, b, req) {
    const url = okUrl(String(b.url || ""), selfHosts, cfg.SHORT_BLOCK_DOMAINS, mainSl);
    if (!url) return { error: "bad_url" };
    const lh = lhOf(url);
    const alias = String(b.alias || "").trim();
    if (alias && (!CODE_RE.test(alias) || RESERVED.has(alias.toLowerCase()))) return { error: "bad_alias" };
    if (AR.full()) return { error: "storage_full" };
    const now = Date.now();
    // v65: ⚡ saari jaanch EK SAATH (pehle ek ke baad ek — har ek par database ka chakkar, isliye link banne me der lagti thi)
    const first = alias || newId(6);
    const [chk, old, dc, taken] = await Promise.all([
      LX ? LX.checkUrl(url) : {},                                  // v51/v52: blocklist, IP wale link, apna khatarnaak-link check
      alias ? null : store.findShortByUrl(acct, url, lh),
      dayCount(acct),
      store.getPost(first),
    ]);
    if (chk.block) return { error: chk.block };
    if (old && !old.hidden) return { code: old._id, old: true };
    if (dc.n >= cfg.SHORT_API_DAILY) return { error: "daily_limit" };
    if (alias && taken) return { error: "alias_taken" };
    const title = String(b.title || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, cfg.MAX_TITLE);
    for (let i = 0; i < 4; i++) {
      const code = i === 0 ? first : newId(6);
      if (!alias && (i === 0 ? taken : await store.getPost(code))) continue;
      try {
        // v50.1: chhota document (1 lakh link ≈ 30 MB) — khaali / false wale field likhte hi nahi
        const doc = { _id: code, kind: "short", acct, link: url, lh, createdAt: now, views: 0, clicks: 0 };
        if (title) doc.title = title; if (!b.api) doc.creatorIpHash = ipHash(req); if (b.list && title) doc.list = true; if (b.via || b.api) doc.via = b.via || "api"; if (chk.flag) doc.flag = true;
        await store.createPost(doc);
        dc.n++; dropLink(code); return { code };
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

  // v50.4: home page se bina login link — sirf ANON_LINK_MIN (60) minute chalta hai, kamai kisi ki nahi
  const rlAnon = limiter({ windowMs: 3600e3, max: cfg.ANON_LINKS_PER_HOUR, key: (r) => "anon|" + ipOf(r) });
  app.post("/api/public/quick", rlAnon, jsonBody, async (req, res) => {
    try {
      const url = okUrl(String((req.body || {}).url || ""), selfHosts, cfg.SHORT_BLOCK_DOMAINS);
      if (!url) return res.status(400).json({ ok: false, error: "bad_url" });
      if (AR.full()) return res.status(503).json({ ok: false, error: "storage_full" });
      const now = Date.now(), exp = now + cfg.ANON_LINK_MIN * 60e3;
      for (let i = 0; i < 4; i++) {
        const code = newId(6); if (await store.getPost(code)) continue;
        try { await store.createPost({ _id: code, kind: "short", acct: null, link: url, lh: lhOf(url), createdAt: now, views: 0, clicks: 0, via: "anon", expAt: new Date(exp), creatorIpHash: ipHash(req) }); }
        catch (e) { if (e && e.code === 11000) continue; throw e; }
        return res.json({ ok: true, code, short: baseOf(req) + "/" + code, exp });
      }
      res.status(500).json({ ok: false, error: "server" });
    } catch (e) { console.error("quick", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  // v76 (Asad, 1 Jan): 🎁 Free Recharge (asbrewards.online) ke link — BINA KEY, apne aap. Sirf main site ke /freerecharge-<code> (dost ko bhejne wala)
  // ya /sl/<sec> (zyada chance wala) par, aur main site se pakka karke (asli entry ho tabhi). Ek code = hamesha wahi link. 45 din baad apne aap hat-ta hai.
  // Kamai kisi user ki nahi (acct null) — page par Monetag ads chalte hain.
  const rlFr = limiter({ windowMs: 3600e3, max: 3000, key: (r) => "fr|" + ipOf(r) });
  const FRC = new Map();
  /* v78 (Asad: "link nahi bana: not_found" baar-baar): pehle domain, na chale to main app ka seedha (Koyeb) pata; wajah bhi batao
     (true = asli · "no" = main ne mana kiya · "http_403" / "net" / "bad_json" = raasta ki dikkat) */
  const FR_FB = [FR_MAIN].concat([cfg.MAIN_APP_FALLBACK, (require("./guard").REAL || {}).mainFb].map((u) => String(u || "").replace(/\/$/, "")).filter((u) => /^https:\/\//.test(u))).filter((u, i, a) => u && a.indexOf(u) === i);
  async function frCheck(kind, v) {
    const k = kind + "|" + v, t = FRC.get(k); if (t && Date.now() - t < 6 * 3600e3) return true;
    let why = "net";
    for (const base of FR_FB) {
      try {
        const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 7000);
        const r = await fetch(base + "/api/fr/chk?" + kind + "=" + encodeURIComponent(v), { signal: ac.signal, headers: { Accept: "application/json", "User-Agent": "ASB-Links/1 (+https://up.asbrewards.online)" } });
        clearTimeout(tm);
        const j = await r.json().catch(() => null);
        if (j && j.ok) { if (FRC.size > 50000) FRC.clear(); FRC.set(k, Date.now()); return true; }
        if (j && j.ok === false && !j.error) return "no";          // main site ne saaf mana kiya — doosra pata poochne ka fayda nahi
        why = j ? "err_" + String(j.error || "x").slice(0, 12) : "http_" + r.status;
      } catch (e) { why = e && e.name === "AbortError" ? "timeout" : "net"; }
    }
    console.error("fr check fail", kind, why);
    return why;
  }
  app.post("/api/public/fr", rlFr, jsonBody, async (req, res) => {
    try {
      const b = req.body || {}, code = String(b.code || "").toLowerCase(), sec = String(b.sec || "");
      let id, url, kind, v;
      if (/^[a-z0-9]{4,10}$/.test(code)) { id = "fr-" + code; url = FR_MAIN + "/freerecharge-" + code; kind = "code"; v = code; }
      else if (/^[A-Za-z0-9_-]{20,40}$/.test(sec)) { id = "fs-" + crypto.createHash("sha1").update("fs|" + sec).digest("base64url").slice(0, 20); url = FR_MAIN + "/sl/" + sec; kind = "sec"; v = sec; }
      else return res.status(400).json({ ok: false, error: "bad" });
      const short = baseOf(req) + "/" + id;
      const old = await store.getPost(id);
      if (old) return old.link === url ? res.json({ ok: true, code: id, short, old: true }) : res.status(409).json({ ok: false, error: "taken" });
      /* v78: ASB bot apni API key bheje (bot me /asblinks) to main site se poochhne ki zaroorat nahi — link hamesha fixed giveaway pate par hi jaata hai */
      const km = /^Bearer\s+([a-f0-9]{40})$/.exec(String(req.get("authorization") || "")), kk = km ? km[1] : String(req.get("x-api-key") || "").trim();
      const ka = kk ? await apiAcct(kk).catch(() => null) : null;
      if (!(ka && !ka.banned)) { const w = await frCheck(kind, v); if (w !== true) return res.status(404).json({ ok: false, error: "not_found", why: w }); }
      if (AR.full()) return res.status(503).json({ ok: false, error: "storage_full" });
      const now = Date.now();
      try { await store.createPost({ _id: id, kind: "short", acct: null, link: url, lh: lhOf(url), title: "🎁 Free Recharge — ASB Rewards", createdAt: now, views: 0, clicks: 0, via: "fr", expAt: new Date(now + 45 * DAY) }); }
      catch (e) { if (!(e && e.code === 11000)) throw e; }
      dropLink(id);
      res.json({ ok: true, code: id, short });
    } catch (e) { console.error("fr link", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  // 🔑 API key (movies bot / doosre bot ke liye) — v51: DB me sirf hash (sha256) + aakhri 4 akshar. Poori key sirf banate waqt ek baar dikhti hai.
  const newKey = () => crypto.randomBytes(20).toString("hex");
  const keyH = (k) => crypto.createHash("sha256").update("ak|" + k).digest("hex");
  const KC = new Map();
  // v56: key ka taala-band (AES-256-GCM, chaabi APP_SECRET se) copy bhi — sirf login wala maalik "Dikhao" se dekh / copy kar sake. DB leak ho to bhi key nahi padhi jaati.
  const EK = crypto.createHash("sha256").update("asb-apikey|" + cfg.SECRET).digest();
  const kEnc = (k) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", EK, iv), x = Buffer.concat([c.update(k, "utf8"), c.final()]); return [iv, c.getAuthTag(), x].map((b) => b.toString("base64url")).join("."); };
  const kDec = (s) => { try { const [iv, tg, x] = String(s || "").split(".").map((b) => Buffer.from(b, "base64url")); const d = crypto.createDecipheriv("aes-256-gcm", EK, iv); d.setAuthTag(tg); return Buffer.concat([d.update(x), d.final()]).toString("utf8"); } catch (e) { return ""; } };
  const keyOfAcct = (a) => { const k = a && a.apiKeyE ? kDec(a.apiKeyE) : ""; return /^[a-f0-9]{40}$/.test(k) && keyH(k) === a.apiKeyH ? k : ""; };
  const keyInfo = (a) => ({ has: !!(a.apiKeyH || a.apiKey), last4: a.apiKey4 || (a.apiKey ? a.apiKey.slice(-4) : ""), at: a.apiKeyAt || 0, canShow: !!keyOfAcct(a) });
  async function setNewKey(a) { const k = newKey(); KC.clear(); await store.updateAccount(a._id, { apiKeyH: keyH(k), apiKeyE: kEnc(k), apiKey4: k.slice(-4), apiKeyAt: Date.now(), apiKey: null }); return k; }
  const rlShow = limiter({ windowMs: 10 * 60e3, max: 20, key: (r) => "ks|" + ipOf(r) });
  app.get("/api/me/apikey", async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const dc = await dayCount(a._id), c = a.apiCfg || {};
    const use = store.col ? await store.col("api_usage").find({ acct: a._id }, { sort: { day: -1 }, limit: 14 }) : [];
    res.json({ ok: true, ...keyInfo(a), base: baseFor(a) || baseOf(req), wait: TW, short1000Usd: cfg.SHORT_PER_1000_USD, daily: cfg.SHORT_API_DAILY, today: dc.n,
      cfg: { on: c.on !== false, list: !!c.list, read: c.read !== false }, botTg: !!a.tg, usage: use.map((u) => ({ day: u.day, calls: u.calls || 0, err: u.err || 0 })) });
  });
  // v50.3: API settings page — API on/off, naye API link "Sabke links" list me jaayein ya nahi · v51: read scope
  app.post("/api/me/apicfg", rlMk, jsonBody, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const b = req.body || {}, c = { on: b.on !== false, list: b.list === true, read: b.read !== false };
    await store.updateAccount(a._id, { apiCfg: c }); KC.clear();
    res.json({ ok: true, cfg: c });
  });
  app.post("/api/me/apikey/new", rlMk, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    res.json({ ok: true, key: await setNewKey(a), once: true });
  });
  app.post("/api/me/apikey/revoke", rlMk, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    KC.clear(); await store.updateAccount(a._id, { apiKeyH: null, apiKeyE: null, apiKey4: null, apiKey: null }); res.json({ ok: true });
  });
  app.post("/api/me/apikey/show", rlShow, async (req, res) => {        // v56: apni key dekho / copy karo (sirf login wala maalik)
    const a = await need(req, res); if (!a) return;
    res.set("Cache-Control", "no-store");
    const k = keyOfAcct(a); if (!k) return res.status(404).json({ ok: false, error: a.apiKeyH ? "old_key" : "no_key" });
    res.json({ ok: true, key: k });
  });

  // 🤖 public API — aam shortener format (movies bot me SHORTLINK_URL + SHORTLINK_API daalte hi chal jata hai)
  //   GET /api?api=KEY&url=https://...&alias=naam(optional)&format=text(optional)
  const rlApi = limiter({ windowMs: 60e3, max: 120, key: (r) => "api|" + String(r.query.api || "").slice(0, 60) + "|" + ipOf(r) });
  async function apiAcct(key) {
    if (!/^[a-f0-9]{40}$/.test(key)) return null;
    const c = KC.get(key), now = Date.now(); if (c && now - c.at < 120e3) return c.a;
    let a = await store.getAccountByApiKey(keyH(key), key);
    if (a && a.apiKey === key) { await store.updateAccount(a._id, { apiKeyH: keyH(key), apiKey4: key.slice(-4), apiKey: null }); }     // purani (bina hash) key -> hash
    if (KC.size > 5000) KC.clear(); KC.set(key, { at: now, a: a || null }); return a || null;
  }
  app.get("/api", rlApi, async (req, res) => {
    const text = String(req.query.format || "").toLowerCase() === "text";
    const fail = (st, m) => (text ? res.status(st).type("text/plain").send("") : res.status(st).json({ status: "error", message: m }));
    res.set("Access-Control-Allow-Origin", "*");
    try {
      const a = await apiAcct(String(req.query.api || ""));
      if (!a) return fail(401, "Invalid API key");
      if (a.banned) return fail(403, "Account banned");
      const ac = a.apiCfg || {};
      if (ac.on === false) return fail(403, "API is turned off in settings");
      touch(a._id, "");
      const lq = String(req.query.list == null ? "" : req.query.list);
      const r = await createLink(a._id, { url: req.query.url, alias: req.query.alias, title: req.query.title, list: lq ? lq === "1" : !!ac.list, api: true }, req);
      if (API_USE) API_USE(a._id, !r.error);
      if (r.error) return fail(r.error === "storage_full" ? 503 : 400, { bad_url: "Invalid URL", bad_alias: "Invalid alias", alias_taken: "Alias already taken", daily_limit: "Daily limit reached", storage_full: "Server busy, try later" }[r.error] || "Error");
      const short = baseOf(req) + "/" + r.code;
      if (text) return res.type("text/plain").send(short);
      res.json({ status: "success", shortenedUrl: short });
    } catch (e) { console.error("api", e); fail(500, "Server error"); }
  });

  // v50.4 · Publisher: apni website par lagao — quick link /st?api=KEY&url=... (seedha short page par bhejta hai)
  //   fp.js (Full Page Script) website ke saare bahar wale link isi /st se badal deta hai
  const rlSt = limiter({ windowMs: 60e3, max: 60, key: (r) => "st|" + ipOf(r) });
  const stErr = (res, st, m) => res.status(st).set("Content-Type", "text/html; charset=utf-8").send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ASB Links</title><body style="font:16px system-ui;padding:24px;text-align:center"><h2>🔗 ASB Links</h2><p>${m}</p><p><a href="/">ASB Links</a></p></body>`);
  app.get("/st", rlSt, async (req, res) => {
    try {
      const a = await apiAcct(String(req.query.api || ""));
      if (!a || a.banned) return stErr(res, 401, "Ye link sahi API key se nahi bana.");
      if ((a.apiCfg || {}).on === false) return stErr(res, 403, "Is user ne API band ki hai.");
      const r = await createLink(a._id, { url: req.query.url, api: true, via: "fp" }, req);
      if (r.error) return stErr(res, r.error === "storage_full" ? 503 : 400, r.error === "bad_url" ? "Link sahi nahi hai." : "Abhi link nahi ban paya — thodi der baad try karo.");
      touch(a._id, "");
      res.set("Cache-Control", "no-store").redirect(302, "/" + r.code);
    } catch (e) { console.error("st", e); stErr(res, 500, "Server me dikkat."); }
  });

  /* ---------- visitor flow ---------- */
  const rlGo = limiter({ windowMs: 60e3, max: 60, key: (r) => "go|" + ipOf(r) });
  const rlSolve = limiter({ windowMs: 60e3, max: 20, key: (r) => "sv|" + ipOf(r) });
  function capPack(code, ip) {
    const c = newCaptcha(), ans = c.ans, n = newId(6), now = Date.now();
    let svg = captchaSvg(c.q);
    if (process.env.ASB_CAPTCHA_HINT === "1") svg += "<!--a:" + ans + "-->";      // sirf tests me (asli server par kabhi set nahi)
    return { captcha: svg, kind: "math", token: S.sign({ t: "c", k: code, n, a: S.hash("cap|" + ans + "|" + n), i: ip, s0: now, exp: now + 10 * 60e3 }) };
  }
  app.get("/api/go/:code/start", rlGo, async (req, res) => {
    try {
      const code = String(req.params.code), L = await getLink(code);
      if (!L) return res.status(404).json({ ok: false, error: "not_found" });
      if (L.hidden || (LX && await LX.visitBlocked(L.link))) return res.status(410).json({ ok: false, error: "blocked" });
      if (L.off) return res.status(410).json({ ok: false, error: "disabled" });
      if (L.pwh) {                                                   // v51: password wala link
        const p = String(req.query.p || "");
        if (!p) return res.status(401).json({ ok: false, error: "need_password", title: L.title });
        if (!LX.pwOk(p, code, L.pwh)) return res.status(401).json({ ok: false, error: "wrong_password", title: L.title });
      }
      if (!req.query.again) { hit(L).clicks++; if (LX) LX.click(L); }
      res.json({ ok: true, title: L.title, wait: TW, ...capPack(code, ipHash(req)) });
    } catch (e) { console.error("go start", e); res.status(500).json({ ok: false, error: "server" }); }
  });
  app.post("/api/go/:code/solve", rlSolve, jsonBody, async (req, res) => {
    const code = String(req.params.code), b = req.body || {}, tk = S.verify(String(b.token || ""));
    if (!tk || tk.t !== "c" || tk.k !== code) return res.status(401).json({ ok: false, error: "expired", ...capPack(code, ipHash(req)) });
    const ans = String(b.answer || "").toUpperCase().replace(/\s+/g, "").replace(/^0+(?=\d)/, "").slice(0, 10);
    const a1 = Buffer.from(S.hash("cap|" + ans + "|" + tk.n)), a2 = Buffer.from(String(tk.a));
    let pass = a1.length === a2.length && crypto.timingSafeEqual(a1, a2);
    if (!pass) return res.json({ ok: false, error: "wrong_code", ...capPack(code, ipHash(req)) });
    const now = Date.now(), e = b.env && typeof b.env === "object" ? b.env : {};
    // v50.1: browser ki jaanch — automation (webdriver), screen 0, phone / browser ki pehchan (device id), time zone
    const bot = e.wd === true || !(Number(e.sw) > 0 && Number(e.sh) > 0) || e.hd === true;
    const fast = !tk.s0 || now - tk.s0 < cfg.SHORT_MIN_SOLVE_MS;
    const dev = /^[a-f0-9]{24}$/.test(String(e.vd || "")) ? S.hash("vd|" + e.vd) : "";
    const z = String(e.tz || "").slice(0, 40).replace(/[^A-Za-z_/+-]/g, "");
    const w = { t: "w", k: code, i: tk.i, n: newId(6), s: now, exp: now + 30 * 60e3 };
    if (bot) w.b = 1; if (fast) w.f = 1; if (dev) w.d = dev; if (z) w.z = z;
    res.json({ ok: true, wait: TW, pages: PAGES, pw: PW, token: S.sign(w) });
  });
  app.post("/api/go/:code/get", rlSolve, jsonBody, async (req, res) => {
    try {
      const code = String(req.params.code), tk = S.verify(String((req.body || {}).token || ""));
      if (!tk || tk.t !== "w" || tk.k !== code) return res.status(401).json({ ok: false, error: "expired" });
      const now = Date.now(), left = tk.s + TW * 1000 - 400 - now;
      if (left > 0) return res.json({ ok: false, error: "too_early", wait: Math.ceil(left / 1000) });
      const L = await getLink(code);
      if (!L) return res.status(404).json({ ok: false, error: "not_found" });
      if (L.hidden) return res.status(410).json({ ok: false, error: "blocked" });
      let counted = false;
      if (!USED.has(tk.n)) {
        if (USED.size > 300000) USED.clear(); USED.set(tk.n, tk.exp);
        const j = await judge(L, ipHash(req), req, tk), x = hit(L);
        if (j.ok) {
          x.views++; x.last = now; counted = true;
          if (L.acct) { const dk = L.acct + ":" + dayKey(now); DAILY.set(dk, (DAILY.get(dk) || 0) + 1); }
          if (LX) LX.visit(L, req, (req.body || {}).ref);
        } else if (j.r) { x.sus++; x.last = now; }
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
      if (n >= cfg.SHORT_REPORT_HIDE_AT) { await store.setHidden(code, true); dropLink(code); const L0 = await getLink(code).catch(() => null); if (LX && L0 && L0.link) LX.strike(L0.link).catch(() => {}); }
      res.json({ ok: true });
    } catch (e) { console.error("report", e); res.status(500).json({ ok: false, error: "server" }); }
  });

  /* v53: purani "sabke links" list (Mini App) hata di — ab Mini App me apna ASB Links account chalta hai */

  /* ---------- admin: DB size + archive ---------- */
  app.get("/api/admin/storage", async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    await AR.sizes(); const list = await AR.archList();
    res.json({ ok: true, ...AR.status(), archives: list.slice(0, 100).map((a) => ({ id: a._id, at: a.at, n: a.n, db: a.db, name: a.name, kb: Math.round((a.bytes || 0) / 1024), msg: a.msg_id })) });
  });
  app.post("/api/admin/storage/run", async (req, res) => { if (!isAdmin(req)) return res.status(403).json({ ok: false }); res.json({ ok: true, ...(await AR.runOnce()) }); });
  app.get("/api/admin/archive/find", async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const code = String(req.query.code || ""); if (!CODE_RE.test(code)) return res.status(400).json({ ok: false });
    const live = await store.getPost(code); if (live) return res.json({ ok: true, where: "db", doc: { id: live._id, link: live.link, acct: live.acct, views: live.views } });
    const f = await AR.find(code); res.json({ ok: true, where: f ? "telegram:" + f.arch : "none", doc: f ? { id: f.doc._id, link: f.doc.link, acct: f.doc.acct, views: f.doc.views } : null });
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
    sendPage(req, res, code.startsWith("fr-"));
  }
  const baseFor = (a) => (a && a.dom && (cfg.SHORT_DOMAINS || []).includes(a.dom) ? a.dom.replace(/\/$/, "") : cfg.PUBLIC_URL || "");    // v51: user ka chuna short domain
  const setBotUser = (u) => { if (u && u !== LBU) { LBU = u; rebuild(); } };
  return { setApiUse: (f) => { API_USE = f; }, apiAcct, keyH, setNewKey, keyInfo, keyOfAcct, setLX: (x) => { LX = x; }, baseFor, reserved: (c) => RESERVED.has(String(c).toLowerCase()), clearCache: () => LC.clear(), pageRoute, baseOf, setBotUser, flush, CODE_RE, createLink, okUrl: (u) => okUrl(u, selfHosts, cfg.SHORT_BLOCK_DOMAINS), dropLink };
}

module.exports = { mount, captchaSvg, okUrl, CODE_RE };
