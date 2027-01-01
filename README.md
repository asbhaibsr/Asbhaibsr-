<div align="center">

# 🔗 ASB Links · Link Shortener

**Short link banao, har asli visit par kamao — captcha page, API (bots ke liye), naqli click rok, Telegram archive.**

*Link shortener with captcha page, per-visit earnings, a GPLinks-style API for bots, anti-fake-click checks and Telegram archive. Node.js · Express · MongoDB.*

[![Site](https://img.shields.io/badge/Site-up.asbrewards.online-7c5cff)](https://up.asbrewards.online)
[![Owner](https://img.shields.io/badge/Owner-@asbhaibsr-26A5E4?logo=telegram&logoColor=white)](https://t.me/asbhaibsr)
![Node](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/License-All%20rights%20reserved-red)
![Version](https://img.shields.io/badge/Version-0-ffc83d)

</div>

> [!IMPORTANT]
> **© Copyright by - @asbhaibsr · All rights reserved.** Code dekh kar seekh sakte ho aur **idea** le sakte ho — par code, design,
> tasveerein copy / deploy / bechna mana hai ([LICENSE](LICENSE)). Apna code, apna design, apna naam.

> [!TIP]
> **🛒 Apna shortener chahiye?** Likhit license + setup ke liye Telegram par baat karein: **[t.me/asbhaibsr](https://t.me/asbhaibsr)**

# ASB Links + ASB Upload (Node.js + Express + MongoDB)

## v50 · 🔗 ASB Links — link shortener (naya)

- User account banata hai → **Create Link** me koi bhi lamba link daalta hai → short link milta hai: `https://<is-site>/<code>`.
- Link kholne wala: saaf page (ads + ASB ki jaankari) → **captcha code** likhta hai → `SHORT_WAIT_SECONDS` (10 sec) rukta hai → "Link kholo" → asli link.
- Har asli visit par link banane wale ki kamai: `SHORT_PER_1000_USD` (default **$2 / 1000 visits**). Withdraw, ek-phone-ek-free-withdraw, referral — sab purane rule.
- **API (movies bot):** Dashboard → API me key. Format GPLinks jaisa:
  `GET /api?api=KEY&url=https://...` → `{"status":"success","shortenedUrl":"https://<site>/<code>"}` · `&format=text` = sirf link · `&alias=naam` · `&title=...` · `&list=1`.
  Movies bot me: `SHORTLINK_URL=<site domain>`, `SHORTLINK_API=<key>`.
- Ads: Main App ki website ad setting (bot me `/ads`, Main App `/api/webad`) se apne aap. `SHORT_ADS=off` se band.
- Report: link page par 🚩. `SHORT_REPORT_HIDE_AT` (3) alag logon ki report par link band. Admin: `/admin.html` → "🚩 Report hue links".
- Rules page: `/terms`.
- Tez rehne ke liye: page memory me gzip, link 60 sec cache, visits ki ginti memory me aur har 10 sec MongoDB me ek saath.

| Variable | Default | Matlab |
|---|---|---|
| `PUBLIC_URL` | request ka host | short link ka address, jaise `https://up.asbrewards.online` (zaroor daalo) |
| `SHORT_PER_1000_USD` | 2 | 1000 asli visits ki kamai ($) |
| `SHORT_WAIT_SECONDS` | 10 | captcha ke baad intezaar |
| `SHORT_IP_DAILY_CAP` | 30 | ek IP se din me max paid visits (saare links) |
| `SHORT_HOP_DAILY_CAP` | 3000 | ek asli connection se din me max paid visits (header badal kar farming rokne ke liye) |
| `SHORT_API_DAILY` | 5000 | ek account din me max naye link |
| `SHORT_IDLE_DAYS` | 60 | itne din koi visit na ho to link hat jata hai (kamai bachi rehti hai) |
| `SHORT_REPORT_HIDE_AT` | 3 | itni reports par link band |
| `SHORT_BLOCK_DOMAINS` | — | comma list, in domains ke link nahi bante |
| `SHORT_ADS` | on | `off` = link page par ads nahi |
| `AD_CFG_URL` | `MAIN_APP_URL/api/webad` | ads ki setting kahan se aaye |


### v50.1 · naqli click rok + 1 lakh+ links + Telegram archive

- **Naqli click:** visit ka paisa tabhi jab: asli browser (bot / curl / headless / automation nahi, `accept-language` hai), captcha insaan ki speed se (`SHORT_MIN_SOLVE_MS` 1.8 sec se pehle = bot),
  wahi network captcha + link par, ek IP + ek phone (device id) se ek link par 24h me 1, din me `SHORT_IP_DAILY_CAP` / `SHORT_DEV_DAILY_CAP`, link banane wale ka apna network nahi,
  IP ka desh vs phone ka time zone (VPN). v52: apna click-farm check (ek IP se bahut alag logon ke link par visit = paisa nahi) se VPN / server IP. Roke gaye visits "🚫 naqli roke" me dikhte hain.
- **Halka data:** short link document chhota (≈300 byte), lamba URL index me nahi (12 akshar ka hash). Kamai account par seedhi ginti (`sv`) — dashboard poore DB ko nahi padhta.
  Free Atlas me sirf 100 kaam / sec — isliye clicks memory me jama ho kar har 10 sec ek saath likhe jaate hain.
- **Doosra free MongoDB:** `MONGODB_URI_2` = naye Atlas project ka free cluster. Naye short links wahan; paise ka data (accounts, withdraw, daily) pehle wale me.
- **Telegram archive:** `TG_BOT_TOKEN` + `TG_LOG_CHANNEL` (bot wala token aur log channel id). DB `ARCHIVE_AT_MB` (400) se upar: jo link `ARCHIVE_IDLE_DAYS` (7) din se kisi ne nahi khole,
  unki `.jsonl.gz` file channel me, phir DB se hatte hain. Koi purana link khole to file se apne aap wapas. Admin: `/admin.html` → "🗄 Database / Telegram archive".
  Sab DB `ARCHIVE_HARD_MB` (480) se upar = naye link band (purane chalte rahenge).

---

## Purana: ASB Upload (post + 2 min view)

User yahan **photo / chhoti baat** upload karta hai → ek link milta hai:
`https://YOUR-MAIN-APP-URL/?view=<viewId>`.
Jab koi visitor wo link **Main App** me kholta hai, content **locked** rehta hai. Visitor app me **2 minute (120 sec)** rukta hai
(timer tabhi chalta hai jab app khula + screen par ho) → tab content khulta hai aur yahan **1 verified view** ginta hai.
Reward rule: **$5 per 1,000 verified views = $0.005 per view** (`PAYOUT_PER_VIEW_USD`).

```
asb-upload-site/
├─ server.js            ← start file (Koyeb yahi chalata hai)
├─ src/app.js           ← saare API routes (upload, dashboard, viewer verify, report, admin)
├─ src/store.js         ← MongoDB store (+ memory store local test ke liye)
├─ src/security.js      ← signed tokens, rate-limit, image check
├─ src/config.js        ← env variables
├─ public/              ← upload page (index.html, app.js, style.css)
├─ worker/proxy-worker.js ← OPTIONAL Cloudflare Worker (apna domain, Koyeb free par)
├─ test/api.test.js     ← `npm test`
├─ Dockerfile  .env.example  package.json
```

## 1) Environment variables (Koyeb → Service → Environment variables)

| Variable | Zaroori? | Matlab |
|---|---|---|
| `MONGODB_URI` | ✅ | MongoDB Atlas (free M0) ka connection string. Khali = memory store, restart par data ud jayega |
| `MAIN_APP_URL` | ✅ | Aapke Main App ka URL, bina last `/` ke. Link isi se banta hai |
| `APP_SECRET` | ✅ | Lamba random text (32+ akshar). Badloge to purane session/unlock tokens band ho jayenge |
| `ALLOWED_ORIGINS` | optional | Extra origins (comma). `MAIN_APP_URL` apne aap allowed hai. **Sirf ye origins viewer API call kar sakte hain** |
| `ADMIN_KEY` | optional | Post hide karne / IP check ke liye |
| `PAYOUT_PER_VIEW_USD` | optional | default `0.005` |
| `UNLOCK_SECONDS` | optional | default `120` |
| `IP_DAILY_VIEW_CAP` | optional | ek IP se 24h me max verified views (default 25) |
| `REQUIRE_LOGIN_VIEWS` | optional | `true` (default jab `MAIN_APP_URL` ho) = sirf login kiye hue user ka view ginta hai (Main App se "view pass" check). `false` = purana tareeka |
| `USER_DAILY_VIEW_CAP` | optional | ek user (login) 24h me max kitne views de sakta hai (default 200) |
| `PTS_PER_USD` | optional | kamai points me dikhti hai — $1 = itne pts (default 10000 → 1 view = 50 pts) |
| `ALLOW_IMAGE_UPLOAD` | optional | `false` (default) = photo seedha upload nahi, sirf photo ka link (MongoDB bachta hai) |
| `INACTIVE_DAYS` | optional | itne din account / dashboard na khola to us user ke links hat jaate hain (default 21). Kamai account me bachi rehti hai |
| `MIN_WITHDRAW_USD` | optional | kam se kam withdraw (default $5 = 50,000 pts) |
| `STRICT_IP_DEDUPE` | optional | `true` = ek IP se ek post par 24h me 1 hi view |
| `REPORT_HIDE_AT` | optional | itne reports par post auto-hide (default 3) |
| `TRUST_PROXY` | optional | default `1`. Worker/Cloudflare ke peeche ho to `2` |
| `MAX_IMAGE_KB`, `MAX_TEXT_CHARS` | optional | 600 KB, 2000 |
| `PORT` | auto | Koyeb 8000 deta hai |

## 2) Deploy on Koyeb (free) — step by step

1. **GitHub**: naya repo banao (jaise `asb-upload-site`) → is folder ki saari files push karo (`node_modules` aur `.env` nahi jayenge, `.gitignore` me hain).
2. **MongoDB Atlas**: free cluster → Database Access me user banao → Network Access me `0.0.0.0/0` allow → connection string copy karo (`MONGODB_URI`).
3. **Koyeb** → *Create Service* → **GitHub** → repo chuno → Builder: **Dockerfile** → Instance: **Free** → Port **8000** (HTTP) → Health check path **`/health`**.
4. Environment variables daalo (upar table). Deploy dabao. URL milega: `https://xxxx-yourorg.koyeb.app`.
5. Browser me wo URL kholo → upload page dikhna chahiye. Ek test link banao.
6. **Main App (Koyeb/jaha chal raha hai)** me env add karo: `VIEW_API_URL=https://xxxx-yourorg.koyeb.app` → redeploy.
7. Test: banaya hua link kholo → upar timer dikhna chahiye → 2 min baad photo/baat khulni chahiye → Upload Site ke *My links* me Views = 1.

> Koyeb free instance kuch der idle rehne par so jaata hai. Pehli request me 5–30 sec lag sakte hain — Main App me iska retry laga hai
> (3 koshish, har ek 25 sec tak). Isliye pehle visitor ko "⏳" dikhega, phir timer shuru ho jayega.

## 3) Apna domain (jab Koyeb free par domain nahi lagta)

Koyeb free par custom domain add nahi hota. Teen raaste:

1. **Kuch mat karo (sabse aasan):** Upload Site `*.koyeb.app` par rehne do. Share hone wala link to **Main App** ka hota hai (`MAIN_APP_URL/?view=…`), upload site ka domain visitors ko kabhi dikhta hi nahi.
2. **Main App par apna domain:** `MAIN_APP_URL` me apna domain rakho (agar Main App kisi aisi jagah hai jahan domain lagta hai).
3. **Upload Site par bhi apna domain, free:** domain ko Cloudflare (free) me add karo → Workers → `worker/proxy-worker.js` paste karo → Variable `ORIGIN=https://xxxx-yourorg.koyeb.app` → Route `upload.yourdomain.com/*`.
   Koyeb me **`TRUST_PROXY=2`** rakho, phir `GET /api/admin/ip` (header `x-admin-key`) se check karo ki `ip` aapka asli IP dikha raha hai.
   Phir `VIEW_API_URL` ko bhi `https://upload.yourdomain.com` kar do aur `ALLOWED_ORIGINS` me Main App ka origin rehne do.

## 4) Verified view kaise ginta hai (anti-fraud)

- Visitor ka browser ek random `vid` banata hai. Server **apni ghadi** se check karta hai: kam se kam 120 sec guzre ho **aur** ~115 sec "active" beats mile hon (beat har ~15 sec; app background me ho to beat nahi jaata).
- Same `vid` se ek post par sirf **1** view. Same IP se ek post par 24h me 1 (`STRICT_IP_DEDUPE`). Ek IP se 24h me max `IP_DAILY_VIEW_CAP`.
- **v14.4:** view tabhi ginta hai jab dekhne wala ASB me login ho (Telegram / Google / email). Ek user ek post par sirf **1** view — naya phone / naya IP se bhi dobara nahi.
- Uploader ka apna IP (jis network se link banaya) count nahi hota.
- Content (text/photo) `verify` hone se pehle server se bahar jata hi nahi. Photo ka link sirf signed token ke saath khulta hai.
- Reports: unlock kiye hue viewer "Report karo" dabate hain; `REPORT_HIDE_AT` par post hide.

**Dhyan rakho:** 100% fraud-proof kuch nahi hota — script wala insaan 2 minute baitha bhi sakta hai. Isliye dashboard me balance **"estimated"** likha hai
aur final payout aap manually check karke dete ho. Photo ko server par dobara encode nahi karte (EXIF/location browser me canvas se hat jata hai); public launch se pehle
moderation (adult/illegal content) ka plan zaroor rakho — Report + `ADMIN_KEY` hide isi ke liye hain.

## 5) API (short)

| Route | Kaun | Kaam |
|---|---|---|
| `POST /api/posts` | uploader | `{title,text,image(dataURL),agree:true}` → `{viewId,link,ownerId}` |
| `GET /api/me/posts` (header `X-Owner-Id`) | uploader | links + views + estimated balance |
| `GET /api/public/posts/:id` | main app | sirf metadata (title, need) — content locked |
| `POST …/start` `{vid}` → `{token}` | main app | session shuru / resume |
| `POST …/beat` `{token}` | main app | active time (15 sec) |
| `POST …/verify` `{token}` | main app | 120 sec baad content + 1 verified view |
| `GET …/media?u=<unlock>` | main app | photo |
| `POST …/report` `{unlock}` | main app | report |
| `POST /api/admin/posts/:id/hide` (`x-admin-key`) | admin | hide |

## 6) Local run
```bash
npm install
cp .env.example .env     # (ya export karke) MAIN_APP_URL=http://localhost:8000
node server.js           # http://localhost:8000
npm test
```

## 4) v2: Creator website (ZioBox jaisa) — account, dashboard, withdraw

- **Website**: landing page + login / account (email + password). Login ke baad: Dashboard (aaj ki kamai, andaza, kul views, kamai, referral, mahine ka graph + table), My Posts, Upload, Withdraw, Referrals, Settings, Support.
- **Purane links**: jis phone / browser se pehle links banaye the, usi se login karo — purane links apne aap account me jud jaate hain.
- **Views**: Main App me link khulne par dekhne wala pehle app me **ek kaam** karta hai (spin / task / entry / puzzle / creator post), phir 2 min timer — tab 1 view.
- **Withdraw**: user Settings me UPI / Paytm / PayPal / Bank / USDT ID daalta hai, phir request. Aap `https://<upload-site>/admin.html` kholo, `ADMIN_KEY` daalo → Approve / Paid (complete) / Cancel / Return.

| Naye variables | Default | Matlab |
|---|---|---|
| `MIN_WITHDRAW_USD` | `2` | isse kam withdraw nahi |
| `REF_PCT` | `5` | referral: dost ki kamai ka itna % (alag se) |
| `SUPPORT_URL` | bot link | Support page ka Telegram link |
| `ADMIN_KEY` | — | **zaroori** — payouts page ke liye lamba random text |

## v50.3 — ASB Links Telegram bot, naya look, kai page wala flow, Monetag multitag

**ASB Links: Short & Earn bot (isi service ke andar, alag Koyeb service nahi)**
1. BotFather me naya bot banao (naam `ASB Links: Short & Earn`, username jaise `ASBLinksBot`), token copy karo.
2. Upload site ki Koyeb service me env daalo: `LINKS_BOT_TOKEN = <token>`. `PUBLIC_URL` (https) pehle se set hona chahiye — bot webhook se chalta hai, Koyeb so jaye to bhi Telegram use jaga deta hai.
3. Redeploy. Logs me `[linksbot] @username webhook` dikhega. Commands (start, short, stats, balance, withdraw, api, refer, login, settings, help) bot khud set karta hai.
- Optional: `LINKS_BOT_POLL=1` (webhook ki jagah polling — sirf jab PUBLIC_URL na ho).
- Bot me: link bhejo → short link · ek message me kai link → sab short (max 50) · channel post forward → saare link short wala text · `/short link | title` · `/stats` · `/balance` · `/setpay upi id@upi` · `/withdraw 5` (website wale hi rules) · `/api` · `/refer` (bot + website link) · `/login` (website dashboard bina password, 10 min) · `/connect API_KEY` (purana website account jodo) · `/settings` (title wale links Mini App list me).
- Wahi DB, wahi balance, wahi withdraw. Bot ke links `via: "bot"`.

**Visitor flow (captcha / ads pages)**: page 1 captcha, phir `SHORT_PAGES` (default 3) tak page, har page par `SHORT_PAGE_WAIT` (default 6) sec + ASB bot / Mini App ka ek feature. Server kul intezaar (`(SHORT_PAGES-1) × SHORT_PAGE_WAIT`) khud check karta hai. `SHORT_PAGES=1` = purana 1 page flow (`SHORT_WAIT_SECONDS`).
- Monetag multitag: `MONETAG_MULTITAG` (default `https://quge5.com/88/tag.min.js|326926`) — ye ho to Main App ke ad tag in pages par nahi lagte (direct-link card rehta hai). Khali karo = Main App ke tag.
- Push service worker `/sw.js`: `MONETAG_SW` (default `5gvci.com|12554491`). Khali = /sw.js 404.
- `MAIN_BOT_USERNAME` (default ASBFreeCodesBot) — feature pages ka "ASB bot kholo" button.

**Website**: naya hero (chalti roshni), kamai calculator, "3 tareeke" (website / bot / API). API Settings page alag: key chhupi/dikhao, API on/off, naye API link list me default, aaj ka istemal, test tool, Movies bot / Python / JS / PHP examples, bot `/connect`.
- Short links ab 21-din wale account purge se nahi hat-te — sirf `SHORT_IDLE_DAYS` (60) tak koi visit na ho tab.

## v50.4 — professional look, bina login link, publisher, advertiser, pakka admin

**Token (ek hi bot):** ASB Links bot ka token `TG_BOT_TOKEN` me ho to bhi chalega — wahi bot ASB Links bot bhi chalata hai aur log channel me backup bhi bhejta hai. `LINKS_BOT_TOKEN` daalo to wo pehle chalega. Main ASB bot (`BOT_TOKEN`) ka token kabhi ASB Links bot nahi banta; galti se aa jaye to bot band rehta hai (main bot safe).
**Khabar Asad ko:** `ADMIN_TG_ID` = apna Telegram id (bot me `/myid` bhejo). Naya user (website / bot) aur har withdraw request bot se aati hai. ADMIN_TG_ID na ho to `TG_LOG_CHANNEL` me.
**Admin panel:** `/admin.html` ab band. Naya address `/cp-…` (ADMIN_KEY se banta hai; ya `ADMIN_PATH`). Bot me `/admin` bhejo (sirf ADMIN_TG_ID se) — address mil jayega; Koyeb logs me bhi `[admin] panel:` line. Login = ADMIN_KEY + Telegram par 6 ank ka code (ADMIN_TG_ID ho tab). 8 ghante session, browser se juda. Ek IP se 5 galat = 30 min band; ghante me 50 galat = 1 ghanta login band. ADMIN_KEY kam se kam 16 akshar ka rakho.
**Visitor:** default ab 1 page — captcha, `SHORT_WAIT_SECONDS` (15) sec, Continue. Monetag sirf visitor page par.
**Bina login link:** home page par link daalo → `ANON_LINK_MIN` (60) minute chalta hai, kamai kisi ki nahi. Ek IP se ghante me `ANON_LINKS_PER_HOUR` (10).
**Publisher:** `/fp.js` (Full Page Script) + `/st?api=KEY&url=…` quick link. Code API Settings page par.
**Advertiser:** Dashboard → Advertise. Balance se budget (`ADV_CPM_USD` 1 per 1000 views, `ADV_MIN_USD` 1). Admin panel me "User ads" se approve. Admin free ad bhi bana sakta hai. `ADV_ON=false` = band.
**Photos:** public/img/ln_slide1-3, ln_login, ln_logo, ln_pub, ln_adv (.webp, chhote kiye hue).

## v51 — ASB Links blueprint (poora)
Copyright by - @asbhaibsr

**Website:** naya My Links (search, folder, date filter, sort, ⭐, QR, alias / title / folder / password / expiry badlo, band / chalu, delete, kai link ek saath, CSV), har link ka stats page (desh, device, kahan se aaye, roz ka graph, CSV), Statistics, Earnings (roz ki kamai, balance sudhaar, withdraw history), Profile & Security (2-step login QR, login history, sab device se logout, email verify, Telegram jodo / hatao, bhasha, khabar settings, short domain), Support tickets, naya API page (key sirf banate waqt dikhti hai), light / dark theme, Hinglish / English, password bhool gaye / reset. Naye page: /help /contact /privacy /disclaimer /report /about /blog /status + 404. Home par features, dashboard / analytics jhalak, security, 4-column footer, admin ka site editor (naam, rang, heading, logo, banner, announcement). Visitor page par "Before You Continue!" ad chetavani, password wale link, band link ka message.

**Security:** Argon2id password (purane scrypt login par apne aap badalte hain), 2-step login (TOTP), 8 galat password = 15 min taala + Telegram alert, naye browser ka alert, sab device se logout, password reset (ek baar chalne wala link), email verify (withdraw se pehle, email chalu ho tab), CSRF (dusri website se likhna mana), API key hash (sha256), scopes, 60 / min limit, Idempotency-Key, istemal log, /api/v1, CORS list, blocked / allowed domains, IP wale link band, Safe Browsing (key ho tab), Turnstile (key ho tab), maintenance mode, admin roles (owner / super / mod / support / finance), staff login Telegram id + code se, audit log, roz Telegram backup, error alert.

**Bot:** kai bot (admin panel → Bots, token DB me encrypted), webhook / health / rate limit / retry / duplicate rok. User: /account /balance /stats /links /toplinks /history /withdraw /setpay /referral /api /support (photo bhi) /ticket /language /settings /website /privacy /login /link CODE /disconnect /help. Khabar: naya referral, milestone (100 / 1000 / 10000 / 1 lakh), roz raat 9 baje ka hisaab, Sunday report, withdraw status, login alert, broadcast. Admin (ADMIN_TG_ID + staff): /admin /sstats /users /user /search /ban /unban /alinks /link /disable /enable /withdrawals /approve /paid /reject /adjust /broadcast /tickets /reply /close /maintenance /logs /health /backup /staff /bots — zaroori kaam par "Haan" button.

## v56 — visitor page ka naya kram, API key dikhao, Kaise use karein
- Visitor: pehle "Before You Continue" popup -> "Link taiyaar hai" (1 Continue · 2 Captcha · 3 Get Link) -> captcha -> intezaar -> link.
- API key ab taala-band (AES-256-GCM, chaabi APP_SECRET se) bhi rakhi jaati hai: API page / bot /api / Mini App me "Dikhao" + "Copy". Purani (sirf hash wali) key dikh nahi sakti — nayi banao. APP_SECRET badla to purani key dikhna band (key chalti rahegi).
- Copy button: phone / Telegram browser ke liye pakka tareeka (clipboard -> purana tareeka -> haath se).
- /guide: "Kaise use karein" (users, kamai, API key, publisher, advertiser, bot, suraksha, admin).

## v55 — LICENSE, copy pakdo, domain fallback, ASB parivaar
- LICENSE (All rights reserved) + har code file par "Copyright by - @asbhaibsr". Startup jaanch (src/guard.js): notice / naam badla = site aur bot chalte hain par har user asli ASB Links par. Asad ke apne address par kabhi nahi. ASB_LICENSE_CODE se band.
- Domain band (src/domain.js): 30 min baad PUBLIC_URL -> Koyeb (KOYEB_PUBLIC_DOMAIN), bot webhook bhi; MAIN_APP_URL -> MAIN_APP_FALLBACK. Wapas aaye to wapas.
- EDGE_SECRET: Cloudflare Worker ka secret header (x-asb-edge) — tabhi Worker wala visitor IP maana jaata hai.
- GOOGLE_CLIENT_ID (v59): "Google se login" — main site (asbrewards.online) wala hi Google client. Google Console me us client ke "Authorized JavaScript origins" me ASB Links ka address jodo. Secret ki zaroorat nahi. (GOOGLE_CLIENT_SECRET bhi do to purana redirect tareeka bhi chalta hai: redirect URI = PUBLIC_URL + /api/auth/google/cb.) Khaali = Google button nahi.
- SEO_HOSTS (v60, optional): Google me index hone wala domain (default up.asbrewards.online). Koyeb address par robots "Disallow" + noindex.
- /api/family + public/fam.js: neeche ASB parivaar ke link.

## v54 — asli IP + security
- Visitor IP: X-Forwarded-For ka aakhri hop (Koyeb ka pakka), Cloudflare Worker ho to uske pehle wala (src/security.js pickIp). Naqli header se rate limit / click limit nahi bachti. TRUST_PROXY ab IP ke liye nahi chahiye.
- Bot webhook ka secret timing-safe check.

## v53 — ASB Rewards Mini App / website me ASB Links + bot ka About apne aap
- Bot deploy hote hi apni commands list, About (short description) aur Description khud set karta hai — BotFather me kuch nahi karna.
- Mini App / main website (MAIN_APP_URL) ke user `/api/auth/mainpass` se login hote hain: main app 2 minute ka ek-baar wala pass deta hai, yeh server use MAIN_APP_URL/api/links/check se puchhta hai. Telegram user = wahi account jo ASB Links bot me hai (Telegram id se). Token 12 ghante.
- CORS sirf MAIN_APP_URL (ALLOWED_ORIGINS) ke liye, Authorization header ke saath. Dusri site se likhna mana.
- Purani "sabke links" list (/api/public/links) hata di.

## v52 — sab apna, koi bahar ki service nahi, 1 lakh users
- Email service hata di: password reset sirf ASB Links Telegram bot par (website "Password bhool gaye?" ya bot me /reset). Login alert, withdraw status, tickets sab bot se.
- Bahar ka captcha aur link-check hata diya: apna captcha, apna khatarnaak-link check (khatarnaak file, phishing jaisa naam, ajeeb host), 3 link report se band = domain apne aap block. Bahar ki VPN-check service ki jagah apna click-farm check (`SHORT_IP_OWNER_CAP`, default 12).
- Website par kisi doosri site / brand ka naam nahi (test isko check karta hai). Payment ke naam (UPI waghera) withdraw settings me hi hain, aur share button WhatsApp / Telegram kholte hain.
- Apni banayi aawaz (WebAudio, koi sound file nahi) — Profile me band kar sakte ho.
- 1 lakh users: account ka roz ka jod (astat) alag, stats aggregation se (pehle 5000 par ruk jaata tha), broadcast / backup ek-ek account padhte hain (pehle 1000 par ruk jaate the), landing stats 2 min cache, gzip compression, link stats `LSTAT_DAYS` (35 din), DB 400 MB par purane link-stats apne aap saaf.
