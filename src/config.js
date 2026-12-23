"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   Ref: 0x627372
   ────────────────────────────────────────────────────────────── */
const crypto = require("crypto");
const env = process.env;
const num = (v, d) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d; };
const trimUrl = (s) => String(s || "").trim().replace(/\/+$/, "");
const originOf = (u) => { try { return new URL(u).origin; } catch (e) { return ""; } };

function load(over = {}) {
  const e = { ...env, ...over };
  const MAIN_APP_URL = trimUrl(e.MAIN_APP_URL);
  const PUBLIC_URL = trimUrl(e.PUBLIC_URL);
  const allowed = new Set(String(e.ALLOWED_ORIGINS || "").split(",").map((x) => originOf(x.trim())).filter(Boolean));
  if (MAIN_APP_URL) allowed.add(originOf(MAIN_APP_URL));
  if (PUBLIC_URL) allowed.add(originOf(PUBLIC_URL));
  // v55: domain band ho to Koyeb wale address — inke liye bhi CORS
  const { REAL } = require("./guard");
  const MAIN_APP_FALLBACK = trimUrl(e.MAIN_APP_FALLBACK) || (MAIN_APP_URL ? REAL.mainFb : "");
  const KOYEB_URL = /^[A-Za-z0-9.-]+$/.test(String(e.KOYEB_PUBLIC_DOMAIN || "")) ? "https://" + e.KOYEB_PUBLIC_DOMAIN : "";
  [MAIN_APP_FALLBACK, KOYEB_URL].forEach((u) => { if (/^https:\/\//.test(u)) allowed.add(originOf(u)); });
  let tp = e.TRUST_PROXY === undefined || e.TRUST_PROXY === "" ? "1" : String(e.TRUST_PROXY);
  tp = tp === "true" ? true : tp === "false" ? false : /^\d+$/.test(tp) ? Number(tp) : tp;
  const SECRET = String(e.APP_SECRET || "").trim() || crypto.randomBytes(32).toString("hex");
  return {
    PORT: num(e.PORT, 8000),
    MONGODB_URI: String(e.MONGODB_URI || "").trim(),
    MONGODB_DB: String(e.MONGODB_DB || "asb_upload").trim(),
    MAIN_APP_URL, PUBLIC_URL, PUBLIC_URL0: PUBLIC_URL, MAIN_APP_URL0: MAIN_APP_URL, MAIN_APP_FALLBACK, KOYEB_URL,
    EDGE_SECRET: String(e.EDGE_SECRET || "").trim(),
    GOOGLE_CLIENT_ID: String(e.GOOGLE_CLIENT_ID || "").trim(),          // v58: "Google se login" (Google Cloud → OAuth client, Web application)
    GOOGLE_CLIENT_SECRET: String(e.GOOGLE_CLIENT_SECRET || "").trim(),                // v55: Cloudflare Worker ka pehchaan-patra (Worker + Koyeb me same)
    SELF_EXTRA: [MAIN_APP_FALLBACK, KOYEB_URL].filter(Boolean),
    ALLOWED_ORIGINS: allowed,
    SECRET, SECRET_IS_RANDOM: !String(e.APP_SECRET || "").trim(),
    ADMIN_KEY: String(e.ADMIN_KEY || "").trim(),
    ADMIN_PATH: String(e.ADMIN_PATH || "").trim(),     // v50.4: admin panel ka apna chhupa address (khaali = ADMIN_KEY se bana)
    PAYOUT_PER_VIEW_USD: num(e.PAYOUT_PER_VIEW_USD, 0.005),
    UNLOCK_SECONDS: num(e.UNLOCK_SECONDS, 120),
    MAX_IMAGE_KB: num(e.MAX_IMAGE_KB, 600),
    MAX_TEXT: num(e.MAX_TEXT_CHARS, 2000),
    MAX_TITLE: 80,
    IP_DAILY_VIEW_CAP: num(e.IP_DAILY_VIEW_CAP, 25),
    STRICT_IP_DEDUPE: String(e.STRICT_IP_DEDUPE || "true").toLowerCase() !== "false",
    // view tabhi ginta hai jab dekhne wala ASB Rewards me login ho (Telegram / Google) — main app ka "pass" check hota hai
    REQUIRE_LOGIN_VIEWS: MAIN_APP_URL ? String(e.REQUIRE_LOGIN_VIEWS || "true").toLowerCase() !== "false" : false,
    USER_DAILY_VIEW_CAP: num(e.USER_DAILY_VIEW_CAP, 200),
    REPORT_HIDE_AT: num(e.REPORT_HIDE_AT, 3),
    TRUST_PROXY: tp,
    // beat rules (seconds): client beats every ~15s; server credits at most BEAT_MAX_STEP per beat and ignores beats faster than BEAT_MIN_STEP
    BEAT_MIN_STEP: num(e.BEAT_MIN_STEP, 8), BEAT_MAX_STEP: 20, ACTIVE_SLACK: 5,
    MIN_WITHDRAW_USD: num(e.MIN_WITHDRAW_USD, 5),          // isse kam par withdraw nahi ($5 = 50,000 pts)
    REF_PCT: num(e.REF_PCT, 5),                            // referral: dost ki kamai ka itna % aapko (alag se, dost ka kuch nahi katta)
    SUPPORT_URL: String(e.SUPPORT_URL || "").trim(),       // jaise https://t.me/aapka_support
    TZ_OFFSET_MIN: 330,                                    // stats India time (Asia/Kolkata) me
    // v15: kamai points me dikhti hai — 1 view = 50 pts (10,000 pts = $1). Withdraw $5 (= 50,000 pts) se
    PTS_PER_USD: num(e.PTS_PER_USD, 10000),
    // v15: photo seedha upload nahi (DB bachao) — photo / video ka LINK daalo
    ALLOW_IMAGE_UPLOAD: String(e.ALLOW_IMAGE_UPLOAD || "false").toLowerCase() === "true",
    // v15: itne din account / dashboard na khola to us user ke saare link (post) hat jaate hain — kamai (views) account me bachi rehti hai
    INACTIVE_DAYS: num(e.INACTIVE_DAYS, 21),
    // v49: ek phone se sirf ek account ka withdraw free; doosre account ka withdraw ₹40 (UPI + UTR, admin approve) se khulta hai
    PHONE_WD_LOCK: String(e.PHONE_WD_LOCK || "true").toLowerCase() !== "false",
    UNLOCK_FEE_INR: num(e.UNLOCK_FEE_INR, 40),
    UNLOCK_UPI: String(e.UNLOCK_UPI || "8272866881@fam").trim(),
    // v50: 🔗 shortener — link kholne wala captcha + thoda intezaar karke asli link par jaata hai; har asli visit par link banane wale ko kamai
    SHORT_PER_1000_USD: num(e.SHORT_PER_1000_USD, 2),       // 1000 asli visits = $2 (default) — post views se alag rate
    SHORT_WAIT_SECONDS: num(e.SHORT_WAIT_SECONDS, 15),      // captcha ke baad itne second ruko, phir "Link kholo"
    SHORT_IP_DAILY_CAP: num(e.SHORT_IP_DAILY_CAP, 30),      // ek IP se 24h me max itne paid visits (saare links mila kar)
    SHORT_HOP_DAILY_CAP: num(e.SHORT_HOP_DAILY_CAP, 3000), // ek asli connection (proxy hop) se din me max paid visits — header badal kar farming na ho
    SHORT_IDLE_DAYS: num(e.SHORT_IDLE_DAYS, 60),            // itne din koi visit nahi to link hat jata hai (kamai account me bachi rehti hai)
    SHORT_API_DAILY: num(e.SHORT_API_DAILY, 5000),          // ek account din me max itne naye link (API + website)
    SHORT_REPORT_HIDE_AT: num(e.SHORT_REPORT_HIDE_AT, 3),   // itne alag logon ki report par link band (admin wapas khol sakta hai)
    SHORT_ADS: String(e.SHORT_ADS || "on").toLowerCase() !== "off",
    // ads ki setting Main App se aati hai (bot me /ads) — yahan sirf address. Khali = MAIN_APP_URL/api/webad
    AD_CFG_URL: trimUrl(e.AD_CFG_URL) || (MAIN_APP_URL ? MAIN_APP_URL + "/api/webad" : ""),
    // v50.1: naqli click rok
    SHORT_IP_OWNER_CAP: num(e.SHORT_IP_OWNER_CAP, 12),     // v52: ek IP 24h me itne alag logon ke link par hi paid visit (zyada = click farm / VPN)
    SHORT_DEV_DAILY_CAP: num(e.SHORT_DEV_DAILY_CAP, 30),    // ek phone / browser se din me max paid visits
    SHORT_MIN_SOLVE_MS: num(e.SHORT_MIN_SOLVE_MS, 1800),    // captcha itni jaldi (ms) bhara = bot, paisa nahi
    // v50.1: DB bharne se pehle Telegram me archive + doosra free MongoDB
    MONGODB_URI_2: String(e.MONGODB_URI_2 || "").trim(),    // doosra free Atlas cluster (alag project me) — naye short links wahan
    // v50.3: alag Telegram bot "ASB Links: Short & Earn" — isi service ke andar (token na ho to band)
    LINKS_BOT_TOKEN: String(e.LINKS_BOT_TOKEN || e.TG_BOT_TOKEN || "").trim(),   // v50.4: TG_BOT_TOKEN bhi chalega (Asad ne ASB Links bot ka token wahan daala) — BOT_TOKEN (main bot) kabhi nahi
    LINKS_BOT_USERNAME: String(e.LINKS_BOT_USERNAME || "").trim().replace(/^@/, ""),
    // v50.4: advertiser — users apne ASB Links balance se apna ad visitor page par chalayein (admin approve karta hai)
    ADV_ON: String(e.ADV_ON || "true").toLowerCase() !== "false",
    ADV_CPM_USD: Math.max(0.05, num(e.ADV_CPM_USD, 1)),       // 1000 ad views ka itna $
    ADV_MIN_USD: Math.max(0.1, num(e.ADV_MIN_USD, 1)),        // kam se kam budget
    ANON_LINK_MIN: Math.max(5, num(e.ANON_LINK_MIN, 60)),           // v50.4: bina login link kitne minute chale
    ANON_LINKS_PER_HOUR: Math.max(1, num(e.ANON_LINKS_PER_HOUR, 10)),  // ek IP se ghante me itne
    ADMIN_TG_ID: String(e.ADMIN_TG_ID || "").trim(),                   // v50.4: Asad ka Telegram id — naya user / withdraw ki khabar + admin login code
    MAIN_BOT_USERNAME: String(e.MAIN_BOT_USERNAME || "ASBFreeCodesBot").trim().replace(/^@/, ""),   // visitor page par "ASB bot kholo" button
    LINKS_BOT_POLL: String(e.LINKS_BOT_POLL || "") === "1",
    SHORT_PAGES: Math.max(1, Math.min(6, num(e.SHORT_PAGES, 1))),   // v50.4: Asad — 1 page (captcha + 15 sec + Continue)          // visitor ko itne page (har page par wait + ek ASB feature)
    SHORT_PAGE_WAIT: Math.max(3, num(e.SHORT_PAGE_WAIT, 6)),               // captcha ke baad wale har page par itne second
    MONETAG_MULTITAG: String(e.MONETAG_MULTITAG != null ? e.MONETAG_MULTITAG : "https://quge5.com/88/tag.min.js|326926").trim(),
    MONETAG_SW: String(e.MONETAG_SW != null ? e.MONETAG_SW : "5gvci.com|12554491").trim(),
    TG_BOT_TOKEN: String(e.TG_BOT_TOKEN || e.LINKS_BOT_TOKEN || e.BOT_TOKEN || "").trim(),   // v50.4: ASB Links bot ka hi token chalega (log channel backup)
    TG_LOG_CHANNEL: String(e.TG_LOG_CHANNEL || e.LOG_CHANNEL_ID || "").trim(),
    ARCHIVE_AT_MB: num(e.ARCHIVE_AT_MB, 400),               // free Atlas 512 MB — 400 se upar purane links Telegram me
    ARCHIVE_HARD_MB: num(e.ARCHIVE_HARD_MB, 480),           // har DB itna bhara = naye link band (purane chalte rahenge)
    ARCHIVE_IDLE_DAYS: num(e.ARCHIVE_IDLE_DAYS, 7),         // sirf wo link jo itne din se kisi ne nahi khole
    ARCHIVE_BATCH: num(e.ARCHIVE_BATCH, 20000),             // ek file me itne link
    // v52: koi bahar ki service nahi (email / captcha / link check sab apna)
    LSTAT_DAYS: num(e.LSTAT_DAYS, 35),                               // v52: har link ke roz ke stats itne din (free DB chhota rahe)
    API_CORS_ORIGINS: String(e.API_CORS_ORIGINS || "").trim(),       // API v1 kis website se browser me chale (khaali = sab)
    SHORT_DOMAINS: String(e.SHORT_DOMAINS || "").split(",").map((x) => trimUrl(x.trim())).filter((x) => /^https:\/\/[a-z0-9.-]+$/i.test(x)),   // aur short domain (jaise https://asb.link)
    SHORT_BLOCK_DOMAINS: String(e.SHORT_BLOCK_DOMAINS || "").split(",").map((x) => x.trim().toLowerCase().replace(/^www\./, "")).filter(Boolean),
  };
}
module.exports = { load, originOf };
