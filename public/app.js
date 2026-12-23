/* ASB Upload — website + creator dashboard (sirf vanilla JS, koi bahar ki file nahi) */
(function () {
  "use strict";
  var TOK = "asb_up_tok", OWNER_KEY = "asb_owner_id", REF_KEY = "asb_up_ref";
  var app = document.getElementById("app"), ME = null, CFG = null, PAGE = "dash";
  /* ---------- helpers ---------- */
  /* v2: 3D icons (public/img) */
  var ICONS = { "👁": "up_views", "💵": "up_cash", "💸": "up_cash", "👥": "up_user", "⚡": "up_rocket", "📊": "up_chart", "🛡": "up_lock", "📱": "up_image",
    "🔗": "up_link", "☁": "up_cloud", "🎞": "up_video", "◔": "up_chart", "⚙": "up_gear", "👛": "up_wallet", "🗑": "up_trash", "✅": "up_done" };
  function ic(e, cls) { var n = ICONS[e]; if (!n) return document.createTextNode(e); var i = new Image(); i.src = "/img/" + n + ".webp"; i.alt = ""; i.className = "i3d" + (cls ? " " + cls : ""); return i; }
  function h(tag, a) {
    var e = document.createElement(tag), i, k;
    if (a) for (k in a) { if (k === "class") e.className = a[k]; else if (k === "on") { for (var ev in a.on) e.addEventListener(ev, a.on[ev]); } else if (k === "text") e.textContent = a[k]; else if (a[k] != null && a[k] !== false) e.setAttribute(k, a[k] === true ? "" : a[k]); }
    for (i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); }
  function tok() { try { return localStorage.getItem(TOK) || ""; } catch (e) { return ""; } }
  function setTok(v) { try { if (v) localStorage.setItem(TOK, v); else localStorage.removeItem(TOK); } catch (e) {} }
  function owner() { try { return localStorage.getItem(OWNER_KEY) || ""; } catch (e) { return ""; } }
  /* v49: phone / browser ki pehchan — localStorage + cookie (ek mit jaye to doosre se wapas). Ek phone = ek free withdraw */
  function devId() {
    var v = "", re = /^[a-f0-9]{24}$/;
    try { v = localStorage.getItem("asb_dev") || ""; } catch (e) {}
    if (!re.test(v)) { var m = (document.cookie || "").match(/(?:^|;\s*)asb_dev=([a-f0-9]{24})/); v = m ? m[1] : ""; }
    if (!re.test(v)) { var a = new Uint8Array(12); crypto.getRandomValues(a); v = ""; for (var i = 0; i < a.length; i++) v += ("0" + a[i].toString(16)).slice(-2); }
    try { localStorage.setItem("asb_dev", v); } catch (e) {}
    try { document.cookie = "asb_dev=" + v + "; Max-Age=315360000; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : ""); } catch (e) {}
    return v;
  }
  var DEV = devId();
  function api(method, path, body) {
    var hd = { "Content-Type": "application/json", "X-Dev": DEV }, t = tok(), o = owner();
    if (t) hd.Authorization = "Bearer " + t; if (o) hd["X-Owner-Id"] = o;
    return fetch(path, { method: method, headers: hd, body: body ? JSON.stringify(body) : undefined, cache: "no-store" })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "server" }; }).then(function (j) { j._st = r.status; if (r.status === 401 && t && path.indexOf("/api/me") === 0) { setTok(""); ME = null; route(); } return j; }); })
      .catch(function () { return { ok: false, error: "network" }; });
  }
  var toastT = 0;
  function toast(m) { var t = document.getElementById("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("on"); }, 2600); }
  /* v15: kamai points me — 1 view = 50 pts, 10,000 pts = $1 (withdraw $ me hota hai) */
  var PPU = 10000;
  function usd(v) { v = Number(v || 0); return num(Math.round(v * PPU)) + " pts"; }
  function dol(v, d) { v = Number(v || 0); return "$" + v.toFixed(d == null ? 2 : d); }
  function num(v) { try { return Number(v || 0).toLocaleString("en-IN"); } catch (e) { return String(v || 0); } }
  function copy(txt, msg) { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast(msg || "Copy ho gaya ✅"); }, function () { window.prompt("Copy karo:", txt); }); }
  /* v3: share = WhatsApp / Telegram / Copy — ek tap me (jitna zyada share, utne views) */
  function share(txt, url) {
    var msg = txt + " " + url, old = document.querySelector(".shs3"); if (old) old.remove();
    var close = function () { bg.remove(); };
    var bg = h("div", { class: "shs3", on: { click: function (e) { if (e.target === bg) close(); } } });
    var box = h("div", { class: "shs3b" }, h("b", null, "📤 Kahan share karein?"), h("small", null, "Jitne zyada log dekhenge, utni zyada kamai 💸"),
      h("a", { class: "btn full wa", href: "https://wa.me/?text=" + encodeURIComponent(msg), target: "_blank", rel: "noopener" }, "🟢 WhatsApp"),
      h("a", { class: "btn full tg", href: "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(txt), target: "_blank", rel: "noopener" }, "✈️ Telegram"),
      h("button", { class: "btn full ghost", on: { click: function () { copy(msg); close(); } } }, "📋 Copy (Instagram / YouTube bio ke liye)"),
      navigator.share ? h("button", { class: "btn full ghost", on: { click: function () { navigator.share({ text: txt, url: url }).catch(function () {}); close(); } } }, "➕ Aur apps") : null,
      h("p", { class: "mu sm" }, "💡 Tip: Status / group me photo ke saath link daalo — log zyada kholte hain."));
    bg.appendChild(box); document.body.appendChild(bg);
  }
  var ERR = { bad_email: "Sahi email daalo", weak_password: "Password kam se kam 6 akshar", email_taken: "Is email se account pehle se hai — Login karo", wrong_login: "Email ya password galat hai",
    agree_required: "Rules maanne honge", network: "Internet check karo", server: "Server me dikkat — thodi der baad try karo", too_many_requests: "Bahut zyada try — thodi der ruko",
    set_payment: "Pehle Withdrawal Settings me payment method daalo", below_min: "Itne kam par withdraw nahi hota", low_balance: "Itna balance nahi hai", too_many_pending: "Pehle wali 2 request abhi pending hain",
    bad_pay_id: "Payment ID sahi daalo", bad_method: "Method chuno", wrong_password: "Purana password galat hai", banned: "Account band hai — support se baat karo", login_required: "Pehle login karo",
    image_too_big: "Photo bahut badi hai", bad_image: "Sirf JPG / PNG / WEBP photo", empty: "Kuch likho ya link daalo", bad_link: "Link sahi nahi — https:// se shuru karo",
    phone_lock: "Is phone se pehle doosre account ka withdraw ho chuka hai", bad_utr: "UTR sahi daalo (12 ank)", utr_used: "Ye UTR pehle hi use ho chuka hai",
    unlock_pending: "Aapki request pehle se check ho rahi hai", not_locked: "Withdraw pehle se khula hai",
    bad_photo_link: "Photo link https:// wala hona chahiye", bad_url: "Link sahi nahi — poora https:// wala link daalo (apni hi site ka short link nahi)", bad_alias: "Naam 6–32 akshar: sirf A-Z, 0-9, - aur _",
    alias_taken: "Ye naam pehle se kisi ka hai — doosra naam rakho", daily_limit: "Aaj ke link ki limit poori — kal phir banao", storage_full: "Server abhi bhara hai — thodi der baad try karo", photo_link_only: "Photo seedha upload nahi hoti — photo ka link daalo", text_too_long: "Text bahut lamba hai", bad_amount: "Amount sahi daalo" };
  function em(r) { return ERR[r && r.error] || (r && r.error) || "Kuch gadbad hui"; }
  try { var rf = new URLSearchParams(location.search).get("ref"); if (rf && /^[A-Za-z0-9_-]{6,32}$/.test(rf)) localStorage.setItem(REF_KEY, rf); } catch (e) {}

  /* ---------- router ---------- */
  function route() {
    var hs = (location.hash || "").replace(/^#\/?/, "");
    /* v50.3: Telegram bot ke /login button se — bina password */
    if (hs.indexOf("tg/") === 0) {
      var tt = hs.slice(3); app.textContent = ""; app.appendChild(h("p", { class: "empty" }, "⏳ Telegram se login ho raha hai…"));
      return api("POST", "/api/auth/tglink", { t: tt }).then(function (r) {
        if (r && r.ok && r.token) { setTok(r.token); ME = null; toast("✅ Telegram se login ho gaya"); history.replaceState(null, "", location.pathname + "#/dash"); route(); }
        else { history.replaceState(null, "", location.pathname + "#/login"); route(); toast("⏳ Login link purana ho gaya — bot me /login dobara bhejo"); }
      });
    }
    if (!tok()) { if (hs === "login" || hs === "signup") return authPage(hs); return landing(); }
    if (!ME) { app.textContent = ""; app.appendChild(h("p", { class: "empty" }, "⏳ Loading…")); return api("GET", "/api/me").then(function (r) { if (r && r.ok) { ME = r.me; CFG = r.cfg; if (CFG && CFG.ptsPerUsd) PPU = CFG.ptsPerUsd; ME.money = r.money; route(); } else if (!tok()) route(); else { app.textContent = ""; app.appendChild(h("p", { class: "empty" }, "📶 " + em(r) + " — ", h("button", { class: "btn sm", on: { click: route } }, "Dobara"))); } }); }
    if (hs === "upload") hs = "create";       /* v50: purana Upload = ab Create Link */
    PAGE = ["dash", "posts", "create", "api", "withdraw", "ref", "settings", "support"].indexOf(hs) >= 0 ? hs : "dash";
    shell();
  }
  window.addEventListener("hashchange", route);

  /* ---------- landing ---------- */
  function landing() {
    app.textContent = "";
    var dr = h("div", { class: "drawer" }), pane = h("div", { class: "pane" }); dr.appendChild(pane);
    dr.addEventListener("click", function (e) { if (e.target === dr) dr.classList.remove("on"); });
    add(pane, [h("div", { class: "logo" }, h("i", null, "▶"), h("b", null, "ASB Links")), h("p", { class: "mu sm" }, "Link banao. Share karo. Kamao."),
      linkBtn("🏠 Home", function () { dr.classList.remove("on"); scrollTo(0, 0); }), linkBtn("💰 Kaise kamate hain", function () { dr.classList.remove("on"); go("#feat"); }),
      linkBtn("🤖 Bot / API", function () { dr.classList.remove("on"); go("#ways"); }), linkBtn("🧮 Kamai calculator", function () { dr.classList.remove("on"); go("#calc"); }),
      linkBtn("❓ FAQ", function () { dr.classList.remove("on"); go("#faq"); }), linkBtn("🔐 Login", function () { location.hash = "#/login"; }), linkBtn("✨ Account banao", function () { location.hash = "#/signup"; }),
      linkBtn("⬅ ASB Rewards par wapas", backMain)]);
    var nav = h("header", { class: "nav" }, h("button", { class: "icb", "aria-label": "Menu", on: { click: function () { dr.classList.add("on"); } } }, "☰"),
      h("a", { class: "logo", href: "#/" }, h("i", null, "▶"), h("b", null, "ASB Links")), h("span", { class: "sp" }),
      h("button", { class: "icb round", "aria-label": "Login", on: { click: function () { location.hash = "#/login"; } } }, "👤"));
    var n1 = h("b", null, "—"), n2 = h("b", null, "—"), n3 = h("b", null, "—"), rateTxt = h("b", null, "20 pts"), rateTxt2 = h("span", null, "$2");
    var hero = h("section", { class: "hero", id: "main" },
      h("span", { class: "pill" }, "🔗 CREATE LINK · EARN MONEY"),
      h("h1", null, h("span", { class: "p" }, "Link chhota karo, "), h("br"), "har visit par ", h("span", { class: "p" }, "kamao.")),
      h("p", { class: "lead" }, "Koi bhi lamba link daalo, short link lo aur share karo — ", h("b", null, "har asli visit par ", rateTxt), ". 1,000 visits = ", h("b", null, rateTxt2), ". Website se ya API se (movies bot ke liye bhi). Roz ke stats, referral bonus aur 24–48 ghante me payout."),
      h("div", { class: "cta" }, h("a", { class: "btn", href: "#/signup" }, "Free account banao →")),
      (function () { var w = h("div", { class: "heroimg" }), im = new Image(); im.src = "/img/up_hero2.webp?v=1"; im.onerror = function () { im.onerror = null; im.src = "/img/up_hero.webp"; }; im.alt = "Upload karo, share karo, kamao"; w.appendChild(im); return w; })(),
      h("div", { class: "nums" }, h("div", null, n1, h("small", null, "TOTAL VISITS")), h("div", null, n2, h("small", null, "TOTAL LINKS")), h("div", null, n3, h("small", null, "CREATORS"))),
      h("div", { class: "steps3" }, [["up2_upload", "1. Link daalo", "Koi bhi https link — 10 sec"], ["up2_share", "2. Share karo", "WhatsApp, Insta, Telegram, bot"], ["up2_earn", "3. Visit = kamai", "Har asli visit par pts"]].map(function (x) {
        var im = new Image(); im.src = "/img/" + x[0] + ".webp?v=1"; im.alt = ""; im.loading = "lazy"; return h("div", { class: "st3" }, im, h("b", null, x[1]), h("small", null, x[2])); })),
      h("div", { class: "how" }, h("b", null, "Kaise kaam karta hai?"), h("ol", null,
        h("li", null, "Account banao aur apna lamba link daalo — ek short link milega. Bot ke liye API key bhi milti hai."),
        h("li", null, "Short link WhatsApp, Instagram, Telegram ya apne bot me lagao."),
        h("li", null, "Kholne wala ek chhota code (captcha) likhta hai, kuch second rukta hai aur aapka link khulta hai — tab 1 asli visit ginta hai."),
        h("li", null, "Kamai dashboard me points me dikhti hai. ", h("span", { "data-min": "1" }, "$5"), " (50,000 pts) hote hi withdraw karo — UPI, Paytm, PayPal, Bank."),
        h("li", null, "⚠️ Kisi link par lambe samay tak (60 din) ek bhi visit na ho to wo link hat jaata hai — kamai account me bachi rehti hai."))));
    /* v50.3: hero ke peeche chalti rangeen roshni + udte emoji */
    hero.insertBefore(h("div", { class: "aur", "aria-hidden": "true" }, h("i"), h("i"), h("i"), h("span", { class: "fe f1" }, "💸"), h("span", { class: "fe f2" }, "🔗"), h("span", { class: "fe f3" }, "🚀"), h("span", { class: "fe f4" }, "💰")), hero.firstChild);
    /* v50.3: kamai calculator */
    var cv = h("input", { type: "range", min: "100", max: "20000", step: "100", value: "1000", class: "rng", "aria-label": "Roz ke visits" });
    var cvN = h("b", null, "1,000"), cD = h("b", null, "—"), cM = h("b", null, "—"), cMd = h("small", null, ""), RATE = 2;
    function calc() { var v = +cv.value, d = v * RATE / 1000; cvN.textContent = num(v); cD.textContent = usd(d); cM.textContent = usd(d * 30); cMd.textContent = "≈ " + dol(d * 30) + " / mahina"; }
    cv.addEventListener("input", calc); calc();
    var calcSec = h("section", { class: "sec", id: "calc" }, h("p", { class: "kick" }, "Kamai calculator"), h("h2", null, "Kitna kama sakte ho?"), h("p", { class: "sub" }, "Slider khiskao — roz kitne log aapke links kholte hain?"),
      h("div", { class: "calc" }, h("div", { class: "cv" }, h("span", null, "Roz ke visits"), cvN), cv,
        h("div", { class: "cres" }, h("div", null, h("small", null, "ROZ"), cD), h("div", { class: "big" }, h("small", null, "MAHINA (30 din)"), cM, cMd)),
        h("p", { class: "mu sm" }, "Sirf asli visits ginte hain. Referral bonus is ke upar alag se.")));
    /* v50.3: link banane ke 3 tareeke — website, Telegram bot, API */
    var botA = h("a", { class: "btn sm tgb", href: "#/signup" }, "🤖 Bot kholo");
    var ways = h("section", { class: "sec", id: "ways" }, h("p", { class: "kick" }, "3 tareeke"), h("h2", null, "Jahan chaaho wahan se link banao"), h("p", { class: "sub" }, "Website, Telegram bot ya API — kamai ek hi account me."),
      h("div", { class: "ways" },
        h("div", { class: "wy w1" }, h("i", null, "🌐"), h("b", null, "Website"), h("p", null, "Link paste karo, naam rakho, short link lo. Saare stats aur withdraw yahin."), h("a", { class: "btn sm", href: "#/signup" }, "Account banao")),
        h("div", { class: "wy w2" }, h("i", null, "🤖"), h("b", null, "Telegram bot"), h("p", null, "Bot ko link bhejo — turant short. Kai link ek saath, channel post forward karo, /stats, /withdraw."), botA),
        h("div", { class: "wy w3" }, h("i", null, "🔑"), h("b", null, "API"), h("p", null, "Movies / file bot me SHORTLINK_URL + API key daalo — har link apne aap short. GPLinks jaisa format."), h("a", { class: "btn sm ghost", href: "#/signup" }, "API key lo"))));
    fetch("/api/bot").then(function (r) { return r.json(); }).then(function (b) { if (b && b.username) { botA.href = "https://t.me/" + b.username; botA.target = "_blank"; botA.rel = "noopener"; botA.textContent = "🤖 @" + b.username; } else botA.textContent = "🤖 Jald aa raha hai"; }).catch(function () {});
    var feats = [["👁", "Asli visits", "Sirf asli log ginte hain — captcha code + thoda intezaar. Ek network se ek link par din me 1 visit, fake clicks nahi."],
      ["💵", "Har view par kamai", null], ["👥", "Referral bonus", null], ["⚡", "Payout 24–48 ghante", "UPI, Paytm, PayPal, Bank (IMPS) ya USDT. Request bhejo, team check karke bhejti hai."],
      ["📊", "Poore stats", "Roz ke views, kamai, mahine ka graph — sab India time me."], ["🛡", "Saaf content", "18+, betting, loan, fraud wali post report hone par hat jaati hai."],
      ["📱", "Mobile pe aasan", "Link copy karo, paste karo — 10 second ka kaam."], ["🔗", "API bhi", "Movies / file bot me API key lagao — har link apne aap short (GPLinks jaisa format)."]];
    var fgrid = h("div", { class: "feat" });
    var fRate = h("p", null, "Har asli visit par pts · 1,000 visits = $2."), fRef = h("p", null, "Dost ko link do — uski kamai ka 5% aapko alag se (dost ka kuch nahi katta).");
    feats.forEach(function (f, i) { fgrid.appendChild(h("div", { class: "fc" }, h("i", null, ic(f[0])), h("b", null, f[1]), i === 1 ? fRate : i === 2 ? fRef : h("p", null, f[2]))); });
    var faq = [["ASB Links kya hai?", "Ye ASB Rewards ka link shortener hai. Aap lamba link daalte ho, short link milta hai, aur jitne asli log use kholte hain, utni kamai."],
      ["Visit kab ginta hai?", "Kholne wala ek chhota code (captcha) likhta hai, kuch second rukta hai aur 'Link kholo' dabata hai — tab 1 visit. Ek network (IP) se ek link par 24 ghante me sirf 1 visit."],
      ["Movies bot me kaise lagayein?", "Dashboard → API me aapki key hai. Bot me SHORTLINK_URL = is site ka address aur SHORTLINK_API = aapki key daalo. Format GPLinks jaisa hai."],
      ["Kaunse link mana hain?", "Chori ki movie / gaana / app (copyright), 18+, scam, virus. Aise link report hote hi band ho jaate hain. Poore rules: /terms"],
      ["Payout kitni der me?", "Withdraw request ke 24–48 ghante me. Pehle Settings me UPI / Paytm / PayPal / Bank ID daalo."],
      ["Kam se kam kitna withdraw?", null],
      ["Kya mana hai?", "18+, nafrat, betting / satta, loan app, fraud, kisi aur ki copy. Aisi post hat jaati hai aur account band ho sakta hai."],
      ["Purane links (bina account ke) ka kya?", "Isi phone / browser se login karo — purane saare links apne aap aapke account me aa jaate hain."]];
    var fq = h("div", { class: "faq" }), minP = h("p", null, "Abhi $5 (50,000 pts). Balance itna hote hi Withdraw page se request bhejo.");
    faq.forEach(function (q) { fq.appendChild(h("details", null, h("summary", null, q[0]), q[1] ? h("p", null, q[1]) : minP)); });
    add(app, [nav, dr, hero, ways, calcSec,
      h("section", { class: "sec", id: "feat" }, h("p", { class: "kick" }, "Kyun ASB Links"), h("h2", null, "Hamari khoobiyan"), h("p", { class: "sub" }, "Link, share aur kamai — sab ek jagah."), fgrid),
      h("section", { class: "sec", id: "faq" }, h("h2", null, "Zaroori sawaal"), h("p", { class: "sub" }, "ASB Links ke baare me"), fq),
      h("div", { class: "band" }, h("h2", null, "Kamai shuru karein?"), h("p", null, "Account banao — 1 minute. Pehla short link aaj hi share karo."), h("a", { class: "btn", href: "#/signup" }, "Account banao →")),
      h("footer", { class: "foot" }, h("div", { class: "logo" }, h("i", null, "▶"), h("b", null, "ASB Links")), h("div", null, "Link banao. Share karo. Kamao."),
        h("nav", null, h("a", { href: "#/login" }, "Login"), h("a", { href: "#/signup" }, "Account banao"), h("a", { href: "#faq" }, "FAQ"), h("a", { href: "/terms" }, "Terms"), h("a", { href: MAIN_SITE }, "⬅ ASB Rewards")),
        h("small", null, "© " + new Date().getFullYear() + " ASB Rewards · ASB Upload"))]);
    fetch("/api/stats").then(function (r) { return r.json(); }).then(function (s) {
      if (!s || !s.ok) return; n1.textContent = num(s.views) + "+"; n2.textContent = num(s.links != null ? s.links : s.posts) + "+"; n3.textContent = num(s.creators) + "+";
      if (s.ptsPerUsd) PPU = s.ptsPerUsd; var pv = Math.round(s.per1000Usd / 1000 * PPU);
      var s1 = s.short1000Usd != null ? s.short1000Usd : s.per1000Usd, sv = s1 / 1000 * PPU, svT = sv >= 1 ? num(Math.round(sv)) : String(Math.round(sv * 10) / 10);
      RATE = +s1 || 2; calc(); rateTxt.textContent = svT + " pts"; rateTxt2.textContent = "$" + s1; fRate.textContent = "Har asli visit par " + svT + " pts · 1,000 visits = " + num(Math.round(sv * 1000)) + " pts = $" + s1 + ". Kamai roz dashboard me.";
      fRef.textContent = "Dost ko apna link do — uski kamai ka " + s.refPct + "% aapko alag se milta hai (dost ka kuch nahi katta).";
      minP.textContent = "Abhi $" + s.minWithdrawUsd + " (" + num(s.minWithdrawUsd * PPU) + " pts). Balance itna hote hi Withdraw page se request bhejo.";
      [].forEach.call(document.querySelectorAll("[data-min]"), function (x) { x.textContent = "$" + s.minWithdrawUsd; });
    }).catch(function () {});
  }
  /* ⬅ wapas ASB Rewards (main site) — up.asbrewards.online -> asbrewards.online */
  var MAIN_SITE = /^up\./.test(location.hostname) ? "https://" + location.hostname.slice(3) : "https://asbrewards.online";
  function backMain() { location.href = MAIN_SITE; }
  function linkBtn(t, fn) { var b = h("button", { class: "btn ghost full", on: { click: fn } }, t); b.style.margin = "8px 0 0"; b.style.justifyContent = "flex-start"; return b; }
  function go(sel) { var e = document.querySelector(sel); if (e) e.scrollIntoView({ behavior: "smooth" }); }

  /* ---------- login / signup ---------- */
  function authPage(mode) {
    app.textContent = "";
    var nav = h("header", { class: "nav" }, h("a", { class: "logo", href: "#/" }, h("i", null, "▶"), h("b", null, "ASB Links")));
    var em_ = h("input", { class: "inp", type: "email", autocomplete: "email", placeholder: "aap@gmail.com", id: "em" }),
      pw = h("input", { class: "inp", type: "password", autocomplete: mode === "signup" ? "new-password" : "current-password", placeholder: "••••••", id: "pw" }),
      nm = h("input", { class: "inp", type: "text", autocomplete: "nickname", placeholder: "Aapka naam", maxlength: "40", id: "nm" }),
      err = h("p", { class: "err" }), btn = h("button", { class: "btn full" }, mode === "signup" ? "✨ Account banao" : "🔐 Login");
    var form = h("form", { class: "card", on: { submit: function (e) { e.preventDefault(); go_(); } } },
      h("h1", null, mode === "signup" ? "Account banao" : "Wapas swagat hai 👋"), h("p", { class: "mu" }, mode === "signup" ? "1 minute — phir upload karke kamao." : "Apne dashboard me login karo."),
      h("div", { class: "tabs" }, h("button", { type: "button", class: mode === "login" ? "on" : "", on: { click: function () { location.hash = "#/login"; } } }, "Login"), h("button", { type: "button", class: mode === "signup" ? "on" : "", on: { click: function () { location.hash = "#/signup"; } } }, "Naya account")),
      mode === "signup" ? [h("label", { class: "f", for: "nm" }, "Naam"), nm] : null,
      h("label", { class: "f", for: "em" }, "Email"), em_, h("label", { class: "f", for: "pw" }, "Password"), pw,
      mode === "signup" ? h("p", { class: "agree" }, "Account banakar aap maante hain ki aap 18+ ho aur ", h("a", { href: "/terms", target: "_blank" }, "rules"), " maante ho: chori ka content (movie / gaana / app), 18+, scam, virus wale link nahi.") : null,
      err, btn);
    btn.style.marginTop = "16px";
    function go_() {
      err.textContent = ""; btn.disabled = true;
      var body = { email: em_.value.trim(), password: pw.value, ownerId: owner() };
      if (mode === "signup") { body.name = nm.value.trim(); body.agree = true; try { body.ref = localStorage.getItem(REF_KEY) || ""; } catch (e) {} }
      api("POST", mode === "signup" ? "/api/auth/signup" : "/api/auth/login", body).then(function (r) {
        btn.disabled = false;
        if (!r || !r.ok) { err.textContent = em(r); return; }
        setTok(r.token); ME = null; toast(r.claimed ? "✅ " + r.claimed + " purane link account me jud gaye" : "✅ Swagat hai!"); location.hash = "#/dash"; route();
      });
    }
    add(app, [nav, h("div", { class: "auth", id: "main" }, form, h("p", { class: "center mu sm" }, h("a", { href: "#/" }, "← Home"), " · ", h("a", { href: MAIN_SITE }, "⬅ ASB Rewards")))]);
    (mode === "signup" ? nm : em_).focus();
  }

  /* ---------- dashboard shell ---------- */
  var NAVS = [["MAIN", [["dash", "◔", "Dashboard"], ["create", "🔗", "Create Link"], ["posts", "🎞", "My Links"], ["api", "⚙", "API Settings"]]], ["EARNINGS", [["withdraw", "💸", "Withdraw"], ["ref", "👥", "Referrals"]]], ["ACCOUNT", [["settings", "⚙", "Settings"], ["support", "🎧", "Support"]]]];
  function shell() {
    app.textContent = "";
    var side = h("nav", { class: "side", "aria-label": "Menu" }), menuEl = null;
    NAVS.forEach(function (g) { side.appendChild(h("h6", null, g[0])); g[1].forEach(function (x) { side.appendChild(h("button", { class: PAGE === x[0] ? "on" : "", on: { click: function () { side.classList.remove("on"); location.hash = "#/" + x[0]; } } }, h("i", null, ic(x[1])), x[2])); }); });
    side.appendChild(h("h6", null, "ASB")); side.appendChild(h("button", { on: { click: backMain } }, h("i", null, "⬅"), "ASB Rewards par wapas"));
    var balEl = h("span", null, usd(ME.money.available));
    var ava = h("button", { class: "ava", "aria-label": "Account menu", on: { click: function (e) { e.stopPropagation(); toggleMenu(); } } }, (ME.name || ME.email || "A").charAt(0).toUpperCase());
    var top = h("header", { class: "top" }, h("button", { class: "play", "aria-label": "Dashboard", on: { click: function () { location.hash = "#/dash"; } } }, "▶"),
      h("button", { class: "icb", "aria-label": "Menu", on: { click: function () { side.classList.toggle("on"); } } }, "☰"), h("span", { style: null, class: "sp" }),
      h("span", { class: "bal" }, ic("👛"), " ", balEl), ava);
    top.querySelector(".sp").style.flex = "1";
    function toggleMenu() {
      if (menuEl) { menuEl.remove(); menuEl = null; return; }
      menuEl = h("div", { class: "menu", role: "menu" }, h("div", { class: "who" }, h("span", { class: "ava" }, (ME.name || "A").charAt(0).toUpperCase()), h("div", null, h("b", null, ME.email), h("small", null, "Member since " + new Date(ME.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })))),
        h("button", { on: { click: function () { closeM(); location.hash = "#/settings"; } } }, "👤 Profile"), h("button", { on: { click: function () { closeM(); location.hash = "#/settings"; setTimeout(function () { go("#pwbox"); }, 100); } } }, "🔒 Change Password"),
        h("button", { on: { click: function () { closeM(); location.hash = "#/withdraw"; } } }, "👛 Withdraw"), h("button", { on: { click: function () { closeM(); backMain(); } } }, "⬅ ASB Rewards"), h("hr"),
        h("button", { class: "out", on: { click: function () { setTok(""); ME = null; location.hash = "#/"; route(); } } }, "↪ Log out"));
      top.appendChild(menuEl);
    }
    function closeM() { if (menuEl) { menuEl.remove(); menuEl = null; } }
    document.addEventListener("click", function (e) { if (menuEl && !menuEl.contains(e.target)) closeM(); });
    var main = h("main", { class: "pg", id: "main" });
    add(app, [top, h("div", { class: "shell" }, side, main), h("button", { class: "fab", "aria-label": "Create link", on: { click: function () { location.hash = "#/create"; } } }, "+")]);
    var pages = { dash: pDash, posts: pPosts, create: pCreate, api: pApi, withdraw: pWithdraw, ref: pRef, settings: pSettings, support: pSupport };
    pages[PAGE](main, function (m) { if (m) { ME.money = m; balEl.textContent = usd(m.available); } });
  }

  /* ---------- 1) dashboard ---------- */
  function pDash(main, setMoney) {
    var mon = (new Date(Date.now() + 330 * 60000)).toISOString().slice(0, 7);
    var tb = h("b", null, "$0.000"), tv = h("small", null, "0 paid visits"), ex = h("b", null, "~$0.000");
    var sel = h("select", { class: "inp", "aria-label": "Month" }); sel.appendChild(h("option", { value: mon }, monName(mon)));
    var sv = h("b", null, "0"), se = h("b", null, "$0.000"), sr = h("b", null, "$0.000"), sc = h("b", null, "$0.000");
    var cv = h("canvas", { class: "chart" }), tbody = h("tbody");
    add(main, [
      h("div", { class: "box today" }, h("small", null, "TODAY SO FAR"), tb, tv), h("div", { class: "box exp", style: null }, h("small", { class: "mu" }, "EXPECTED TODAY"), ex, h("small", { class: "mu" }, "Pichhle 7 din ke hisaab se andaza.")),
      h("div", { class: "box mon" }, h("span", null, "📅"), sel),
      h("div", { class: "grid2" },
        stat("👁", "#1d2b55", "#60a5fa", sv, "Total visits / views"), stat("$", "#2a1d55", "#a78bfa", se, "Total Earnings"),
        stat("👥", "#123524", "#4ade80", sr, "Referral Earnings"), stat("📈", "#3a2a12", "#f5b81c", sc, "Per 1000 link visits", "ACTIVE")),
      h("div", { class: "box" }, h("h3", null, "📊 Statistics"), cv, h("p", { class: "tz" }, "🕑 Data India time (Asia/Kolkata) me"),
        h("div", { class: "scrollx" }, h("table", { class: "tbl" }, h("thead", null, h("tr", null, h("th", null, "DATE"), h("th", null, "VISITS"), h("th", null, "EARNINGS"))), tbody)))]);
    [].forEach.call(main.children, function (c, i) { if (i < 3) c.style.marginBottom = "14px"; });
    main.querySelector(".grid2").style.marginBottom = "14px";
    function load(m) {
      api("GET", "/api/me/stats?month=" + encodeURIComponent(m)).then(function (r) {
        if (!r || !r.ok) { toast(em(r)); return; }
        setMoney(r.money);
        tb.textContent = usd(r.today.usd); tv.textContent = num(r.today.views) + " paid visits"; ex.textContent = "~" + usd(r.expected);
        sv.textContent = num(r.money.views); se.textContent = usd(r.money.earned); sr.textContent = usd(r.money.refEarned); sc.textContent = num(Math.round((r.short1000Usd != null ? r.short1000Usd : r.per1000Usd) * PPU)) + " pts";
        sel.textContent = ""; r.months.forEach(function (x) { sel.appendChild(h("option", { value: x, selected: x === r.month }, monName(x))); });
        var todayK = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); tbody.textContent = ""; r.days.filter(function (d) { return d.day <= todayK; }).reverse().forEach(function (d) { tbody.appendChild(h("tr", null, h("td", null, d.day), h("td", { class: "v" }, num(d.views)), h("td", null, usd(d.usd)))); });
        chart(cv, r.days);
      });
    }
    sel.addEventListener("change", function () { load(sel.value); });
    load(mon);
  }
  function stat(ic, bg, fg, valEl, label, tag) { var i = h("div", { class: "ic" }, ic); i.style.background = bg; i.style.color = fg; return h("div", { class: "box stat" }, i, tag ? h("span", { class: "tag" }, "↑ " + tag) : null, valEl, h("small", null, label)); }
  function monName(m) { var d = new Date(m + "-01T00:00:00Z"); return d.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }); }
  function chart(cv, days) {
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 320, H = cv.clientHeight || 280; cv.width = W * dpr; cv.height = H * dpr;
    var x = cv.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    var mx = Math.max(1, Math.max.apply(null, days.map(function (d) { return d.views; }))), L = 44, R = 12, T = 16, B = 34, n = days.length;
    x.font = "12px system-ui,sans-serif"; x.fillStyle = "#9d99c9"; x.strokeStyle = "rgba(255,255,255,.07)"; x.lineWidth = 1;
    for (var g = 0; g <= 4; g++) { var gy = T + (H - T - B) * g / 4, val = mx * (1 - g / 4); x.beginPath(); x.moveTo(L, gy); x.lineTo(W - R, gy); x.stroke(); x.textAlign = "right"; x.fillText(val >= 10 ? Math.round(val) : val.toFixed(1), L - 8, gy + 4); }
    function px(i) { return L + (W - L - R) * (n > 1 ? i / (n - 1) : 0.5); } function py(v) { return T + (H - T - B) * (1 - v / mx); }
    x.textAlign = "center"; [0, Math.floor(n / 2), n - 1].forEach(function (i) { if (days[i]) x.fillText(days[i].day.slice(5), px(i), H - 10); });
    var gr = x.createLinearGradient(0, T, 0, H - B); gr.addColorStop(0, "rgba(124,77,255,.35)"); gr.addColorStop(1, "rgba(124,77,255,0)");
    x.beginPath(); days.forEach(function (d, i) { if (i) x.lineTo(px(i), py(d.views)); else x.moveTo(px(i), py(d.views)); }); x.lineTo(px(n - 1), H - B); x.lineTo(px(0), H - B); x.closePath(); x.fillStyle = gr; x.fill();
    x.beginPath(); days.forEach(function (d, i) { if (i) x.lineTo(px(i), py(d.views)); else x.moveTo(px(i), py(d.views)); }); x.strokeStyle = "#7c4dff"; x.lineWidth = 3; x.lineJoin = "round"; x.stroke();
    x.fillStyle = "#7c4dff"; days.forEach(function (d, i) { x.beginPath(); x.arc(px(i), py(d.views), 3.5, 0, 7); x.fill(); });
  }

  /* ---------- 2) my posts ---------- */
  function pPosts(main) {
    var list = h("div", { class: "box" }, h("p", { class: "empty" }, "⏳ …"));
    add(main, [h("h2", null, "🔗 My Links"), list]);
    api("GET", "/api/me/posts").then(function (r) {
      list.textContent = "";
      if (!r || !r.ok) { list.appendChild(h("p", { class: "empty" }, em(r))); return; }
      if (!r.posts.length) { list.appendChild(h("div", { class: "empty" }, h("p", null, "Abhi koi link nahi."), h("a", { class: "btn", href: "#/create" }, "🔗 Pehla link banao"))); return; }
      list.appendChild(h("p", { class: "mu sm" }, "Kul " + num(r.totals.views) + " visits · " + usd(r.totals.usd) + " · ginti har ~10 sec me update hoti hai"));
      r.posts.forEach(function (p) {
        var sh = p.kind === "short", sub = new Date(p.createdAt).toLocaleDateString("en-IN") + (sh ? " · 👆 " + num(p.clicks) + " clicks · ✅ " + num(p.views) + " paid visits" + (p.sus ? " · 🚫 " + num(p.sus) + " naqli roke" : "") : " · 🎞 purani post · 👁 " + num(p.views)) + " · " + usd(p.usd) + (p.via === "api" ? " · API" : "") + (p.hidden ? " · 🚫 report hone se band" : "");
        var row = h("div", { class: "post" }, h("div", { class: "t" }, h("b", null, (p.hidden ? "🚫 " : "") + (p.title || (sh ? p.link.replace(/^https?:\/\//, "") : "(bina title)"))), h("small", { class: "mu" }, sub), sh && p.link2 ? h("small", { class: "mu dest" }, "➜ " + p.link2.slice(0, 80)) : null,
          h("div", { class: "acts" }, h("button", { class: "btn sm", on: { click: function () { copy(p.link, "🔗 Link copy ho gaya"); } } }, "🔗 Copy"),
            h("button", { class: "btn sm ghost", on: { click: function () { share((p.title || "Ye dekho") + " 👇", p.link); } } }, "📤 Share"),
            h("button", { class: "btn sm ghost", on: { click: function (e) { if (!confirm("Ye link delete karein? Link band ho jayega (ab tak ki kamai account me bachi rahegi).")) return; var b = e.currentTarget; b.disabled = true; api("DELETE", "/api/me/posts/" + p.viewId).then(function (x) { if (x && x.ok) { row.remove(); toast("🗑 Delete ho gaya"); } else { b.disabled = false; toast(em(x)); } }); } } }, "🗑"))));
        list.appendChild(row);
      });
    });
  }

  /* ---------- 3) v50: 🔗 Create Link (shortener) ---------- */
  function pCreate(main) {
    var u = h("input", { class: "inp", type: "url", inputmode: "url", maxlength: "2000", placeholder: "https://… (koi bhi link: YouTube, Telegram, file, app)", id: "su" });
    var ti = h("input", { class: "inp", maxlength: "80", placeholder: "Jaise: Pushpa 2 (480p) · optional", id: "st" });
    var al = h("input", { class: "inp", maxlength: "32", placeholder: "Apna naam (optional) — jaise pushpa2-hd", id: "sa", autocapitalize: "off", spellcheck: "false" });
    var ls = h("input", { type: "checkbox", id: "sl", checked: true }), err = h("p", { class: "err" }), btn = h("button", { class: "btn full" }, "🔗 Short link banao"), out = h("div");
    btn.style.marginTop = "14px";
    btn.addEventListener("click", function () {
      err.textContent = ""; var U = u.value.trim();
      if (!/^https?:\/\/\S+\.\S+/i.test(U)) { err.textContent = ERR.bad_url; return; }
      if (al.value.trim() && !/^[A-Za-z0-9_-]{6,32}$/.test(al.value.trim())) { err.textContent = ERR.bad_alias; return; }
      btn.disabled = true; btn.textContent = "⏳ Ban raha hai…";
      api("POST", "/api/me/links", { url: U, title: ti.value.trim(), alias: al.value.trim(), list: ls.checked, agree: true }).then(function (r) {
        btn.disabled = false; btn.textContent = "🔗 Short link banao";
        if (!r || !r.ok) { err.textContent = em(r); return; }
        u.value = ""; ti.value = ""; al.value = "";
        var li = h("input", { class: "inp", readonly: true, value: r.short });
        out.textContent = ""; add(out, h("div", { class: "box" }, h("h3", null, r.old ? "♻️ Ye link pehle se bana hai" : "🎉 Short link taiyaar!"), h("p", { class: "mu sm" }, "Share karo — har asli visit par kamai."),
          h("div", { class: "linkbox" }, li, h("button", { class: "btn sm", on: { click: function () { copy(r.short, "🔗 Copy ho gaya"); } } }, "Copy")),
          h("div", { class: "acts" }, h("button", { class: "btn sm green", on: { click: function () { share("Ye dekho 👇", r.short); } } }, "📤 Share"), h("a", { class: "btn sm ghost", href: "#/posts" }, "🔗 My Links"))));
        out.firstChild.style.marginTop = "14px"; out.querySelector(".acts").style.marginTop = "10px";
      });
    });
    var rate = (CFG && CFG.short1000Usd) || 2, wait = (CFG && CFG.shortWait) || 10;
    add(main, [h("h2", null, "🔗 Create Link"), h("div", { class: "box" },
      h("p", { class: "mu sm" }, "1,000 asli visits = " + num(Math.round(rate * PPU)) + " pts ($" + rate + "). Link kholne wala ek chhota code likhta hai, " + wait + " sec rukta hai, phir aapka link khulta hai."),
      h("label", { class: "f", for: "su" }, "🔗 Lamba link"), u, h("label", { class: "f", for: "st" }, "Title (optional)"), ti, h("label", { class: "f", for: "sa" }, "Short naam (optional)"), al,
      h("label", { class: "chk", for: "sl" }, ls, " Mini App ki \"Sabke links\" list me dikhao (title zaroori)"),
      h("p", { class: "mu sm" }, "Link banakar aap maante ho ki ", h("a", { href: "/terms", target: "_blank" }, "rules"), " ke hisaab se hai: chori ki movie / gaana / app, 18+, scam, virus mana hai. Aise link report hone par band ho jaate hain aur kamai cancel."), err, btn), out,
      h("div", { class: "box" }, h("h3", null, "🤖 Bot se link banana hai?"), h("p", { class: "mu sm" }, "Movies bot ya kisi bhi bot me API key lagao — har link apne aap short ho jayega."), h("a", { class: "btn sm", href: "#/api" }, "🔑 API key dekho"))]);
    [].forEach.call(main.querySelectorAll(".box"), function (b) { b.style.marginBottom = "14px"; });
  }

  /* ---------- v50: 🔑 API (movies bot ke liye) ---------- */
  /* v50.3: alag API settings page — key, on/off, list setting, aaj ka istemal, test, bot setup, code examples, Telegram bot */
  function pApi(main) {
    var box = h("div", null, h("div", { class: "box" }, h("p", { class: "empty" }, "⏳ …")));
    add(main, [h("div", { class: "apih" }, h("h2", null, "🔑 API Settings"), h("p", { class: "mu sm" }, "Movies bot, file bot ya apni website se apne aap short link banao — kamai isi account me.")), box]);
    function line(lbl, v) { var i = h("input", { class: "inp", readonly: true, value: v }); return [h("label", { class: "f" }, lbl), h("div", { class: "linkbox" }, i, h("button", { class: "btn sm", on: { click: function () { copy(v); } } }, "Copy"))]; }
    function code(txt) { var pre = h("pre", { class: "code" }, txt); return h("div", { class: "codew" }, pre, h("button", { class: "btn sm ghost cpy", on: { click: function () { copy(txt); } } }, "Copy")); }
    function sw(label, sub, on, cb) {
      var inp = h("input", { type: "checkbox" }); inp.checked = !!on;
      inp.addEventListener("change", function () { cb(inp.checked, inp); });
      return h("label", { class: "swr" }, h("span", null, h("b", null, label), h("small", { class: "mu" }, sub)), h("span", { class: "sw" }, inp, h("i")));
    }
    function draw(r) {
      box.textContent = "";
      if (!r || !r.ok) { box.appendChild(h("div", { class: "box" }, h("p", { class: "empty" }, em(r)))); return; }
      var host = String(r.base || location.origin).replace(/^https?:\/\//, ""), ex = r.base + "/api?api=" + r.key + "&url=https://example.com/file";
      var shown = false, kb = h("input", { class: "inp mono", readonly: true, value: "••••••••••••••••••••" + r.key.slice(-6) });
      var eye = h("button", { class: "btn sm ghost", on: { click: function () { shown = !shown; kb.value = shown ? r.key : "••••••••••••••••••••" + r.key.slice(-6); eye.textContent = shown ? "🙈" : "👁"; } } }, "👁");
      var c = r.cfg || { on: true, list: false }, pct = Math.min(100, Math.round((r.today || 0) / (r.daily || 1) * 100));
      function save(nc, inp) { api("POST", "/api/me/apicfg", nc).then(function (x) { if (x && x.ok) { c = x.cfg; r.cfg = c; toast("✅ Save ho gaya"); } else { if (inp) inp.checked = !inp.checked; toast(em(x)); } }); }
      // test tool
      var tu = h("input", { class: "inp", type: "url", inputmode: "url", placeholder: "https://example.com/movie-file", maxlength: "500" }), tout = h("div", { class: "tout" });
      var tb = h("button", { class: "btn sm", on: { click: function () {
        var u = tu.value.trim(); if (!/^https?:\/\/\S+\.\S+/i.test(u)) { toast("https:// wala link daalo"); return; }
        tb.disabled = true; tout.textContent = "⏳ …";
        fetch("/api?api=" + encodeURIComponent(r.key) + "&url=" + encodeURIComponent(u), { cache: "no-store" }).then(function (x) { return x.json(); }).then(function (j) {
          tb.disabled = false; tout.textContent = "";
          if (j && j.status === "success") add(tout, [h("p", { class: "ok" }, "✅ API chal rahi hai"), h("div", { class: "linkbox" }, h("input", { class: "inp", readonly: true, value: j.shortenedUrl }), h("button", { class: "btn sm", on: { click: function () { copy(j.shortenedUrl); } } }, "Copy"))]);
          else add(tout, h("p", { class: "err" }, "❌ " + ((j && j.message) || "Error")));
          r.today = (r.today || 0) + (j && j.status === "success" ? 1 : 0);
        }).catch(function () { tb.disabled = false; tout.textContent = "📶 Internet check karo"; });
      } } }, "▶ Test karo");
      var tabsBox = h("div"), tabs = [["🤖 Movies bot", function () { return [h("p", { class: "mu sm" }, "Zyadatar movies / file-store bot (GPLinks jaise) me ye 2 setting hoti hain:"), line("SHORTLINK_URL (ya SHORTENER_SITE)", host), line("SHORTLINK_API (ya SHORTENER_API)", r.key)]; }],
        ["🌐 Link", function () { return [line("JSON jawab: { status, shortenedUrl }", ex), line("Sirf link (text)", ex + "&format=text")]; }],
        ["🐍 Python", function () { return [code("import requests\nr = requests.get(\"" + r.base + "/api\", params={\"api\": \"" + r.key + "\", \"url\": \"https://example.com\"})\nprint(r.json()[\"shortenedUrl\"])")]; }],
        ["🟨 JS", function () { return [code("const r = await fetch(\"" + r.base + "/api?api=" + r.key + "&url=\" + encodeURIComponent(\"https://example.com\"));\nconst j = await r.json();\nconsole.log(j.shortenedUrl);")]; }],
        ["🐘 PHP", function () { return [code("<?php\n$j = json_decode(file_get_contents(\"" + r.base + "/api?api=" + r.key + "&url=\" . urlencode(\"https://example.com\")), true);\necho $j[\"shortenedUrl\"];")]; }]];
      var tbar = h("div", { class: "tabs2" });
      tabs.forEach(function (t, i) { tbar.appendChild(h("button", { class: i === 0 ? "on" : "", on: { click: function (e) { [].forEach.call(tbar.children, function (b) { b.classList.remove("on"); }); e.currentTarget.classList.add("on"); tabsBox.textContent = ""; add(tabsBox, t[1]()); } } }, t[0])); });
      add(tabsBox, tabs[0][1]());
      add(box, [
        h("div", { class: "box apik" }, h("div", { class: "apist" }, h("span", { class: "dot " + (c.on ? "on" : "") }), h("b", null, c.on ? "API chalu hai" : "API band hai"), h("span", { class: "sp" }), h("small", { class: "mu" }, "Aaj " + num(r.today || 0) + " / " + num(r.daily) + " naye link")),
          (function () { var i = h("i"); i.style.width = Math.max(pct, (r.today ? 2 : 0)) + "%"; return h("div", { class: "bar" }, i); })(),
          h("h3", null, "Aapki API key"), h("div", { class: "linkbox" }, kb, eye, h("button", { class: "btn sm", on: { click: function () { copy(r.key, "🔑 Key copy ho gayi"); } } }, "Copy")),
          h("p", { class: "mu sm" }, "⚠️ Key kisi ko mat do — is key se bane saare links ki kamai aapke account me aati hai."),
          h("button", { class: "btn ghost sm", on: { click: function (e) { if (!confirm("Nayi key banayein? Purani key turant band ho jayegi — bot me nayi key daalni padegi.")) return; e.currentTarget.disabled = true; api("POST", "/api/me/apikey/new").then(function (x) { if (x && x.ok) { r.key = x.key; draw(r); toast("🔑 Nayi key ban gayi"); } else toast(em(x)); }); } } }, "♻️ Nayi key banao")),
        h("div", { class: "box" }, h("h3", null, "⚙️ Settings"),
          sw("API chalu", "Band karoge to is key se naye link nahi banenge (purane chalte rahenge).", c.on, function (v, inp) { save({ on: v, list: c.list }, inp); setTimeout(function () { draw(r); }, 400); }),
          sw("Naye API link \u201cSabke links\u201d me", "Title wale API links Mini App ki list me dikhenge (zyada visit). Har link par &list=0/1 se badal sakte ho.", c.list, function (v, inp) { save({ on: c.on, list: v }, inp); })),
        h("div", { class: "box" }, h("h3", null, "🧪 API test karo"), h("p", { class: "mu sm" }, "Koi link daalo — API se short link ban ke dikhega (asli link banega, aapke My Links me aayega)."), h("div", { class: "linkbox" }, tu, tb), tout),
        h("div", { class: "box" }, h("h3", null, "📘 Kaise lagayein"), tbar, tabsBox,
          h("p", { class: "mu sm" }, "Optional: &alias=apna-naam · &title=Movie+naam · &list=1 ya 0 · &format=text. Ek hi link dobara bhejo to wahi purana short link milta hai.")),
        h("div", { class: "box tgbox" }, h("h3", null, "🤖 Telegram bot se bhi"), h("p", { class: "mu sm" }, r.botTg ? "✅ Aapka Telegram is account se juda hai — bot ke links aur kamai yahin dikhte hain." : "Bot me ye bhejo to bot aur website ek hi account ban jaayenge (bot me pehle se kamai na ho tab):"),
          r.botTg ? null : code("/connect " + r.key), (function () { var a = h("a", { class: "btn sm tgb", target: "_blank", rel: "noopener", href: "#" }, "🤖 Bot kholo"); fetch("/api/bot").then(function (x) { return x.json(); }).then(function (b) { if (b && b.username) { a.href = "https://t.me/" + b.username; a.textContent = "🤖 @" + b.username; } else a.remove(); }).catch(function () { a.remove(); }); return a; })())]);
    }
    api("GET", "/api/me/apikey").then(draw);
  }

  /* ---------- (purana) upload ---------- */
  function pUpload(main) {
    var ti = h("input", { class: "inp", maxlength: "80", placeholder: "Jaise: Aaj ka Free Fire trick 🔥", id: "ti" }), tx = h("textarea", { class: "inp", maxlength: "2000", placeholder: "Kuch likho… (link bhi daal sakte ho)", id: "tx" });
    var lk = h("input", { class: "inp", type: "url", inputmode: "url", maxlength: "500", placeholder: "https://youtube.com/… ya koi bhi link", id: "lk" });
    var ph = h("input", { class: "inp", type: "url", inputmode: "url", maxlength: "500", placeholder: "https://…/photo.jpg (optional)", id: "ph" }), prev = h("img", { class: "prev", alt: "", referrerpolicy: "no-referrer" }); prev.hidden = true;
    var err = h("p", { class: "err" }), btn = h("button", { class: "btn full" }, "☁ Upload karo · link lo"), out = h("div");
    btn.style.marginTop = "14px";
    ph.addEventListener("change", function () { var v = ph.value.trim(); prev.hidden = true; if (/^https:\/\//i.test(v)) { prev.onerror = function () { prev.hidden = true; }; prev.onload = function () { prev.hidden = false; }; prev.src = v; } });
    btn.addEventListener("click", function () {
      err.textContent = ""; var L = lk.value.trim(), P = ph.value.trim();
      if (!tx.value.trim() && !L && !P) { err.textContent = "Kuch likho ya link daalo"; return; }
      if (L && !/^https?:\/\/\S+\.\S+/i.test(L)) { err.textContent = "Link https:// se shuru karo"; return; }
      if (P && !/^https:\/\/\S+\.\S+/i.test(P)) { err.textContent = "Photo link https:// wala daalo"; return; }
      btn.disabled = true; btn.textContent = "⏳ Upload ho raha hai…";
      api("POST", "/api/posts", { title: ti.value.trim(), text: tx.value, link: L, photo: P, agree: true }).then(function (r) {
        btn.disabled = false; btn.textContent = "☁ Upload karo · link lo";
        if (!r || !r.ok) { err.textContent = em(r); return; }
        try { if (r.ownerId && !owner()) localStorage.setItem(OWNER_KEY, r.ownerId); } catch (e) {}
        ti.value = ""; tx.value = ""; lk.value = ""; ph.value = ""; prev.hidden = true;
        var li = h("input", { class: "inp", readonly: true, value: r.link });
        out.textContent = ""; add(out, h("div", { class: "box" }, h("h3", null, "🎉 Link taiyaar!"), h("p", { class: "mu sm" }, "Ise share karo — har asli view par kamai."),
          h("div", { class: "linkbox" }, li, h("button", { class: "btn sm", on: { click: function () { copy(r.link, "🔗 Copy ho gaya"); } } }, "Copy")),
          h("div", { class: "acts" }, h("button", { class: "btn sm green", on: { click: function () { share("Ye dekho 👇", r.link); } } }, "📤 Share"), h("a", { class: "btn sm ghost", href: "#/posts" }, "🎞 My Posts"))));
        out.firstChild.style.marginTop = "14px"; out.querySelector(".acts").style.marginTop = "10px";
      });
    });
    add(main, [h("h2", null, "☁ Upload"), h("div", { class: "box" }, h("label", { class: "f", for: "ti" }, "Title"), ti, h("label", { class: "f", for: "tx" }, "Baat / description"), tx,
      h("label", { class: "f", for: "lk" }, "🔗 Link (video / channel / app — optional)"), lk,
      h("label", { class: "f", for: "ph" }, "🖼 Photo link (optional)"), ph, h("small", { class: "mu" }, "Photo seedha upload nahi hoti — photo ka https link daalo (Google Drive / Imgur / Telegram)."), prev,
      h("p", { class: "mu sm" }, "Upload karke aap maante ho ki content aapka hai aur aap 18+ ho — betting, loan, fraud mana hai. 21 din account na kholo to links hat jaate hain."), err, btn), out]);
  }

  /* ---------- 4) withdraw ---------- */
  function pWithdraw(main, setMoney) {
    var av = h("b", null, "…"), pe = h("b", null, "…"), dn = h("b", null, "…"), payTxt = h("p", { class: "mu sm" }), amt = h("input", { class: "inp", type: "number", min: "0", step: "0.01", placeholder: "Amount ($) — jaise 5", id: "amt" });
    var err = h("p", { class: "err" }), reqB = h("button", { class: "btn full" }, "→ Request Withdrawal"), hist = h("div", { class: "scrollx" }), minT = h("small", { class: "mu" });
    reqB.style.marginTop = "12px";
    add(main, [h("h2", null, "💸 Withdraw"),
      h("div", { class: "wcards" }, wcard("👛", "#2a1d55", av, "Available Balance", "ready", "● READY"), wcard("🕑", "#3a2a12", pe, "Pending Withdrawn", "proc", "⏳ PROCESSING"), wcard("✔", "#12352a", dn, "Total Withdrawn", "done", "✓ COMPLETE")),
      h("div", { class: "box center" }, h("div", { class: "bigic" }, "💵"), h("h3", null, "Request Withdrawal"), h("p", { class: "mu" }, "Apni kamai apne payment account me nikalo"), payTxt, h("label", { class: "f", for: "amt" }, "Amount (USD · $1 = 10,000 pts)"), amt, minT, err, reqB,
        h("button", { class: "btn ghost full", on: { click: function () { location.hash = "#/settings"; } } }, "⚙ Withdrawal Settings")),
      h("div", { class: "box" }, h("h3", null, "🕑 Processing time"), h("p", { class: "mu" }, "Request ke 24–48 ghante me payment. Chhutti ke din thoda zyada lag sakta hai.")),
      h("div", { class: "box" }, h("div", { class: "bigic" }, "↺"), h("h3", { class: "center" }, "Transaction History"), h("p", { class: "mu center" }, "Aapki saari withdrawal requests aur unka status"), hist,
        h("div", { class: "legend" }, legend("#22c55e", "Approved", "manzoor — payment bheja ja raha hai"), legend("#f5b81c", "Pending", "request check ho rahi hai"), legend("#3b82f6", "Complete", "payment pahunch gaya"),
          legend("#f87171", "Cancelled", "request radd"), legend("#a78bfa", "Returned", "paisa wapas balance me")))]);
    main.querySelector(".wcards").style.marginBottom = "14px"; [].forEach.call(main.querySelectorAll(".box"), function (b) { b.style.marginBottom = "14px"; });
    main.querySelectorAll(".btn.ghost")[0].style.marginTop = "10px";
    function load() {
      api("GET", "/api/me/withdrawals").then(function (r) {
        if (!r || !r.ok) { toast(em(r)); return; }
        setMoney(r.money); av.textContent = usd(r.money.available); pe.textContent = usd(r.money.pending); dn.textContent = usd(r.money.withdrawn);
        minT.textContent = "Kam se kam $" + r.min + " (" + num(r.min * PPU) + " pts) · aapke paas " + usd(r.money.available) + " = " + dol(r.money.available);
        payTxt.textContent = r.pay ? ("Payment: " + (r.methods[r.pay.method] || r.pay.method) + " · " + r.pay.id) : "⚠️ Pehle Withdrawal Settings me payment method daalo";
        hist.textContent = "";
        if (!r.rows.length) { hist.appendChild(h("p", { class: "empty" }, "Abhi koi request nahi")); return; }
        var tb = h("tbody"); r.rows.forEach(function (w) { tb.appendChild(h("tr", null, h("td", null, w.id.slice(0, 6)), h("td", null, new Date(w.at).toLocaleDateString("en-IN")), h("td", null, h("span", { class: "badge b-" + w.status }, w.status)), h("td", { class: "v" }, usd(w.usd, 2)), h("td", { class: "mu" }, w.method))); });
        hist.appendChild(h("table", { class: "tbl" }, h("thead", null, h("tr", null, h("th", null, "ID"), h("th", null, "DATE"), h("th", null, "STATUS"), h("th", null, "AMOUNT"), h("th", null, "METHOD"))), tb));
      });
    }
    reqB.addEventListener("click", function () {
      err.textContent = ""; var v = Number(amt.value); if (!(v > 0)) { err.textContent = "Amount daalo"; return; }
      reqB.disabled = true; api("POST", "/api/me/withdrawals", { usd: v }).then(function (r) { reqB.disabled = false; if (r && r.error === "phone_lock") { lockBox(r.lock || {}); return; } if (!r || !r.ok) { err.textContent = em(r) + (r && r.min ? " (min $" + r.min + ")" : ""); return; } amt.value = ""; toast("✅ Request bhej di — 24–48 ghante me payment"); load(); });
    });
    load();
  }
  /* v49: ek phone se doosre account ka withdraw — wajah + ₹40 QR + UTR (admin check karke kholta hai) */
  function lockBox(L) {
    var old = document.querySelector(".shs3"); if (old) old.remove();
    var close = function () { bg.remove(); }, fee = L.feeInr || 40;
    var bg = h("div", { class: "shs3", on: { click: function (e) { if (e.target === bg) close(); } } });
    var box = h("div", { class: "shs3b" }, h("b", null, "📱 Is phone se withdraw ho chuka hai"),
      h("small", null, "Ek phone par sirf EK account ka withdraw free hai. Is phone se pehle doosre account ka withdraw ho chuka hai, isliye is account ka withdraw band hai."));
    if (L.req === "pending") { add(box, [h("p", { class: "mu" }, "⏳ Aapki ₹" + fee + " wali request check ho rahi hai. Approve hote hi withdraw khul jayega."), h("button", { class: "btn full ghost", on: { click: close } }, "Theek hai")]); bg.appendChild(box); document.body.appendChild(bg); return; }
    var inp = h("input", { class: "inp", type: "text", inputmode: "numeric", maxlength: "30", placeholder: "UTR — 412345678901" }), er = h("p", { class: "err" });
    var qr = h("img", { src: (L.qr || "/img/unlock_qr.png") + "?v=49", alt: "UPI QR" }); qr.style.cssText = "display:block;width:210px;max-width:70vw;margin:8px auto;border-radius:12px;background:#fff";
    var sb = h("button", { class: "btn full", on: { click: function () {
      var v = String(inp.value || "").replace(/[\s-]/g, "").toUpperCase(); if (!/^[A-Z0-9]{10,30}$/.test(v)) { er.textContent = ERR.bad_utr; return; }
      sb.disabled = true; er.textContent = "";
      api("POST", "/api/me/unlock", { utr: v }).then(function (r) { sb.disabled = false; if (!r || !r.ok) { er.textContent = em(r); return; } close(); toast("📨 Request admin ko chali gayi — check hote hi withdraw khulega"); });
    } } }, "📨 Request bhejo");
    add(box, [h("p", { class: "mu sm" }, "Kholna hai? Ek baar ₹" + fee + " bhejo (doosre account ka unlock charge). Uske baad withdraw ke normal rules pehle jaise."),
      L.req === "rejected" ? h("p", { class: "err" }, "❌ Pichli request nahi maani gayi — sahi UTR ke saath dobara bhejo.") : null,
      qr, L.upi ? h("p", { class: "mu sm" }, "UPI: ", h("b", null, L.upi), " ", h("button", { class: "btn sm ghost", on: { click: function () { copy(L.upi, "UPI ID copy ho gaya ✅"); } } }, "Copy")) : null,
      h("p", { class: "mu sm" }, "1) QR scan karke ₹" + fee + " bhejo  2) UPI app se UTR / Ref no. (12 ank) copy karo  3) Neeche daalo"),
      inp, er, sb, h("p", { class: "mu sm" }, "🔒 Paisa sirf isi QR / UPI par bhejo. Koi aur ASB ke naam se paise maange to mat dena."),
      h("button", { class: "btn full ghost", on: { click: close } }, "Baad me")]);
    bg.appendChild(box); document.body.appendChild(bg);
  }
  function wcard(ic, bg, valEl, label, cls, tagTxt) { var i = h("div", { class: "ic" }, ic); i.style.width = "60px"; i.style.height = "60px"; i.style.borderRadius = "16px"; i.style.display = "grid"; i.style.placeItems = "center"; i.style.fontSize = "1.5rem"; i.style.background = bg;
    return h("div", { class: "box wc" }, i, h("span", { class: "st " + cls }, tagTxt), valEl, h("small", { class: "mu" }, label)); }
  function legend(col, a, b) { var d = h("span", { class: "dot" }); d.style.background = col; return h("div", null, d, h("b", null, a), h("span", { class: "mu" }, "— " + b)); }

  /* ---------- 5) referrals ---------- */
  function pRef(main) {
    var box = h("div", { class: "box" }, h("p", { class: "empty" }, "⏳ …")); add(main, [h("h2", null, "👥 Referrals"), box]);
    api("GET", "/api/me/referrals").then(function (r) {
      box.textContent = ""; if (!r || !r.ok) { box.appendChild(h("p", { class: "empty" }, em(r))); return; }
      var link = location.origin + "/?ref=" + r.code, li = h("input", { class: "inp", readonly: true, value: link });
      add(box, [h("h3", null, "Dost bulao, " + r.pct + "% kamao"), h("p", { class: "mu" }, "Dost aapke link se account banaye — uski kamai ka " + r.pct + "% aapko alag se milega. Dost ka kuch nahi katta."),
        h("div", { class: "linkbox" }, li, h("button", { class: "btn sm", on: { click: function () { copy(link, "🔗 Copy ho gaya"); } } }, "Copy")),
        h("div", { class: "grid2" }, stat("👥", "#123524", "#4ade80", h("b", null, num(r.count)), "Dost judhe"), stat("$", "#2a1d55", "#a78bfa", h("b", null, usd(r.earned)), "Referral kamai"))]);
      box.querySelector(".grid2").style.marginTop = "14px";
      if (r.list.length) { var ul = h("div"); r.list.forEach(function (x) { ul.appendChild(h("div", { class: "post" }, h("div", { class: "t" }, h("b", null, x.name), h("small", { class: "mu" }, "Juda: " + new Date(x.at).toLocaleDateString("en-IN"))))); }); box.appendChild(ul); }
      box.appendChild(h("button", { class: "btn green full", on: { click: function () { share("ASB Links par apna link short karo aur har visit par kamao 💸", link); } } }, "📤 Link share karo")).style.marginTop = "14px";
    });
  }

  /* ---------- 6) settings ---------- */
  function pSettings(main) {
    var nm = h("input", { class: "inp", value: ME.name || "", maxlength: "40", id: "snm" }), ms = h("select", { class: "inp", id: "pm" }), pid = h("input", { class: "inp", placeholder: "UPI ID / number / email", maxlength: "120", id: "pid", value: (ME.pay && ME.pay.id) || "" });
    var methods = (CFG && CFG.methods) || { upi: "UPI", paytm: "Paytm", paypal: "PayPal", bank: "Bank (IMPS)", usdt: "USDT (TRC20)" };
    ms.appendChild(h("option", { value: "" }, "— Method chuno —")); Object.keys(methods).forEach(function (k) { ms.appendChild(h("option", { value: k, selected: !!(ME.pay && ME.pay.method === k) }, methods[k])); });
    var e1 = h("p", { class: "err" }), sb = h("button", { class: "btn full" }, "💾 Save");
    var op = h("input", { class: "inp", type: "password", autocomplete: "current-password", id: "op" }), np = h("input", { class: "inp", type: "password", autocomplete: "new-password", id: "np" }), e2 = h("p", { class: "err" }), pb = h("button", { class: "btn full" }, "🔒 Password badlo");
    sb.addEventListener("click", function () { e1.textContent = ""; var body = { name: nm.value }; if (ms.value) body.pay = { method: ms.value, id: pid.value };
      sb.disabled = true; api("POST", "/api/me/profile", body).then(function (r) { sb.disabled = false; if (!r || !r.ok) { e1.textContent = em(r); return; } ME.name = r.me.name; ME.pay = r.me.pay; toast("✅ Save ho gaya"); }); });
    pb.addEventListener("click", function () { e2.textContent = ""; pb.disabled = true; api("POST", "/api/me/password", { old: op.value, password: np.value }).then(function (r) { pb.disabled = false; if (!r || !r.ok) { e2.textContent = em(r); return; } op.value = np.value = ""; toast("✅ Password badal gaya"); }); });
    add(main, [h("h2", null, "⚙ Settings"),
      h("div", { class: "box" }, h("h3", null, "👤 Profile & payment"), h("label", { class: "f", for: "snm" }, "Naam"), nm, h("label", { class: "f", for: "pm" }, "Payment method"), ms, h("label", { class: "f", for: "pid" }, "Payment ID"), pid, e1, sb),
      h("div", { class: "box", id: "pwbox" }, h("h3", null, "🔒 Change Password"), h("label", { class: "f", for: "op" }, "Purana password"), op, h("label", { class: "f", for: "np" }, "Naya password (6+)"), np, e2, pb),
      h("button", { class: "btn ghost full", on: { click: function () { setTok(""); ME = null; location.hash = "#/"; route(); } } }, "↪ Log out")]);
    [].forEach.call(main.querySelectorAll(".box"), function (b) { b.style.marginBottom = "14px"; }); sb.style.marginTop = pb.style.marginTop = "12px";
  }
  function pSupport(main) {
    var url = (CFG && CFG.support) || "https://t.me/ASBFreeCodesBot";
    add(main, [h("h2", null, "🎧 Support"), h("div", { class: "box" }, h("p", null, "Koi dikkat? Payment, post, account — hume Telegram par likho."), h("a", { class: "btn", href: url, target: "_blank", rel: "noopener" }, "✈️ Telegram par baat karo"))]);
  }

  route();
})();
