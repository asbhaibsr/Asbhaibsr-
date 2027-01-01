/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
/* ASB Upload — website + creator dashboard (sirf vanilla JS, koi bahar ki file nahi) */
(function () {
  "use strict";
  var TOK = "asb_up_tok", OWNER_KEY = "asb_owner_id", REF_KEY = "asb_up_ref";
  var app = document.getElementById("app"), ME = null, CFG = null, PAGE = "dash", ARG = "", X = {};   /* v51: X = app51.js (naye page) */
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
  // v56: phone / Telegram browser me bhi copy chale — pehle clipboard, phir purana tareeka, phir haath se
  function copyOld(txt) { var t = document.createElement("textarea"); t.value = txt; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.top = "-1000px"; t.style.opacity = "0"; document.body.appendChild(t); t.focus(); t.select(); try { t.setSelectionRange(0, txt.length); } catch (e) {} var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); return ok; }
  function copy(txt, msg) { txt = String(txt == null ? "" : txt); if (!txt) return; var done = function () { toast(msg || "Copy ho gaya ✅"); }, bad = function () { if (copyOld(txt)) done(); else window.prompt("Copy karo:", txt); };
    try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, bad); else bad(); } catch (e) { bad(); } }
  /* v3: share = WhatsApp / Telegram / Copy — ek tap me (jitna zyada share, utne views) */
  function share(txt, url) {
    var msg = txt + " " + url, old = document.querySelector(".shs3"); if (old) old.remove();
    var close = function () { bg.remove(); };
    var bg = h("div", { class: "shs3", on: { click: function (e) { if (e.target === bg) close(); } } });
    var box = h("div", { class: "shs3b" }, h("b", null, "📤 Kahan share karein?"), h("small", null, "Jitne zyada log dekhenge, utni zyada kamai 💸"),
      h("a", { class: "btn full wa", href: "https://api.whatsapp.com/send?text=" + encodeURIComponent(msg), target: "_blank", rel: "noopener" }, "🟢 WhatsApp"),
      h("a", { class: "btn full tg", href: "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(txt), target: "_blank", rel: "noopener" }, "✈️ Telegram"),
      h("button", { class: "btn full ghost", on: { click: function () { copy(msg); close(); } } }, "📋 Copy (bio / description ke liye)"),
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
    alias_taken: "Ye naam pehle se kisi ka hai — doosra naam rakho", daily_limit: "Aaj ke link ki limit poori — kal phir banao", storage_full: "Server abhi bhara hai — thodi der baad try karo", photo_link_only: "Photo seedha upload nahi hoti — photo ka link daalo", text_too_long: "Text bahut lamba hai", bad_amount: "Amount sahi daalo", ad_title: "Ad ka title kam se kam 3 akshar", ad_many: "Ek saath 5 se zyada ad nahi", ads_off: "Abhi ads band hain" };
  function em(r) { return ERR[r && r.error] || (r && r.error) || "Kuch gadbad hui"; }
  try { var rf = new URLSearchParams(location.search).get("ref"); if (rf && /^[A-Za-z0-9_-]{6,32}$/.test(rf)) localStorage.setItem(REF_KEY, rf); } catch (e) {}

  /* ---------- router ---------- */
  function route() {
    var hs = (location.hash || "").replace(/^#\/?/, "");
    /* v50.3: Telegram bot ke /login button se — bina password */
    if (hs.indexOf("tg/") === 0) {
      var tt = hs.slice(3); app.textContent = ""; app.appendChild(h("p", { class: "empty" }, "⏳ Telegram se login ho raha hai…"));
      return api("POST", "/api/auth/tglink", { t: tt }).then(function (r) {
        if (r && r.ok && r.token) { setTok(r.token); ME = null; try { window.__enter88 && window.__enter88(); } catch (e) {} toast("✅ Telegram se login ho gaya"); history.replaceState(null, "", location.pathname + "#/dash"); route(); }
        else { history.replaceState(null, "", location.pathname + "#/login"); route(); toast("⏳ Login link purana ho gaya — bot me /login dobara bhejo"); }
      });
    }
    /* v58: Google se login — server ne ek-baar-ka code diya */
    if (hs.indexOf("g/") === 0) {
      var gc = hs.slice(2); app.textContent = ""; app.appendChild(h("p", { class: "empty" }, "⏳ Google se login ho raha hai…"));
      var gfin = function (code) { return api("POST", "/api/auth/google/finish", { c: gc, code: code || "", ownerId: owner() }).then(function (r) {
        if (r && r.ok && r.token) { setTok(r.token); ME = null; try { window.__enter88 && window.__enter88(); } catch (e) {} toast(r.fresh ? "✅ Account ban gaya — swagat hai!" : "✅ Google se login ho gaya"); var pd = ""; try { pd = localStorage.getItem(PEND) || ""; } catch (e) {} history.replaceState(null, "", location.pathname + (pd ? "#/create" : "#/dash")); route(); return; }
        if (r && (r.error === "need_2fa" || r.error === "bad_code")) { app.textContent = ""; var c2 = h("input", { class: "inp", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", placeholder: "6 ank — authenticator app se" }), er = h("p", { class: "err" }, r.error === "bad_code" ? "Code galat — app me naya code dekho" : "");
          var f = h("form", { class: "acard", on: { submit: function (e) { e.preventDefault(); gfin(c2.value.trim()); } } }, h("h1", null, "🔐 2-step code"), h("p", { class: "mu" }, "Authenticator app ka 6 ank ka code daalo."), c2, er, h("button", { class: "btn full" }, "Login karo →"));
          add(app, h("div", { class: "authx", id: "main" }, h("div", { class: "aform" }, f))); c2.focus(); return; }
        history.replaceState(null, "", location.pathname + "#/login"); route(); toast(r && r.error === "banned" ? "🚫 Account band hai" : "⏳ Google login purana ho gaya — dobara dabao"); }); };
      return gfin("");
    }
    if (/^login\?g=/.test(hs)) { var gm = { off: "Google login abhi chalu nahi hai", cancel: "Google login chhod diya", state: "⏳ Dobara try karo", google: "Google se email nahi mila — dobara try karo", banned: "🚫 Account band hai", locked: "Bahut galat koshish — 15 minute baad", server: "Kuch gadbad — dobara try karo" }[decodeURIComponent(hs.slice(8))] || "Dobara try karo";
      history.replaceState(null, "", location.pathname + "#/login"); hs = "login"; setTimeout(function () { toast(gm); }, 50); }
    if (X.publicRoute && X.publicRoute(hs)) return;                       /* v51: #/forgot, #/reset/…, #/verify/… */
    if (!tok()) { if (hs === "login" || hs === "signup") return authPage(hs); return landing(); }
    if (!ME) { app.textContent = ""; app.appendChild(h("p", { class: "empty" }, "⏳ Loading…")); return api("GET", "/api/me").then(function (r) { if (r && r.ok) { ME = r.me; CFG = r.cfg; if (CFG && CFG.ptsPerUsd) PPU = CFG.ptsPerUsd; ME.money = r.money; route(); } else if (!tok()) route(); else { app.textContent = ""; app.appendChild(h("p", { class: "empty" }, "📶 " + em(r) + " — ", h("button", { class: "btn sm", on: { click: route } }, "Dobara"))); } }); }
    if (hs === "upload") hs = "create";       /* v50: purana Upload = ab Create Link */
    if (hs === "posts") hs = "links";         /* v51: naya My Links */
    ARG = ""; var sl = hs.indexOf("/"); if (sl > 0) { ARG = decodeURIComponent(hs.slice(sl + 1)); hs = hs.slice(0, sl); }
    PAGE = PG[hs] ? hs : "dash";
    shell();
  }
  window.addEventListener("hashchange", route);

  /* ---------- v50.4: text chhota / bada (A− A+) ---------- */
  var FS_KEY = "asb_fs", FS = [0.88, 0.94, 1, 1.08, 1.16];
  function fsGet() { var v = 1; try { v = Number(localStorage.getItem(FS_KEY) || 1); } catch (e) {} return FS.indexOf(v) >= 0 ? v : 1; }
  function fsSet(v) { try { localStorage.setItem(FS_KEY, String(v)); } catch (e) {} document.documentElement.style.fontSize = (15 * v) + "px"; }
  fsSet(fsGet());
  function fsCtl() {
    function step(d) { var i = FS.indexOf(fsGet()) + d; if (i < 0 || i >= FS.length) { toast(d > 0 ? "Isse bada nahi" : "Isse chhota nahi"); return; } fsSet(FS[i]); }
    return h("div", { class: "fsc", role: "group", "aria-label": "Text ka size" }, h("button", { type: "button", "aria-label": "Text chhota", on: { click: function () { step(-1); } } }, "A−"), h("button", { type: "button", "aria-label": "Text bada", on: { click: function () { step(1); } } }, "A+"));
  }
  /* v50.4: logo — Asad ki photo (img/ln_logo.webp), na ho to rangeen chain nishaan (play wala nishaan hata diya) */
  function logoEl(href) {
    var mk = h("span", { class: "lgm" }), im = new Image(); im.alt = ""; im.width = 34; im.height = 34;
    im.onerror = function () { im.remove(); mk.textContent = "🔗"; mk.classList.add("nf"); }; im.src = "/img/ln_logo.webp?v=1"; mk.appendChild(im);
    return h("a", { class: "lg", href: href || "#/" }, mk, h("b", null, "ASB", h("span", null, " Links")));
  }
  /* v50.4: photo jo Asad bhejega — na ho to rangeen dabba + likha hua */
  function photo(name, cls, fallback) {
    var w = h("div", { class: "ph " + (cls || "") }), im = new Image(); im.alt = ""; im.loading = /slide1|login|al_hero/.test(name) ? "eager" : "lazy"; im.decoding = "async";
    im.onload = function () { w.classList.add("ok"); }; im.onerror = function () { im.remove(); w.classList.add("nf"); };
    im.src = "/img/" + name + ".webp?v=1"; w.appendChild(im); if (fallback) w.appendChild(h("div", { class: "phf" }, fallback)); return w;
  }
  var PEND = "asb_pend_url";

  /* ---------- landing (v50.4: naya, professional — desktop + mobile) ---------- */
  function landing() {
    app.textContent = "";
    var dr = h("div", { class: "drawer" }), pane = h("div", { class: "pane" }); dr.appendChild(pane);
    dr.addEventListener("click", function (e) { if (e.target === dr) dr.classList.remove("on"); });
    var NAVL = [["Kamai", "#rates"], ["Kaise", "#how"], ["Publisher", "#pub"], ["Advertiser", "#adv"], ["API", "#ways"], ["FAQ", "#faq"]];
    /* v88 (Asad): sidebar naya — upar 2 bade button, beech me icon wale tiles, neeche madad ki list; khulte hi sab ek-ek karke udte aate hain */
    var NAVI = { Kamai: ["l_coins", "Kitna milta hai"], Kaise: ["e_target", "3 aasan step"], Publisher: ["e_globe", "Website par lagao"], Advertiser: ["d_megaphone", "Apna ad chalao"], API: ["e_link", "Bot aur API"], FAQ: ["d_faq", "Zaroori sawaal"] };
    /* v73: emoji ki jagah Asad ki apni tasveerein */
    function IC(n) { var i = new Image(); i.alt = ""; i.src = "/img/ic/" + n + ".webp?v=1"; i.onerror = function () { i.remove(); }; return i; }
    function dRow(ic, t, sub, fn, cls) { return h("button", { type: "button", class: "d88r " + (cls || ""), on: { click: fn } }, h("i", null, IC(ic)), h("span", null, h("b", null, t), sub ? h("small", null, sub) : null), h("em", null, "›")); }
    add(pane, [h("div", { class: "d88h" }, logoEl(), h("button", { type: "button", class: "d88x", "aria-label": "Band karo", on: { click: function () { dr.classList.remove("on"); } } }, "✕")),
      h("p", { class: "d88tag" }, "Link chhota karo. Share karo. Kamao. 💸"),
      h("div", { class: "d88cta" }, h("a", { class: "d88b pri", href: "#/signup" }, h("i", null, IC("l_gem")), "Free account"), h("a", { class: "d88b", href: "#/login" }, h("i", null, IC("e_lock")), "Login")),
      h("p", { class: "d88s" }, "Menu"),
      h("div", { class: "d88g" }, NAVL.map(function (x, i) { var m = NAVI[x[0]] || ["l_q", ""]; return h("button", { type: "button", class: "d88t", style: "--d:" + i, on: { click: function () { dr.classList.remove("on"); go(x[1]); } } }, h("i", null, IC(m[0])), h("b", null, x[0]), h("small", null, m[1])); })),
      h("p", { class: "d88s" }, "Madad aur baaki"),
      h("div", { class: "d88l" }, dRow("l_verified", "Payment proofs", "Asli payment ke screenshot", function () { window.open(MAIN_SITE.replace(/\/$/, "") + "/proofs", "_blank", "noopener"); }, "gr"),
        dRow("d_help", "Help Center", "Har sawaal ka jawab", function () { location.href = "/help"; }), dRow("d_mail", "Contact", "Team se baat karo", function () { location.href = "/contact"; }),
        dRow("l_gift", "ASB Rewards", "Roz bonus, drop, giveaway", backMain)),
      h("div", { class: "drt" }, X.themeCtl ? X.themeCtl() : null, X.langCtl ? X.langCtl() : null)]);
    var nav = h("header", { class: "lnav" }, h("div", { class: "in" },
      h("button", { class: "icb mob", "aria-label": "Menu", on: { click: function () { dr.classList.add("on"); } } }, "☰"), logoEl(),
      h("nav", { class: "nl" }, NAVL.map(function (x) { return h("a", { href: x[1], on: { click: function (e) { e.preventDefault(); go(x[1]); } } }, x[0]); })),
      h("span", { class: "sp" }), X.themeCtl ? X.themeCtl() : null, X.langCtl ? X.langCtl() : null, fsCtl(),
      h("a", { class: "lbtn ghost", href: "#/login" }, "Login"), h("a", { class: "lbtn", href: "#/signup" }, "Sign up")));

    // hero: likho + short karo (yahin se link banao)
    var qu = h("input", { class: "qin", type: "url", inputmode: "url", maxlength: "2000", placeholder: "Apna lamba link yahan paste karo…", "aria-label": "Lamba link" });
    var qe = h("p", { class: "qerr" });
    var qres = h("div", { class: "qres", hidden: true }), qb = null;
    function quick() {
      var v = qu.value.trim(); qe.textContent = "";
      if (!/^https?:\/\/\S+\.\S+/i.test(v)) { qe.textContent = "Poora link daalo — https:// se shuru"; qu.focus(); return; }
      qb = qb || app.querySelector(".qbtn"); qb.disabled = true; qb.textContent = "⏳ …";
      api("POST", "/api/public/quick", { url: v }).then(function (r) {
        qb.disabled = false; qb.textContent = "Short karo →";
        if (!r || !r.ok) { qe.textContent = r && r._st === 429 ? "Is ghante ki free limit poori — account banao, phir jitne chaho" : em(r); return; }
        var left = h("b", null, ""), li = h("input", { class: "qin", readonly: true, value: r.short });
        qres.textContent = ""; qres.hidden = false;
        add(qres, [h("div", { class: "qrt" }, h("span", null, "✅ Short link taiyaar"), h("small", null, "⏳ ", left, " tak chalega")),
          h("div", { class: "qbox" }, li, h("button", { class: "qbtn", on: { click: function () { copy(r.short, "🔗 Copy ho gaya"); } } }, "Copy")),
          h("p", { class: "qnote" }, "Bina login wala link sirf 1 ghante chalta hai aur iski kamai kisi ko nahi milti. ",
            h("a", { href: "#/signup", on: { click: function () { try { localStorage.setItem(PEND, v); } catch (e) {} } } }, "Free account banao"), " — link hamesha chalega aur har visit par kamai aapki.")]);
        (function tick() { var ms = r.exp - Date.now(); if (!document.body.contains(left)) return; if (ms <= 0) { left.textContent = "khatam"; return; } var m = Math.floor(ms / 60000), sx = Math.floor(ms / 1000) % 60; left.textContent = m + ":" + ("0" + sx).slice(-2) + " min"; setTimeout(tick, 1000); })();
        qu.value = "";
      });
    }
    qu.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); quick(); } });
    var rateTxt = h("b", null, "$2"), n1 = h("b", null, "—"), n2 = h("b", null, "—"), n3 = h("b", null, "—");
    // slideshow (Asad ki 3 photo: img/ln_slide1..3.webp)
    var SL = [["al_hero", "Link chhota, kamai badi", "Sirf asli visits ginte hain · roz payout"], ["ln_slide1", "Link chhota karo, har visit par kamao", "Koi bhi link — video, channel, file, app"], ["ln_slide2", "1,000 visits = $2", "UPI · Bank · wallet · USDT"], ["ln_slide3", "Telegram bot + API se link banao", "Movies bot me bhi chalta hai"]];
    var track = h("div", { class: "sltr" }), dots = h("div", { class: "sld" }), cur = 0, timer = 0;
    SL.forEach(function (x, i) {
      track.appendChild(h("div", { class: "sls s" + (i + 1) }, photo(x[0], "slp", h("div", null, h("b", null, x[1]), h("span", null, x[2])))));
      dots.appendChild(h("button", { type: "button", "aria-label": "Slide " + (i + 1), on: { click: function () { show(i, true); } } }));
    });
    function show(i, user) { cur = (i + SL.length) % SL.length; track.style.transform = "translateX(" + (-100 * cur) + "%)"; [].forEach.call(dots.children, function (d, k) { d.classList.toggle("on", k === cur); }); if (user) { clearInterval(timer); timer = setInterval(function () { show(cur + 1); }, 5000); } }
    var sl = h("div", { class: "slide", "aria-label": "ASB Links" }, track, dots); show(0); timer = setInterval(function () { if (document.body.contains(sl)) show(cur + 1); else clearInterval(timer); }, 5000);
    var tx0 = 0; sl.addEventListener("touchstart", function (e) { tx0 = e.touches[0].clientX; }, { passive: true });
    sl.addEventListener("touchend", function (e) { var d = e.changedTouches[0].clientX - tx0; if (Math.abs(d) > 40) show(cur + (d < 0 ? 1 : -1), true); });

    var hero = h("section", { class: "lhero", id: "main" }, h("div", { class: "in" },
      h("div", { class: "hl" },
        h("span", { class: "chip" }, "🔗 Link shortener · India ke creators ke liye"),
        h("h1", null, "Link chhota karo.", h("br"), h("span", { class: "gt" }, "Har visit par kamao.")),
        h("p", { class: "lead" }, "Lamba link do, short link lo aur share karo. Har asli visit par kamai — ", rateTxt, " per 1,000 visits. Website, Telegram bot ya API se."),
        h("div", { class: "qbox" }, qu, h("button", { class: "qbtn", on: { click: quick } }, "Short karo →")), qe, qres,
        h("div", { class: "trust" }, h("span", null, "✓ Bina login bhi (1 ghanta)"), h("span", null, "✓ Visitor ko sirf 1 page"), h("span", null, "✓ 24–48 ghante me payout"))),
      h("div", { class: "hr" }, sl)),
      h("div", { class: "in nums2" }, h("div", null, n1, h("small", null, "Kul visits")), h("div", null, n2, h("small", null, "Kul links")), h("div", null, n3, h("small", null, "Creators")), h("div", null, h("b", null, "$5"), h("small", { "data-min2": "1" }, "Kam se kam withdraw"))));

    // rates: saaf-saaf
    var rv = h("b", null, "$2"), rp = h("small", null, "per 1,000 asli visits"), rref = h("b", null, "5%"), rmin = h("b", null, "$5");
    var rates = h("section", { class: "lsec", id: "rates" }, h("div", { class: "in" },
      h("p", { class: "kick2" }, "Payout rate"), h("h2", null, "Kitna milta hai, saaf-saaf"),
      h("div", { class: "rgrid" },
        h("div", { class: "rc main" }, h("small", null, "SHORT LINK RATE"), rv, rp, h("p", null, "Ek network se ek link par 24 ghante me 1 visit ginti hai. Bot, VPN, khud ke click nahi ginte.")),
        h("div", { class: "rc" }, h("small", null, "VISITOR KO"), h("b", null, "Sirf 1 page"), h("p", null, "Captcha code + 15 second, phir Continue. Kam page = kam log beech me chhodte hain = aapke zyada visits poore hote hain.")),
        h("div", { class: "rc" }, h("small", null, "REFERRAL"), rref, h("p", null, "Dost ki kamai ka itna hissa aapko alag se — dost ka kuch nahi katta.")),
        h("div", { class: "rc" }, h("small", null, "KAM SE KAM WITHDRAW"), rmin, h("p", null, "UPI, wallet, Bank (IMPS) ya USDT. Request ke 24–48 ghante me."))),
      h("p", { class: "note2" }, "💡 Rate kam kyun nahi hai? Bahut si sites 3–5 page aur lambe timer dikhati hain, isliye kaafi log link khulne se pehle hi chale jaate hain. Hum visitor ko sirf 1 page dikhate hain, isliye zyada visit poore hote hain aur har visit ki kamai aapko milti hai.")));

    // kaise
    var how = h("section", { class: "lsec alt", id: "how" }, h("div", { class: "in" }, h("p", { class: "kick2" }, "3 aasan step"), h("h2", null, "Kaise kaam karta hai"),
      h("div", { class: "steps4" }, [["up2_upload", "1. Link daalo", "Koi bhi https link paste karo, chaho to apna naam (alias) rakho."], ["up2_share", "2. Share karo", "Apne group, channel, status, bio ya apne bot me."], ["up2_earn", "3. Kamao", "Visitor captcha + 15 sec ke baad link kholta hai — 1 asli visit."]].map(function (x) {
        var im = new Image(); im.src = "/img/" + x[0] + ".webp?v=1"; im.alt = ""; im.loading = "lazy"; return h("div", { class: "s4" }, im, h("b", null, x[1]), h("p", null, x[2])); }))));

    // 3 tareeke
    var botA = h("a", { class: "lbtn tg", href: "#/signup" }, "Telegram bot");
    var ways = h("section", { class: "lsec", id: "ways" }, h("div", { class: "in" }, h("p", { class: "kick2" }, "Jahan chaaho wahan se"), h("h2", null, "Website, Telegram bot ya API"),
      h("div", { class: "wgrid" },
        h("div", { class: "wc" }, h("i", null, "🌐"), h("b", null, "Website dashboard"), h("p", null, "Link banao, naam rakho, roz ke visits aur kamai dekho, withdraw karo."), h("a", { class: "lbtn ghost", href: "#/signup" }, "Account banao")),
        h("div", { class: "wc" }, h("i", null, "🤖"), h("b", null, "Telegram bot"), h("p", null, "Bot ko link bhejo — turant short. Kai link ek saath, channel post forward karo, /stats, /withdraw."), botA),
        h("div", { class: "wc" }, h("i", null, "🔑"), h("b", null, "Developer API"), h("p", null, "Aam shortener API format — movies / file bot me SHORTLINK_URL aur API key daalo, har link apne aap short."), h("a", { class: "lbtn ghost", href: "#/signup" }, "API key lo")))));
    fetch("/api/bot").then(function (r) { return r.json(); }).then(function (b) { if (b && b.username) { botA.href = "https://t.me/" + b.username; botA.target = "_blank"; botA.rel = "noopener"; botA.textContent = "@" + b.username; } else botA.textContent = "Bot jald aa raha hai"; }).catch(function () { botA.textContent = "Bot jald aa raha hai"; });

    // publisher + advertiser
    var pub = h("section", { class: "lsec alt", id: "pub" }, h("div", { class: "in two" },
      photo("ln_pub", "secp", h("div", null, h("b", null, "🌐 Apni website se bhi kamao"))),
      h("div", null, h("p", { class: "kick2 l" }, "Publisher"), h("h2", { class: "l" }, "Apni website par ASB Links lagao"),
        h("p", { class: "mu" }, "Aapki website / blog par jo bhi download ya bahar wala link hai, wo apne aap ASB Links short link ban jaata hai — aapko ek-ek link banana nahi padta."),
        h("ul", { class: "ck" }, h("li", null, "Full Page Script: 2 line code site me daalo, saare link apne aap short"), h("li", null, "Quick link: /st?api=KEY&url=… kisi bhi button par"), h("li", null, "Sirf chuni hui sites ke link badlo (jaise file wali site)")),
        h("a", { class: "lbtn", href: "#/signup" }, "Publisher code lo →"))));
    var adv = h("section", { class: "lsec", id: "adv" }, h("div", { class: "in two rev" },
      h("div", null, h("p", { class: "kick2 l" }, "Advertiser"), h("h2", { class: "l" }, "Apna ad hamare visitors ko dikhao"),
        h("p", { class: "mu" }, "Apna channel, app, bot ya dukaan promote karo. Aapka ad link kholne wale visitors ke page par dikhta hai."),
        h("ul", { class: "ck" }, h("li", null, "Apne ASB Links balance se ad chalao — alag payment nahi"), h("li", null, h("span", { "data-cpm": "1" }, "$1"), " per 1,000 ad views, kam se kam ", h("span", { "data-advmin": "1" }, "$1")), h("li", null, "Har ad pehle check hota hai — scam / 18+ nahi chalta"), h("li", null, "Views aur clicks dashboard me")),
        h("a", { class: "lbtn", href: "#/signup" }, "Ad lagao →")),
      photo("ln_adv", "secp", h("div", null, h("b", null, "📢 Apna ad lakhon logon tak")))));

    // calculator
    var cv = h("input", { type: "range", min: "100", max: "20000", step: "100", value: "1000", class: "rng", "aria-label": "Roz ke visits" });
    var cvN = h("b", null, "1,000"), cD = h("b", null, "—"), cM = h("b", null, "—"), cMd = h("small", null, ""), RATE = 2;
    function calc() { var v = +cv.value, d = v * RATE / 1000; cvN.textContent = num(v); cD.textContent = usd(d); cM.textContent = usd(d * 30); cMd.textContent = "≈ " + dol(d * 30) + " / mahina"; }
    cv.addEventListener("input", calc); calc();
    var calcSec = h("section", { class: "lsec alt", id: "calc" }, h("div", { class: "in" }, h("p", { class: "kick2" }, "Kamai calculator"), h("h2", null, "Kitna kama sakte ho?"),
      h("div", { class: "calc" }, h("div", { class: "cv" }, h("span", null, "Roz ke asli visits"), cvN), cv,
        h("div", { class: "cres" }, h("div", null, h("small", null, "ROZ"), cD), h("div", { class: "big" }, h("small", null, "MAHINA (30 din)"), cM, cMd)),
        h("p", { class: "mu sm" }, "Sirf asli visits ginte hain. Referral bonus is ke upar alag se."))));

    var faq = [["ASB Links kya hai?", "ASB Rewards ka link shortener. Lamba link daalo, short link lo — jitne asli log kholte hain, utni kamai."],
      ["Visit kab ginta hai?", "Kholne wala captcha code likhta hai, 15 second rukta hai aur Continue dabata hai — tab 1 visit. Ek network se ek link par 24 ghante me 1 visit."],
      ["Visitor ko kitne page dikhte hain?", "Sirf 1 page — captcha, 15 second, Continue. Isi liye log link poora kholte hain."],
      ["Movies bot me kaise lagayein?", "Dashboard → API Settings me key hai. Bot me SHORTLINK_URL = is site ka address aur SHORTLINK_API = aapki key."],
      ["Apni website par kaise lagayein?", "Dashboard → API Settings → Publisher me Full Page Script ka code hai. Use apni site me paste karo."],
      ["Apna ad kaise lagayein?", "Dashboard → Advertise. Title, link aur budget daalo — check hone ke baad ad chalu ho jaata hai. Paisa aapke balance se katta hai."],
      ["Kaunse link mana hain?", "Chori ki movie / gaana / app, 18+, scam, virus. Report hote hi band. Poore rules: /terms"],
      ["Payout kitni der me?", "Withdraw request ke 24–48 ghante me. Pehle Settings me UPI / Bank / wallet ID daalo."]];
    var fq = h("div", { class: "faq2" }); faq.forEach(function (q) { fq.appendChild(h("details", null, h("summary", null, q[0]), h("p", null, q[1]))); });
    var ext = X.landingExtra ? X.landingExtra() : [];                     /* v51: why choose, dashboard / analytics preview, security */
    add(app, [nav, dr, X.annBar ? X.annBar() : null, hero, rates, how, ext[0], ways, ext[1], pub, adv, ext[2], calcSec,
      h("section", { class: "lsec", id: "faq" }, h("div", { class: "in nar" }, h("p", { class: "kick2" }, "FAQ"), h("h2", null, "Zaroori sawaal"), fq)),
      h("section", { class: "lband" }, h("div", { class: "in" }, h("h2", null, "Aaj hi pehla short link banao"), h("p", null, "Free account — 1 minute. Koi card nahi."), h("a", { class: "lbtn big", href: "#/signup" }, "Free account banao →"))),
      h("footer", { class: "lfoot f4" }, h("div", { class: "in" },
        h("div", null, logoEl(), h("p", { class: "mu sm", "data-site": "footer" }, "Link chhota karo. Share karo. Kamao."), h("a", { class: "tgs", href: "#ways", "data-site": "tgSupport" }, "✈️ Telegram")),
        h("div", null, h("b", null, "Product"), h("a", { href: "#/signup" }, "Short link"), h("a", { href: "#ways" }, "Telegram bot"), h("a", { href: "#ways" }, "API"), h("a", { href: "#pub" }, "Publisher"), h("a", { href: "#adv" }, "Advertiser")),
        h("div", null, h("b", null, "Company"), h("a", { href: "/about" }, "About"), h("a", { href: "/blog" }, "Blog / Updates"), h("a", { href: "/guide" }, "Kaise use karein"), h("a", { href: "/help" }, "Help Center"), h("a", { href: "/contact" }, "Contact"), h("a", { href: MAIN_SITE }, "ASB Rewards")),
        h("div", null, h("b", null, "Legal"), h("a", { href: "/terms" }, "Terms & rules"), h("a", { href: "/privacy" }, "Privacy Policy"), h("a", { href: "/disclaimer" }, "Disclaimer"), h("a", { href: "/report" }, "Report Abuse"))),
        h("div", { class: "in cp" }, "© " + new Date().getFullYear() + " ASB Rewards · ASB Links"))]);
    if (X.applySite) X.applySite(app);
    fetch("/api/stats").then(function (r) { return r.json(); }).then(function (s) {
      if (!s || !s.ok) return; n1.textContent = num(s.views) + "+"; n2.textContent = num(s.links != null ? s.links : s.posts) + "+"; n3.textContent = num(s.creators) + "+";
      if (s.ptsPerUsd) PPU = s.ptsPerUsd;
      var s1 = s.short1000Usd != null ? s.short1000Usd : s.per1000Usd; if (!(+s1 > 0)) s1 = RATE || 2; RATE = +s1 || 2; calc();   /* v88: "$undefined" kabhi nahi */
      rateTxt.textContent = "$" + s1; rv.textContent = "$" + s1; rp.textContent = "per 1,000 asli visits · " + num(Math.round(s1 * PPU)) + " pts";
      if (s.refPct != null) rref.textContent = s.refPct + "%"; if (s.minWithdrawUsd != null) rmin.textContent = "$" + s.minWithdrawUsd;
      if (s.minWithdrawUsd != null) [].forEach.call(document.querySelectorAll("[data-min2]"), function (x) { x.previousSibling.textContent = "$" + s.minWithdrawUsd; });
      if (s.advCpm) [].forEach.call(document.querySelectorAll("[data-cpm]"), function (x) { x.textContent = "$" + s.advCpm; });
      if (s.advMin) [].forEach.call(document.querySelectorAll("[data-advmin]"), function (x) { x.textContent = "$" + s.advMin; });
    }).catch(function () {});
  }
  /* ⬅ wapas ASB Rewards (main site) — up.asbrewards.online -> asbrewards.online */
  var MAIN_SITE = /^up\./.test(location.hostname) ? "https://" + location.hostname.slice(3) : "https://asbrewards.online";
  function backMain() { location.href = MAIN_SITE; }
  function linkBtn(t, fn) { var b = h("button", { class: "btn ghost full", on: { click: fn } }, t); b.style.margin = "8px 0 0"; b.style.justifyContent = "flex-start"; return b; }
  function go(sel) { var e = document.querySelector(sel); if (e) e.scrollIntoView({ behavior: "smooth" }); }

  /* ---------- login / signup (v50.4: desktop par do hisse, phone par saaf card) ---------- */
  function authPage(mode) {
    app.textContent = "";
    var nav = h("header", { class: "lnav" }, h("div", { class: "in" }, logoEl(), h("span", { class: "sp" }), X.themeCtl ? X.themeCtl() : null, X.langCtl ? X.langCtl() : null, fsCtl(), h("a", { class: "lbtn ghost", href: "#/" }, "← Home")));
    var em_ = h("input", { class: "inp", type: "email", autocomplete: "email", placeholder: "aap@gmail.com", id: "em" }),
      pw = h("input", { class: "inp", type: "password", autocomplete: mode === "signup" ? "new-password" : "current-password", placeholder: "Kam se kam 6 akshar", id: "pw" }),
      nm = h("input", { class: "inp", type: "text", autocomplete: "nickname", placeholder: "Aapka naam", maxlength: "40", id: "nm" }),
      err = h("p", { class: "err" }), btn = h("button", { class: "btn full" }, mode === "signup" ? "Free account banao →" : "Login karo →");
    var c2 = h("input", { class: "inp", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", placeholder: "6 ank — authenticator app se", id: "c2" }), c2w = h("div", { hidden: true }, h("label", { class: "f", for: "c2" }, "🔐 2-step code"), c2);
    var eyeB = h("button", { type: "button", class: "eye", "aria-label": "Password dikhao", on: { click: function () { pw.type = pw.type === "password" ? "text" : "password"; eyeB.textContent = pw.type === "password" ? "👁" : "🙈"; } } }, "👁");
    var pend = ""; try { pend = localStorage.getItem(PEND) || ""; } catch (e) {}
    /* v58/v59: Google se login sabse upar — same email = wahi account. Email / password wala login ek click ke peeche. */
    var gref = ""; try { gref = localStorage.getItem(REF_KEY) || ""; } catch (e) {}
    var gHost = h("div", { class: "gsi" }), gErr = h("p", { class: "err" }), gCred = "";
    var gc2 = h("input", { class: "inp", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", placeholder: "6 ank — authenticator app se" }), gc2w = h("div", { hidden: true }, h("label", { class: "f" }, "🔐 2-step code"), gc2, h("button", { type: "button", class: "btn full", on: { click: function () { gSend(gCred, gc2.value.trim()); } } }, "Login karo →"));
    var gw = h("div", { class: "gwrap gtop", hidden: true }, gHost, gc2w, gErr, mode === "signup" ? h("p", { class: "mu sm center" }, "Google se account banakar aap 18+ hone aur ", h("a", { href: "/terms", target: "_blank" }, "rules"), " maanne ki baat maante ho.") : null);
    var emw = h("div", { class: "emw" });
    var emT = h("button", { type: "button", class: "btn ghost full emtog", hidden: true, on: { click: function () { emw.hidden = false; emT.hidden = true; (mode === "signup" ? nm : em_).focus(); } } }, mode === "signup" ? "📧 Email se account banao" : "📧 Email / password se login");
    function gSend(cred, code) {
      gErr.textContent = ""; gCred = cred;
      api("POST", "/api/auth/google/gis", { credential: cred, code: code || "", ref: gref, ownerId: owner() }).then(function (r) {
        if (r && r.ok && r.token) { setTok(r.token); ME = null; try { window.__enter88 && window.__enter88(); } catch (e) {} toast(r.fresh ? "✅ Account ban gaya — swagat hai!" : "✅ Google se login ho gaya"); var pd = ""; try { pd = localStorage.getItem(PEND) || ""; } catch (e) {} location.hash = pd ? "#/create" : "#/dash"; route(); return; }
        if (r && (r.error === "need_2fa" || r.error === "bad_code")) { gc2w.hidden = false; gc2.focus(); gErr.textContent = r.error === "bad_code" ? "Code galat — app me naya code dekho" : "Authenticator app ka 6 ank ka code daalo"; return; }
        gErr.textContent = r && r.error === "banned" ? "🚫 Account band hai" : r && r.error === "locked" ? "Bahut galat koshish — 15 minute baad" : "Google login nahi hua — dobara try karo";
      });
    }
    function gRedirectBtn() { gHost.textContent = ""; gHost.appendChild(h("a", { class: "btn ghost full gbtn", href: "/api/auth/google/start?ref=" + encodeURIComponent(gref) + "&o=" + encodeURIComponent(owner() || "") }, h("span", { class: "gic" }, "G"), mode === "signup" ? " Google se account banao" : " Google se login")); }
    fetch("/api/auth/google/on").then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.on) return;                                     // Google band = email form seedha dikhta hai
      gw.hidden = false; emw.hidden = true; emT.hidden = false;
      if (!j.gis || !j.cid) return gRedirectBtn();
      /* v62: "redirect" tareeka — account chunne ke baad Google seedha hamari site par wapas bhejta hai (phone par popup atak jaata tha) */
      var gOpt = null;
      var go2 = function () { try { var o = { client_id: j.cid, auto_select: false, cancel_on_tap_outside: true, itp_support: true };
          if (gOpt && gOpt.login_uri) { o.ux_mode = "redirect"; o.login_uri = gOpt.login_uri; o.nonce = gOpt.nonce; } else { o.ux_mode = "popup"; o.callback = function (x) { if (x && x.credential) gSend(x.credential); }; }
          google.accounts.id.initialize(o);
          /* v73: Google button dabbe se bahar na jaye (kona kat'ta tha) */
          var pw = gw.parentNode && gw.parentNode.clientWidth ? gw.parentNode.clientWidth - parseFloat(getComputedStyle(gw.parentNode).paddingLeft || 0) - parseFloat(getComputedStyle(gw.parentNode).paddingRight || 0) : 300;
          var w = Math.floor(Math.min(400, Math.max(200, Math.min(pw || 300, window.innerWidth - 56, gHost.getBoundingClientRect().width || 9999))));
          google.accounts.id.renderButton(gHost, { type: "standard", theme: "filled_blue", size: "large", text: mode === "signup" ? "signup_with" : "continue_with", shape: "pill", logo_alignment: "center", width: w }); } catch (e) { gRedirectBtn(); } };
      var load2 = function () { if (window.google && google.accounts && google.accounts.id) return go2();
      var sc = document.createElement("script"); sc.src = "https://accounts.google.com/gsi/client"; sc.async = true; sc.onload = go2; sc.onerror = function () { if (j.on && GOKR(j)) gRedirectBtn(); else { gw.hidden = true; emw.hidden = false; emT.hidden = true; } }; document.head.appendChild(sc); };
      api("POST", "/api/auth/google/nonce", { ref: gref }).then(function (n) { if (n && n.ok && n.nonce && /^https:\/\//.test(n.login_uri || "")) gOpt = n; load2(); }, function () { load2(); });
    }).catch(function () {});
    function GOKR(j) { return !!j.redirect; }
    var form = h("form", { class: "acard", on: { submit: function (e) { e.preventDefault(); go_(); } } },
      h("h1", null, mode === "signup" ? "Free account banao" : "Wapas swagat hai 👋"),
      h("p", { class: "mu" }, mode === "signup" ? "1 minute — phir link banao aur har visit par kamao." : "Apne ASB Links dashboard me login karo."),
      pend ? h("div", { class: "pendb" }, "🔗 Aapka link taiyaar rakha hai — account bante hi short link ban jayega.") : null,
      h("div", { class: "tabs" }, h("button", { type: "button", class: mode === "login" ? "on" : "", on: { click: function () { location.hash = "#/login"; } } }, "Login"), h("button", { type: "button", class: mode === "signup" ? "on" : "", on: { click: function () { location.hash = "#/signup"; } } }, "Naya account")),
      gw, emT,
      add(emw, [mode === "signup" ? [h("label", { class: "f", for: "nm" }, "Naam"), nm] : null,
        h("label", { class: "f", for: "em" }, "Email"), em_, h("label", { class: "f", for: "pw" }, "Password"), h("div", { class: "pwr" }, pw, eyeB), c2w,
        mode === "login" ? h("p", { class: "fgt" }, h("a", { href: "#/forgot" }, "Password bhool gaye?")) : null,
        mode === "signup" ? h("p", { class: "agree" }, "Account banakar aap maante hain ki aap 18+ ho aur ", h("a", { href: "/terms", target: "_blank" }, "rules"), " maante ho: chori ka content, 18+, scam, virus wale link nahi.") : null,
        err, btn]) || emw,
      h("p", { class: "center mu sm alt2" }, mode === "signup" ? "Pehle se account hai? " : "Naya ho? ", h("a", { href: mode === "signup" ? "#/login" : "#/signup" }, mode === "signup" ? "Login karo" : "Free account banao")));
    btn.style.marginTop = "16px";
    /* v88 (Asad): har login par captcha code + "sharten padh li" tick — Google, email dono ke liye */
    /* v75 (Asad): login / signup par ab captcha nahi — sirf sharten wala tick. Captcha sirf link kholne wale page par (+/− 3D) */
    var C88 = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", cCode = "", cOk = true;
    /* v73: phone keyboard ke beech value badalne se akshar double ho jaate the ("galat code") — ab sirf milate hain */
    function cNorm(v) { return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1"); }
    var cCv = h("canvas", { class: "c88cv", width: "256", height: "92", "aria-label": "Captcha code" }), cIn = h("input", { class: "inp c88in", maxlength: "12", autocomplete: "off", autocapitalize: "characters", autocorrect: "off", spellcheck: "false", placeholder: "Yahan code likho", "aria-label": "Upar wala code" }),
      cRf = h("button", { type: "button", class: "c88rf", "aria-label": "Naya code", on: { click: function () { cDraw(); } } }, "🔄"), cMsg = h("small", { class: "c88m" }, "Upar wala code likho — robot nahi ho");
    var tick = h("input", { type: "checkbox", id: "agr88" }), tickL = h("label", { class: "t88", for: "agr88" }, tick, h("span", { class: "t88b" }), h("span", null, "Main 18+ hu aur maine ", h("a", { href: "/terms", target: "_blank" }, "Terms"), ", ", h("a", { href: "/privacy", target: "_blank" }, "Privacy"), " aur rules padh liye — sab maanta / maanti hu."));
    var capW = h("div", { class: "c88 nocap" }, tickL);
    function cDraw() { cCode = ""; for (var i = 0; i < 5; i++) cCode += C88.charAt((Math.random() * C88.length) | 0); var x = cCv.getContext("2d"); if (!x) { cOk = true; return; }
      var g = x.createLinearGradient(0, 0, 256, 92); g.addColorStop(0, "#f3eeff"); g.addColorStop(1, "#fff4d6"); x.fillStyle = g; x.fillRect(0, 0, 256, 92);
      for (var k = 0; k < 7; k++) { x.strokeStyle = "hsla(" + ((Math.random() * 360) | 0) + ",70%,55%,.55)"; x.lineWidth = 1.5 + Math.random() * 2; x.beginPath(); x.moveTo(Math.random() * 256, Math.random() * 92); x.bezierCurveTo(Math.random() * 256, Math.random() * 92, Math.random() * 256, Math.random() * 92, Math.random() * 256, Math.random() * 92); x.stroke(); }
      for (var j = 0; j < 5; j++) { x.save(); x.translate(28 + j * 48, 58 + (Math.random() * 14 - 7)); x.rotate((Math.random() - .5) * .6); x.font = "900 " + (40 + ((Math.random() * 8) | 0)) + "px Arial,sans-serif"; x.fillStyle = "hsl(" + (250 + ((Math.random() * 80) | 0)) + ",60%,30%)"; x.fillText(cCode.charAt(j), -14, 0); x.restore(); }
      cIn.value = ""; cOk = false; capW.classList.remove("ok"); cMsg.textContent = "Upar wala code likho — robot nahi ho"; upd88(); }
    cIn.addEventListener("input", function () { var v = cNorm(cIn.value); cOk = v.length >= 5 && v.slice(0, 5) === cNorm(cCode); capW.classList.toggle("ok", cOk);
      cMsg.textContent = cOk ? "✅ Sahi! Ab tick karo aur aage badho" : (v.length >= 5 ? "❌ Galat code — upar dhyan se dekho ya 🔄 dabao" : "Upar wala code likho — robot nahi ho"); upd88(); });
    tick.addEventListener("change", upd88);
    if (gw.parentNode) gw.parentNode.insertBefore(capW, gw); else form.appendChild(capW);
    function ready88() { return cOk && tick.checked; }
    function upd88() { gw.classList.toggle("lk88", !ready88()); }
    function warn88() { var t = !cOk ? capW.querySelector(".c88r") : tickL; t.classList.remove("shk88"); void t.offsetWidth; t.classList.add("shk88"); toast(!cOk ? "🔐 Pehle captcha code bharo" : "☑️ Pehle tick karo — sharten padh li"); if (!cOk) cIn.focus(); }
    var gBlk = h("div", { class: "g88blk", on: { click: function (e) { e.preventDefault(); e.stopPropagation(); warn88(); } } });
    gw.appendChild(gBlk); gw.addEventListener("click", function (e) { if (!ready88()) { e.preventDefault(); e.stopPropagation(); warn88(); } }, true);
    function go_() {
      if (!ready88()) { warn88(); return; }
      err.textContent = ""; btn.disabled = true;
      var body = { email: em_.value.trim(), password: pw.value, ownerId: owner() }; if (!c2w.hidden) body.code = c2.value.trim();
      if (mode === "signup") { body.name = nm.value.trim(); body.agree = true; try { body.ref = localStorage.getItem(REF_KEY) || ""; } catch (e) {} }
      api("POST", mode === "signup" ? "/api/auth/signup" : "/api/auth/login", body).then(function (r) {
        btn.disabled = false;
        if (r && r.error === "need_2fa") { c2w.hidden = false; c2.focus(); err.textContent = "Authenticator app ka 6 ank ka code daalo"; return; }
        if (!r || !r.ok) { err.textContent = r && r.error === "bad_code" ? "Code galat — app me naya code dekho" : r && r.error === "acct_locked" ? "Bahut galat password — 15 minute baad try karo (ya password reset karo)" : r && r.error === "maintenance" ? "🛠 Abhi maintenance chal raha hai — thodi der baad" : em(r); return; }
        setTok(r.token); ME = null; try { window.__enter88 && window.__enter88(); } catch (e) {} toast(r.claimed ? "✅ " + r.claimed + " purane link account me jud gaye" : "✅ Swagat hai!");
        var pd = ""; try { pd = localStorage.getItem(PEND) || ""; } catch (e) {}
        location.hash = pd ? "#/create" : "#/dash"; route();
      });
    }
    var side = h("aside", { class: "aside" }, photo("ln_login", "lgp"),
      h("div", { class: "asx" }, h("h2", null, "Link chhota karo, ", h("span", { class: "gt" }, "har visit par kamao")),
        h("ul", { class: "ck" }, h("li", null, "Visitor ko sirf 1 page — zyada visits poore"), h("li", null, "Website, Telegram bot aur API"), h("li", null, "UPI, wallet, Bank, USDT me payout"), h("li", null, "Naqli click nahi ginte — saaf kamai"))));
    add(app, [nav, h("div", { class: "authx", id: "main" }, side, h("div", { class: "aform" }, form, h("p", { class: "center mu sm" }, h("a", { href: MAIN_SITE }, "⬅ ASB Rewards"))))]);
    if (!emw.hidden) (mode === "signup" ? nm : em_).focus();
  }

  /* ---------- dashboard shell ---------- */
  var NAVS = [["MAIN", [["dash", "◔", "Dashboard"], ["create", "🔗", "Create Link"], ["links", "🎞", "My Links"], ["stats", "📊", "Statistics"], ["api", "⚙", "API"], ["ads", "📢", "Advertise"]]],
    ["EARNINGS", [["earnings", "💵", "Earnings"], ["withdraw", "💸", "Withdraw"], ["ref", "👥", "Referrals"]]], ["ACCOUNT", [["profile", "🛡", "Profile & Security"], ["settings", "👛", "Payment Settings"], ["support", "🎧", "Support"]]]];
  function shell() {
    app.textContent = "";
    var side = h("nav", { class: "side", "aria-label": "Menu" }), menuEl = null;
    var TT = X.t || function (x) { return x; };
    NAVS.forEach(function (g) { side.appendChild(h("h6", null, TT(g[0]))); g[1].forEach(function (x) { side.appendChild(h("button", { class: PAGE === x[0] || (PAGE === "link" && x[0] === "links") ? "on" : "", on: { click: function () { side.classList.remove("on"); location.hash = "#/" + x[0]; } } }, h("i", null, ic(x[1])), TT(x[2]))); }); });
    side.appendChild(h("h6", null, "ASB")); side.appendChild(h("button", { on: { click: function () { location.href = "/help"; } } }, h("i", null, "❓"), TT("Help Center")));
    side.appendChild(h("button", { on: { click: backMain } }, h("i", null, "⬅"), TT("ASB Rewards par wapas")));
    side.addEventListener("click", function (e) { if (e.target === side) side.classList.remove("on"); });
    var balEl = h("span", null, usd(ME.money.available));
    var ava = h("button", { class: "ava", "aria-label": "Account menu", on: { click: function (e) { e.stopPropagation(); toggleMenu(); } } }, (ME.name || ME.email || "A").charAt(0).toUpperCase());
    var top = h("header", { class: "top" }, h("button", { class: "icb", "aria-label": "Menu", on: { click: function () { side.classList.toggle("on"); } } }, "☰"), logoEl("#/dash"),
      h("span", { style: null, class: "sp" }), X.themeCtl ? X.themeCtl() : null, X.langCtl ? X.langCtl() : null, fsCtl(),
      h("span", { class: "bal" }, ic("👛"), " ", balEl), ava);
    top.querySelector(".sp").style.flex = "1";
    function toggleMenu() {
      if (menuEl) { menuEl.remove(); menuEl = null; return; }
      menuEl = h("div", { class: "menu", role: "menu" }, h("div", { class: "who" }, h("span", { class: "ava" }, (ME.name || "A").charAt(0).toUpperCase()), h("div", null, h("b", null, ME.email), h("small", null, "Member since " + new Date(ME.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })))),
        h("button", { on: { click: function () { closeM(); location.hash = "#/profile"; } } }, "👤 Profile & Security"), h("button", { on: { click: function () { closeM(); location.hash = "#/settings"; setTimeout(function () { go("#pwbox"); }, 100); } } }, "🔒 Change Password"),
        h("button", { on: { click: function () { closeM(); location.hash = "#/support"; } } }, "🎫 Support tickets"),
        h("button", { on: { click: function () { closeM(); location.hash = "#/withdraw"; } } }, "👛 Withdraw"), h("button", { on: { click: function () { closeM(); backMain(); } } }, "⬅ ASB Rewards"), h("hr"),
        h("button", { class: "out", on: { click: function () { setTok(""); ME = null; location.hash = "#/"; route(); } } }, "↪ Log out"));
      top.appendChild(menuEl);
    }
    function closeM() { if (menuEl) { menuEl.remove(); menuEl = null; } }
    document.addEventListener("click", function (e) { if (menuEl && !menuEl.contains(e.target)) closeM(); });
    var main = h("main", { class: "pg", id: "main" });
    add(app, [top, h("div", { class: "shell" }, side, main), h("button", { class: "fab", "aria-label": "Create link", on: { click: function () { location.hash = "#/create"; } } }, "+")]);
    if (X.banner) X.banner(main);
    PG[PAGE](main, function (m) { if (m) { ME.money = m; balEl.textContent = usd(m.available); } }, ARG);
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
    if (X.dashExtra) X.dashExtra(main);                                     /* v51: unique visitors, aaj ke clicks, recent activity, top links */
  }
  /* v66: Asad ki 3D tasveerein emoji ki jagah (na mile to emoji hi) */
  var IMG3 = { "🔗": "up_link", "👁": "up_views", "✅": "up_done", "💸": "up_cash", "👥": "up_user", "📈": "up_chart", "$": "up_wallet", "👛": "up_wallet", "✔": "up_done", "💵": "up_cash", "↺": "up_chart" };
  function icImg(ic) { var n = IMG3[ic]; if (!n) return ic; var im = new Image(); im.src = "/img/" + n + ".webp?v=1"; im.alt = ""; im.className = "i3"; im.onerror = function () { im.replaceWith(document.createTextNode(ic)); }; return im; }
  function stat(ic, bg, fg, valEl, label, tag) { var i = h("div", { class: "ic" + (IMG3[ic] ? " hasi" : "") }, icImg(ic)); i.style.background = bg; i.style.color = fg; return h("div", { class: "box stat" }, i, tag ? h("span", { class: "tag" }, "↑ " + tag) : null, valEl, h("small", null, label)); }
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
    var u = h("input", { class: "inp", type: "url", inputmode: "url", maxlength: "2000", placeholder: "https://… (koi bhi link: video, channel, file, app)", id: "su" });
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
    var pd = ""; try { pd = localStorage.getItem(PEND) || ""; } catch (e) {}
    if (/^https?:\/\//i.test(pd)) { u.value = pd; setTimeout(function () { if (!document.body.contains(btn)) return; try { localStorage.removeItem(PEND); } catch (e) {} btn.click(); }, 500); }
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
      var tabsBox = h("div"), tabs = [["🤖 Movies bot", function () { return [h("p", { class: "mu sm" }, "Zyadatar movies / file-store bot me ye 2 setting hoti hain:"), line("SHORTLINK_URL (ya SHORTENER_SITE)", host), line("SHORTLINK_API (ya SHORTENER_API)", r.key)]; }],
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
        (function () {
          var dm = h("input", { class: "inp", placeholder: "Sirf in sites ke link (optional): file-site.com, aapki-site.com", maxlength: "300" });
          var box2 = h("div");
          function fp() { var ds = dm.value.split(/[\s,]+/).map(function (x) { return x.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""); }).filter(function (x) { return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(x); });
            box2.textContent = ""; add(box2, code('<script>var asbLinks = { api: "' + r.key + '"' + (ds.length ? ', domains: ' + JSON.stringify(ds) : "") + ' };</script>\n<script src="' + r.base + '/fp.js" async></script>')); }
          dm.addEventListener("input", fp); fp();
          return h("div", { class: "box" }, h("h3", null, "🌐 Publisher — apni website par lagao"),
            h("p", { class: "mu sm" }, "Ye 2 line apni website ke har page me </body> se pehle paste karo. Website ke bahar wale links (download, Telegram, etc.) apne aap ASB Links short link ban jaayenge — kamai aapke account me."),
            h("label", { class: "f" }, "Kaunse links badlein"), dm, box2,
            h("h3", null, "⚡ Quick link (kisi bhi button par)"), h("p", { class: "mu sm" }, "Button ka link aise banao — kholne par short page aata hai:"),
            code(r.base + "/st?api=" + r.key + "&url=https://example.com/file"));
        })(),
        h("div", { class: "box tgbox" }, h("h3", null, "🤖 Telegram bot se bhi"), h("p", { class: "mu sm" }, r.botTg ? "✅ Aapka Telegram is account se juda hai — bot ke links aur kamai yahin dikhte hain." : "Bot me ye bhejo to bot aur website ek hi account ban jaayenge (bot me pehle se kamai na ho tab):"),
          r.botTg ? null : code("/connect " + r.key), (function () { var a = h("a", { class: "btn sm tgb", target: "_blank", rel: "noopener", href: "#" }, "🤖 Bot kholo"); fetch("/api/bot").then(function (x) { return x.json(); }).then(function (b) { if (b && b.username) { a.href = "https://t.me/" + b.username; a.textContent = "🤖 @" + b.username; } else a.remove(); }).catch(function () { a.remove(); }); return a; })())]);
    }
    api("GET", "/api/me/apikey").then(draw);
  }

  /* ---------- v50.4: 📢 Advertise — apna ad visitor page par ---------- */
  function pAds(main) {
    var box = h("div", null, h("div", { class: "box" }, h("p", { class: "empty" }, "⏳ …")));
    add(main, [h("div", { class: "apih" }, h("h2", null, "📢 Advertise"), h("p", { class: "mu sm" }, "Apna channel, app, bot ya dukaan promote karo — ASB Links ke link kholne wale visitors ko aapka ad dikhega.")), box]);
    var ST = { pending: ["⏳ Check ho raha hai", "pend"], active: ["🟢 Chal raha hai", "act"], done: ["✅ Budget poora", "done"], stopped: ["⏹ Band", "stop"], rejected: ["❌ Mana", "rej"] };
    function draw(r) {
      box.textContent = "";
      if (!r || !r.ok) { box.appendChild(h("div", { class: "box" }, h("p", { class: "empty" }, em(r)))); return; }
      if (!r.on) { box.appendChild(h("div", { class: "box" }, h("p", { class: "empty" }, "Abhi ads band hain."))); return; }
      var ti = h("input", { class: "inp", maxlength: "50", placeholder: "Jaise: Free Fire tips ka Telegram channel" }), tx = h("input", { class: "inp", maxlength: "140", placeholder: "Ek line me batao (optional)" });
      var ur = h("input", { class: "inp", type: "url", inputmode: "url", maxlength: "500", placeholder: "https://t.me/aapka_channel" }), im = h("input", { class: "inp", type: "url", inputmode: "url", maxlength: "500", placeholder: "https://…/photo.jpg (optional)" });
      var bu = h("input", { class: "inp", type: "number", min: String(r.min), step: "0.5", value: String(Math.max(r.min, 1)) }), est = h("p", { class: "mu sm" }), err = h("p", { class: "err" });
      var ag = h("input", { type: "checkbox", id: "adag" }), btn = h("button", { class: "btn full" }, "📢 Ad bhejo (check ke liye)");
      function upd() { var b = Number(bu.value || 0); est.textContent = b > 0 ? "≈ " + num(Math.floor(b / r.cpm * 1000)) + " ad views · aapke balance se " + usd(b) + " (" + dol(b) + ") rakha jayega" : ""; }
      bu.addEventListener("input", upd); upd();
      btn.addEventListener("click", function () {
        err.textContent = ""; if (!ag.checked) { err.textContent = "Rules maanne honge"; return; }
        btn.disabled = true;
        api("POST", "/api/me/ads", { title: ti.value.trim(), text: tx.value.trim(), url: ur.value.trim(), img: im.value.trim(), budget: Number(bu.value || 0), agree: true }).then(function (x) {
          btn.disabled = false;
          if (!x || !x.ok) { err.textContent = x && x.error === "ad_min" ? "Kam se kam " + dol(r.min) + " budget" : em(x); return; }
          toast("✅ Ad bhej diya — check hote hi chalu"); api("GET", "/api/me/ads").then(draw);
        });
      });
      var list = h("div", { class: "adl" });
      if (!r.ads.length) list.appendChild(h("p", { class: "mu sm" }, "Abhi koi ad nahi."));
      r.ads.forEach(function (d) {
        var st = ST[d.status] || [d.status, ""], pct = Math.min(100, Math.round((d.spent || 0) / (d.budget || 1) * 100)), bar = h("i"); bar.style.width = pct + "%";
        list.appendChild(h("div", { class: "adr" }, h("div", { class: "adt" }, h("b", null, d.title), h("span", { class: "adst " + st[1] }, st[0])),
          h("small", { class: "mu" }, d.url), h("div", { class: "bar" }, bar),
          h("small", null, "👁 " + num(d.views) + " views · 👆 " + num(d.clicks) + " clicks · kharch " + dol(d.spent, 3) + " / " + dol(d.budget)), d.note ? h("small", { class: "err" }, d.note) : null,
          (d.status === "pending" || d.status === "active") ? h("button", { class: "btn sm ghost", on: { click: function (e) { if (!confirm("Ad band karein? Bacha paisa balance me wapas aa jayega.")) return; e.currentTarget.disabled = true; api("POST", "/api/me/ads/" + d.id + "/stop").then(function () { api("GET", "/api/me/ads").then(draw); }); } } }, "⏹ Band karo") : null));
      });
      add(box, [h("div", { class: "box apik" }, h("div", { class: "rrow" }, h("div", null, h("small", { class: "mu" }, "Rate"), h("b", null, dol(r.cpm) + " / 1,000 views")), h("div", null, h("small", { class: "mu" }, "Aapka balance"), h("b", null, usd(r.available))), h("div", null, h("small", { class: "mu" }, "Kam se kam"), h("b", null, dol(r.min)))),
          h("p", { class: "mu sm" }, "Paisa aapke ASB Links balance se katta hai. Ad band karo to bacha paisa wapas. Ek IP par ek ad ka 1 ghante me 1 view ginta hai.")),
        h("div", { class: "box" }, h("h3", null, "Naya ad"), h("label", { class: "f" }, "Title"), ti, h("label", { class: "f" }, "Ek line (optional)"), tx, h("label", { class: "f" }, "Ad ka link"), ur, h("label", { class: "f" }, "Photo link (optional)"), im,
          h("label", { class: "f" }, "Budget ($)"), bu, est, h("label", { class: "chk", for: "adag" }, ag, " Ad me 18+, betting, loan, scam, chori ka content nahi hai. Galat ad bina wapsi band ho sakta hai."), err, btn),
        h("div", { class: "box" }, h("h3", null, "Mere ads"), list)]);
    }
    api("GET", "/api/me/ads").then(draw);
  }

  /* ---------- (purana) upload ---------- */
  function pUpload(main) {
    var ti = h("input", { class: "inp", maxlength: "80", placeholder: "Jaise: Aaj ka Free Fire trick 🔥", id: "ti" }), tx = h("textarea", { class: "inp", maxlength: "2000", placeholder: "Kuch likho… (link bhi daal sakte ho)", id: "tx" });
    var lk = h("input", { class: "inp", type: "url", inputmode: "url", maxlength: "500", placeholder: "https://… koi bhi link", id: "lk" });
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
      h("label", { class: "f", for: "ph" }, "🖼 Photo link (optional)"), ph, h("small", { class: "mu" }, "Photo seedha upload nahi hoti — photo ka https link daalo."), prev,
      h("p", { class: "mu sm" }, "Upload karke aap maante ho ki content aapka hai aur aap 18+ ho — betting, loan, fraud mana hai. 21 din account na kholo to links hat jaate hain."), err, btn), out]);
  }

  /* ---------- 4) withdraw ---------- */
  function pWithdraw(main, setMoney) {
    var av = h("b", null, "…"), pe = h("b", null, "…"), dn = h("b", null, "…"), payTxt = h("p", { class: "mu sm" }), amt = h("input", { class: "inp", type: "number", min: "0", step: "0.01", placeholder: "Amount ($) — jaise 5", id: "amt" });
    var err = h("p", { class: "err" }), reqB = h("button", { class: "btn full" }, "→ Request Withdrawal"), hist = h("div", { class: "scrollx" }), minT = h("small", { class: "mu" });
    reqB.style.marginTop = "12px";
    add(main, [h("h2", null, "💸 Withdraw"),
      h("div", { class: "wcards" }, wcard("👛", "#2a1d55", av, "Available Balance", "ready", "● READY"), wcard("🕑", "#3a2a12", pe, "Pending Withdrawn", "proc", "⏳ PROCESSING"), wcard("✔", "#12352a", dn, "Total Withdrawn", "done", "✓ COMPLETE")),
      h("div", { class: "box center" }, h("div", { class: "bigic hasi" }, icImg("💵")), h("h3", null, "Request Withdrawal"), h("p", { class: "mu" }, "Apni kamai apne payment account me nikalo"), payTxt, h("label", { class: "f", for: "amt" }, "Amount (USD · $1 = 10,000 pts)"), amt, minT, err, reqB,
        h("button", { class: "btn ghost full", on: { click: function () { location.hash = "#/settings"; } } }, "⚙ Withdrawal Settings")),
      h("div", { class: "box" }, h("h3", null, "🕑 Processing time"), h("p", { class: "mu" }, "Request ke 24–48 ghante me payment. Chhutti ke din thoda zyada lag sakta hai.")),
      h("div", { class: "box" }, h("div", { class: "bigic hasi" }, icImg("↺")), h("h3", { class: "center" }, "Transaction History"), h("p", { class: "mu center" }, "Aapki saari withdrawal requests aur unka status"), hist,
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
  function wcard(ic, bg, valEl, label, cls, tagTxt) { var i = h("div", { class: "ic" + (IMG3[ic] ? " hasi" : "") }, icImg(ic)); i.style.width = "60px"; i.style.height = "60px"; i.style.borderRadius = "16px"; i.style.display = "grid"; i.style.placeItems = "center"; i.style.fontSize = "1.5rem"; i.style.background = bg;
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

  /* v51: page registry — app51.js naye page yahan jodta hai */
  var PG = { dash: pDash, posts: pPosts, create: pCreate, api: pApi, ads: pAds, withdraw: pWithdraw, ref: pRef, settings: pSettings, support: pSupport };
  window.ASB = { h: h, add: add, api: api, toast: toast, copy: copy, share: share, usd: usd, dol: dol, num: num, em: em, ERR: ERR, ic: ic, stat: stat, chart: chart, logoEl: logoEl, fsCtl: fsCtl, photo: photo,
    route: route, setTok: setTok, tok: tok, PG: PG, me: function () { return ME; }, cfg: function () { return CFG; }, ppu: function () { return PPU; }, mainSite: MAIN_SITE, backMain: backMain };
  if (typeof window.ASB_EXT === "function") { try { X = window.ASB_EXT(window.ASB) || {}; } catch (e) { console.error(e); X = {}; } }
  route();
})();
/* v73 (Asad): website par koi JS galti ho to ASB Links bot se Asad ko khabar (ek page par max 5) — Copyright by - @asbhaibsr */
(function () { try { var n = 0, seen = {};
  function send(m, s, l) { try { m = String(m || ""); if (!m || n >= 5 || seen[m]) return; seen[m] = 1; n++;
    var b = JSON.stringify({ m: m.slice(0, 220), s: String(s || "").slice(0, 120), l: String(l || ""), p: (location.hash || location.pathname).slice(0, 40) });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/cerr", new Blob([b], { type: "application/json" })); else fetch("/api/cerr", { method: "POST", headers: { "Content-Type": "application/json" }, body: b, keepalive: true }); } catch (e) {} }
  window.addEventListener("error", function (e) { if (e && e.message) send(e.message, e.filename, e.lineno + ":" + e.colno); });
  window.addEventListener("unhandledrejection", function (e) { var r = e && e.reason; send(r && (r.stack || r.message) || String(r)); });
} catch (e) {} })();

/* v73 (Asad): login hote hi takda entry — sada simple nahi. Copyright by - @asbhaibsr */
(function () { try {
  var st = document.createElement("style"); st.textContent = "#en88{position:fixed;inset:0;z-index:99999;pointer-events:none;display:grid;place-items:center;overflow:hidden}#en88 .r{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;background:radial-gradient(circle,#2a1670,#0d0b22 70%);box-shadow:0 0 0 2px rgba(233,76,168,.5)}" +
    "#en88 .c{position:relative;text-align:center;color:#fff;font:900 24px/1.2 Inter,system-ui,sans-serif}#en88 .c img{width:88px;height:88px;border-radius:26px;display:block;margin:0 auto 12px;box-shadow:0 0 0 4px rgba(179,155,255,.6),0 0 40px rgba(124,77,255,.8)}#en88 .c small{display:block;font:700 13px/1.3 Inter,system-ui;color:#ffd23f;margin-top:6px}#en88 i{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%}";
  document.head.appendChild(st);
  window.__enter88 = function () { try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; var o = document.createElement("div"); o.id = "en88"; var r = document.createElement("span"); r.className = "r"; o.appendChild(r);
    var c = document.createElement("div"); c.className = "c"; c.innerHTML = '<img src="/img/ln_logo.webp?v=1" alt="">✅ Swagat hai!<small>Ab link banao, har visit par kamao 💸</small>'; o.appendChild(c); document.body.appendChild(o);
    var R = Math.hypot(innerWidth, innerHeight) / 12 + 4;
    r.animate([{ transform: "scale(0)" }, { transform: "scale(" + R + ")", offset: .4 }, { transform: "scale(" + R + ")", offset: .8 }, { transform: "scale(" + R + ")", opacity: 0 }], { duration: 1500, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" });
    c.animate([{ opacity: 0, transform: "translateY(30px) scale(.7)" }, { opacity: 1, transform: "none", offset: .35 }, { opacity: 1, offset: .78 }, { opacity: 0, transform: "scale(1.12)" }], { duration: 1500, delay: 150, easing: "cubic-bezier(.3,1.3,.5,1)", fill: "both" });
    var C = ["#ffd23f", "#b39bff", "#e94ca8", "#22c55e", "#60a5fa"]; for (var i = 0; i < 18; i++) { var p = document.createElement("i"); p.style.background = C[i % 5]; o.appendChild(p); var a = Math.PI * 2 * i / 18, d = 90 + Math.random() * 120;
      p.animate([{ transform: "translate(0,0)", opacity: 0 }, { opacity: 1, offset: .2 }, { transform: "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d + "px) scale(.2)", opacity: 0 }], { duration: 1100, delay: 350, easing: "cubic-bezier(.15,.8,.3,1)", fill: "forwards" }); }
    setTimeout(function () { o.remove(); }, 1800); } catch (e) {} };
} catch (e) {} })();
