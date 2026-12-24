/* Copyright by - @asbhaibsr
   ASB Links v51 — naye dashboard page (My Links, Link details, Statistics, Earnings, Profile & Security, Support tickets, API),
   theme (light / dark), Hinglish / English, landing ke naye hisse, password reset / email verify.
   app.js ke helpers (window.ASB) use karta hai — app.js se PEHLE load hota hai. */
(function () {
  "use strict";
  /* ---------- theme + bhasha (app.js se pehle, taaki page ek baar me sahi rang me khule) ---------- */
  var THK = "asb_theme", LGK = "asb_lang";
  function thGet() { var v = ""; try { v = localStorage.getItem(THK) || ""; } catch (e) {} if (v !== "light" && v !== "dark") v = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"; return v; }
  function thSet(v) { try { localStorage.setItem(THK, v); } catch (e) {} document.documentElement.setAttribute("data-theme", v); var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", v === "light" ? "#F7F6FC" : "#100D20"); }
  thSet(thGet());
  function lgGet() { var v = ""; try { v = localStorage.getItem(LGK) || ""; } catch (e) {} return v === "en" ? "en" : "hi"; }
  document.documentElement.setAttribute("lang", lgGet() === "en" ? "en" : "hi");

  /* Hinglish -> English (menu, heading, button, zaroori line). Hinglish default hai. */
  var EN = {
    "ASB Rewards par wapas": "Back to ASB Rewards", "Payment Settings": "Payment Settings", "Profile & Security": "Profile & Security",
    "Link chhota karo.": "Shorten your link.", "Har visit par kamao.": "Earn on every visit.", "Short karo →": "Shorten →", "Kitna milta hai, saaf-saaf": "Clear payout rates",
    "Kaise kaam karta hai": "How it works", "3 aasan step": "3 easy steps", "Website, Telegram bot ya API": "Website, Telegram bot or API", "Jahan chaaho wahan se": "Use it anywhere",
    "Kitna kama sakte ho?": "How much can you earn?", "Kamai calculator": "Earnings calculator", "Zaroori sawaal": "Frequently asked questions", "Aaj hi pehla short link banao": "Create your first short link today",
    "Free account banao →": "Create free account →", "Free account — 1 minute. Koi card nahi.": "Free account in 1 minute. No card needed.", "Apna lamba link yahan paste karo…": "Paste your long link here…",
    "Login karo →": "Log in →", "Wapas swagat hai 👋": "Welcome back 👋", "Free account banao": "Create a free account", "Naya account": "Sign up", "Password bhool gaye?": "Forgot password?",
    "Kyun ASB Links?": "Why ASB Links?", "Dashboard ki jhalak": "Dashboard preview", "Har click ka hisaab": "Analytics preview", "Aapka paisa aur data surakshit": "Your money and data stay safe",
    "Mere links": "My links", "Naya link": "New link", "Sab folder": "All folders", "Sab din": "All time", "Aaj": "Today", "7 din": "7 days", "30 din": "30 days", "90 din": "90 days",
    "Naye pehle": "Newest", "Purane pehle": "Oldest", "Zyada visits": "Most visits", "Zyada clicks": "Most clicks", "Sirf ⭐": "Only ⭐", "Kai link ek saath": "Bulk shorten", "CSV download": "Download CSV",
    "Dhoondho…": "Search…", "Badlo": "Edit", "Band karo": "Disable", "Chalu karo": "Enable", "Stats": "Stats", "Delete": "Delete", "Save": "Save", "Wapas": "Back",
    "Visitors": "Visitors", "Clicks": "Clicks", "Desh": "Countries", "Device": "Devices", "Kahan se aaye": "Referrers", "Roz ka hisaab": "Daily breakdown",
    "Kamai ka hisaab": "Earnings history", "Kul kamai": "Total earned", "Nikal sakte ho": "Available", "Nikala": "Withdrawn", "Balance sudhaar": "Adjustments", "Ad par kharch": "Ad spend",
    "Support tickets": "Support tickets", "Naya ticket": "New ticket", "Jawab bhejo": "Send reply", "Ticket band karo": "Close ticket", "Khula": "Open", "Jawab aaya": "Replied", "Hal ho gaya": "Resolved",
    "2-step login": "Two-step login", "Login history": "Login history", "Sab device se logout": "Log out of all devices", "Telegram jodo": "Connect Telegram", "Telegram hatao": "Disconnect Telegram",
    "Khabar (Telegram par)": "Notifications (Telegram)", "Bhasha": "Language", "Short domain": "Short domain", "Email verify karo": "Verify email",
    "Naya password banao": "Set a new password", "Reset link bhejo": "Send reset link", "Recent activity": "Recent activity", "Top links": "Top links",
    "Unique visits (paid)": "Unique visits (paid)", "Aaj ke clicks": "Today's clicks", "Aaj ke visitors": "Today's visitors", "Pending": "Pending", "Referral kamai": "Referral earnings",
  };
  function t(x) { return lgGet() === "en" && EN[x] ? EN[x] : x; }


  /* ---------- v52: apni banayi aawaz (WebAudio se — koi sound file / bahar ki site nahi) ---------- */
  var SNK = "asb_snd", ACX = null;
  function sndOn() { try { return localStorage.getItem(SNK) !== "0"; } catch (e) { return true; } }
  function sfx(kind) {
    if (!sndOn()) return;
    try {
      ACX = ACX || new (window.AudioContext || window.webkitAudioContext)(); var c = ACX, t0 = c.currentTime;
      var N = { ok: [[660, 0, .09], [990, .08, .14]], copy: [[880, 0, .07]], coin: [[784, 0, .08], [1175, .07, .1], [1568, .15, .16]], err: [[220, 0, .16], [180, .12, .2]] }[kind] || [[700, 0, .08]];
      N.forEach(function (n) { var o = c.createOscillator(), g = c.createGain(); o.type = kind === "err" ? "square" : "sine"; o.frequency.value = n[0]; g.gain.setValueAtTime(0.0001, t0 + n[1]); g.gain.exponentialRampToValueAtTime(kind === "err" ? 0.05 : 0.12, t0 + n[1] + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]); o.connect(g); g.connect(c.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + 0.02); });
    } catch (e) {}
  }
  window.ASB_SFX = sfx;
  document.addEventListener("DOMContentLoaded", function () {
    var tt = document.getElementById("toast"); if (!tt || !window.MutationObserver) return;
    new MutationObserver(function () { if (!tt.classList.contains("on")) return; var m = tt.textContent || ""; sfx(/^(❌|⚠️|⛔|📶)/.test(m) ? "err" : /taiyaar|ban gay|🎉|💸|Withdraw/i.test(m) ? "coin" : /copy|Copy/.test(m) ? "copy" : "ok"); }).observe(tt, { attributes: true, attributeFilter: ["class"], childList: true });
  });
  window.ASB_EXT = function (A) {
    var h = A.h, add = A.add, api = A.api, toast = A.toast, copy = A.copy, num = A.num, usd = A.usd, dol = A.dol, em = A.em;
    var ERR2 = { blocked_domain: "Ye site band hai (admin ne rok rakhi hai)", ip_url: "IP wale link nahi chalte — domain wala link daalo", unsafe: "Ye link khatarnaak (malware / phishing) mila", bad_link_pw: "Password 3–50 akshar",
      bad_exp: "Expiry kam se kam 5 minute aage", alias_taken: "Ye naam pehle se liya hua hai", bad_alias: "Naam 6–32 akshar: A-Z, 0-9, - aur _", twofa_on: "2-step pehle se chalu hai", bad_code: "Code galat — app me naya code dekho",
      mail_off: "Email abhi band hai (admin ne key nahi daali)", tg_linked: "Telegram pehle se juda hai", maintenance: "🛠 Abhi maintenance chal raha hai — thodi der baad", bad_origin: "Page dobara kholo", expired: "Link purana ho gaya — naya mangao",
      verify_email: "Pehle Profile me email verify karo", acct_locked: "Bahut galat password — 15 minute baad" };
    Object.keys(ERR2).forEach(function (k) { A.ERR[k] = ERR2[k]; });

    /* ---------- chhote helpers ---------- */
    function box() { var b = h.apply(null, ["div", { class: "box" }].concat([].slice.call(arguments))); b.style.marginBottom = "14px"; return b; }
    function loading() { return h("p", { class: "empty" }, "⏳ …"); }
    function emptyState(img, text, btn) { var im = new Image(); im.src = "/img/" + img + ".webp?v=1"; im.alt = ""; im.className = "esi"; return h("div", { class: "estate" }, im, h("p", null, text), btn || null); }
    function modal(title, body, onClose) {
      var bg = h("div", { class: "mdl", role: "dialog", "aria-modal": "true", "aria-label": title });
      var close = function () { bg.remove(); document.removeEventListener("keydown", esc); if (onClose) onClose(); };
      function esc(e) { if (e.key === "Escape") close(); }
      bg.addEventListener("click", function (e) { if (e.target === bg) close(); }); document.addEventListener("keydown", esc);
      add(bg, h("div", { class: "mdlb" }, h("div", { class: "mdlh" }, h("b", null, title), h("button", { class: "icb", "aria-label": "Band karo", on: { click: close } }, "✕")), body));
      document.body.appendChild(bg); var f = bg.querySelector("input,textarea,select,button.btn"); if (f) f.focus(); return close;
    }
    function sw(label, sub, on, cb) {
      var inp = h("input", { type: "checkbox" }); inp.checked = !!on; inp.addEventListener("change", function () { cb(inp.checked, inp); });
      return h("label", { class: "swr" }, h("span", null, h("b", null, label), sub ? h("small", { class: "mu" }, sub) : null), h("span", { class: "sw" }, inp, h("i")));
    }
    function sel(opts, val) { var s = h("select", { class: "inp" }); opts.forEach(function (o) { s.appendChild(h("option", { value: o[0], selected: o[0] === val }, o[1])); }); return s; }
    function dt(ms) { return new Date(ms).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); }
    function d0(ms) { return new Date(ms).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
    function csv(name, rows) {
      var txt = rows.map(function (r) { return r.map(function (c) { c = String(c == null ? "" : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n");
      var a = h("a", { href: URL.createObjectURL(new Blob(["\ufeff" + txt], { type: "text/csv" })), download: name }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
    function bars(list, label) {      // [{k,v}] -> chhoti bar list
      var mx = Math.max.apply(null, [1].concat(list.map(function (x) { return x.v; }))), w = h("div", { class: "blist" });
      if (!list.length) w.appendChild(h("p", { class: "mu sm" }, "Abhi data nahi"));
      list.forEach(function (x) { var b = h("i"); b.style.width = Math.max(2, Math.round(x.v / mx * 100)) + "%"; w.appendChild(h("div", { class: "bl" }, h("span", null, label ? label(x.k) : x.k), h("div", { class: "blb" }, b), h("b", null, num(x.v)))); });
      return w;
    }
    function botBtn() { var a = h("a", { class: "btn sm tgb", target: "_blank", rel: "noopener", href: "#", hidden: true }, "🤖 ASB Links bot"); fetch("/api/bot").then(function (x) { return x.json(); }).then(function (b) { if (b && b.username) { a.href = "https://t.me/" + b.username; a.textContent = "🤖 @" + b.username; a.hidden = false; } }).catch(function () {}); return a; }
    var DEV = { m: "📱 Mobile", d: "💻 Desktop", t: "📟 Tablet" };
    function flag(cc) { if (!/^[A-Z]{2}$/.test(cc) || cc === "XX") return "🌐 Pata nahi"; return String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) + " " + cc; }
    function qrModal(url) {
      var im = new Image(); im.src = "/api/qr?u=" + encodeURIComponent(url); im.alt = "QR code"; im.className = "qrimg";
      modal("📱 QR code", h("div", { class: "center" }, im, h("p", { class: "mu sm" }, url), h("div", { class: "acts" }, h("a", { class: "btn sm", href: im.src, download: "asb-link-qr.svg" }, "⬇ Download"), h("button", { class: "btn sm ghost", on: { click: function () { copy(url); } } }, "🔗 Copy link"))));
    }
    function statsBlock(st, days) {
      var cv = h("canvas", { class: "chart" }), wrap = h("div");
      add(wrap, [h("div", { class: "grid2" }, A.stat("👁", "#1d2b55", "#60a5fa", h("b", null, num(st.v)), t("Visitors")), A.stat("📊", "#2a1d55", "#a78bfa", h("b", null, num(st.c)), t("Clicks"))),
        box(h("h3", null, "📈 " + t("Roz ka hisaab")), cv),
        h("div", { class: "g3" }, box(h("h3", null, "🌍 " + t("Desh")), bars(st.countries, flag)), box(h("h3", null, "📱 " + t("Device")), bars(st.devices, function (k) { return DEV[k] || k; })), box(h("h3", null, "↪ " + t("Kahan se aaye")), bars(st.refs)))]);
      wrap.querySelector(".grid2").style.marginBottom = "14px";
      var all = [], by = {}; st.days.forEach(function (d) { by[d.day] = d; });
      for (var i = days - 1; i >= 0; i--) { var k = new Date(Date.now() + 330 * 60000 - i * 864e5).toISOString().slice(0, 10); all.push({ day: k, views: (by[k] || {}).v || 0, clicks: (by[k] || {}).c || 0 }); }
      setTimeout(function () { A.chart(cv, all); }, 30);
      wrap.csvRows = [["date", "visitors", "clicks"]].concat(all.map(function (d) { return [d.day, d.views, d.clicks]; }));
      return wrap;
    }
    function dayPick(v, cb) { var s = sel([["7", t("7 din")], ["30", t("30 din")]], String(v)); s.addEventListener("change", function () { cb(Number(s.value)); }); return s; }

    /* ---------- 🔗 My Links ---------- */
    function pLinks(main) {
      var q = h("input", { class: "inp", type: "search", placeholder: t("Dhoondho…"), "aria-label": "Search" });
      var fo = sel([["", t("Sab folder")]], ""), dr = sel([["0", t("Sab din")], ["1", t("Aaj")], ["7", t("7 din")], ["30", t("30 din")]], "0");
      var so = sel([["new", t("Naye pehle")], ["old", t("Purane pehle")], ["v", t("Zyada visits")], ["c", t("Zyada clicks")]], "new");
      var fav = h("input", { type: "checkbox", id: "lfav" }), list = h("div", { class: "box" }, loading()), cnt = h("small", { class: "mu" });
      var ALL = [];
      add(main, [h("div", { class: "apih" }, h("h2", null, "🔗 " + t("Mere links")), h("div", { class: "acts" },
          h("a", { class: "btn sm", href: "#/create" }, "＋ " + t("Naya link")), h("button", { class: "btn sm ghost", on: { click: bulk } }, "📋 " + t("Kai link ek saath")),
          h("button", { class: "btn sm ghost", on: { click: function () { csv("asb-links.csv", [["code", "short", "url", "title", "visits", "clicks", "folder", "created", "disabled"]].concat(shown().map(function (l) { return [l.code, l.short, l.link, l.title, l.views, l.clicks, l.folder, new Date(l.at).toISOString(), l.off ? 1 : 0]; }))); } } }, "⬇ " + t("CSV download")))),
        h("div", { class: "box ltool" }, q, fo, dr, so, h("label", { class: "chk", for: "lfav" }, fav, " " + t("Sirf ⭐")), cnt), list]);
      main.querySelector(".ltool").style.marginBottom = "14px";
      [q, fo, dr, so, fav].forEach(function (e) { e.addEventListener(e === q ? "input" : "change", draw); });
      function shown() {
        var s = q.value.trim().toLowerCase(), f = fo.value, d = Number(dr.value), since = d ? Date.now() - d * 864e5 : 0;
        var r = ALL.filter(function (l) { return (!s || (l.title + " " + l.link + " " + l.code).toLowerCase().indexOf(s) >= 0) && (!f || l.folder === f) && (!since || l.at >= since) && (!fav.checked || l.fav); });
        var key = so.value; r.sort(function (a, b) { return key === "old" ? a.at - b.at : key === "v" ? b.views - a.views : key === "c" ? b.clicks - a.clicks : b.at - a.at; });
        return r;
      }
      function draw() {
        list.textContent = ""; var r = shown(); cnt.textContent = num(r.length) + " / " + num(ALL.length);
        if (!ALL.length) { list.appendChild(emptyState("up_link", "Abhi koi link nahi. Pehla link banao — har asli visit par kamai.", h("a", { class: "btn", href: "#/create" }, "🔗 Pehla link banao"))); return; }
        if (!r.length) { list.appendChild(emptyState("up_doc", "Is filter me koi link nahi.")); return; }
        r.slice(0, 300).forEach(function (l) { list.appendChild(row(l)); });
        if (r.length > 300) list.appendChild(h("p", { class: "mu sm center" }, "Pehle 300 dikh rahe hain — search se dhoondho."));
        if (TOTAL > ALL.length) list.appendChild(h("p", { class: "mu sm center" }, "Kul " + num(TOTAL) + " link — yahan naye " + num(ALL.length) + ". Purane link ka stats: Statistics → Top links, ya API v1 se."));
      }
      function row(l) {
        var badges = [l.off ? h("span", { class: "bdg off" }, "⏸ band") : null, l.hidden ? h("span", { class: "bdg red" }, "🚫 admin ne band kiya") : null, l.pw ? h("span", { class: "bdg" }, "🔒 password") : null,
          l.exp ? h("span", { class: "bdg" }, "⏳ " + d0(l.exp)) : null, l.folder ? h("span", { class: "bdg" }, "📁 " + l.folder) : null, l.flag ? h("span", { class: "bdg ye" }, "⚠️ check") : null];
        var star = h("button", { class: "star" + (l.fav ? " on" : ""), "aria-label": "Favorite", on: { click: function () { patch(l, { fav: !l.fav }); } } }, l.fav ? "★" : "☆");
        return h("div", { class: "lrow" + (l.off ? " dim" : "") }, star,
          h("div", { class: "t" }, h("b", null, l.title || l.link.replace(/^https?:\/\//, "").slice(0, 60)), h("a", { class: "sh", href: l.short, target: "_blank", rel: "noopener" }, l.short.replace(/^https?:\/\//, "")),
            h("small", { class: "mu dest" }, "➜ " + l.link.slice(0, 90)), h("div", { class: "bdgs" }, badges),
            h("small", { class: "mu" }, d0(l.at) + " · 👆 " + num(l.clicks) + " clicks · ✅ " + num(l.views) + " paid visits · " + usd(l.views * ((A.cfg() || {}).short1000Usd || 2) / 1000))),
          h("div", { class: "acts" }, h("button", { class: "btn sm", on: { click: function () { copy(l.short, "🔗 Copy ho gaya"); } } }, "Copy"),
            h("button", { class: "btn sm ghost", "aria-label": "QR code", on: { click: function () { qrModal(l.short); } } }, "📱 QR"),
            h("a", { class: "btn sm ghost", href: "#/link/" + encodeURIComponent(l.code) }, "📈 " + t("Stats")),
            h("button", { class: "btn sm ghost", on: { click: function () { edit(l); } } }, "✏️ " + t("Badlo")),
            h("button", { class: "btn sm ghost", on: { click: function () { patch(l, { off: !l.off }); } } }, l.off ? "▶ " + t("Chalu karo") : "⏸ " + t("Band karo")),
            h("button", { class: "btn sm ghost", "aria-label": "Share", on: { click: function () { A.share((l.title || "Ye dekho") + " 👇", l.short); } } }, "📤"),
            h("button", { class: "btn sm ghost", "aria-label": "Delete", on: { click: function () { if (!confirm("Ye link delete karein? Link band ho jayega (ab tak ki kamai account me bachi rahegi).")) return; api("DELETE", "/api/me/links/" + l.code).then(function (x) { if (x && x.ok) { ALL = ALL.filter(function (y) { return y !== l; }); draw(); toast("🗑 Delete ho gaya"); } else toast(em(x)); }); } } }, "🗑")));
      }
      function patch(l, body, done) { api("PATCH", "/api/me/links/" + l.code, body).then(function (x) { if (!x || !x.ok) { toast(em(x)); return; } var i = ALL.indexOf(l); if (i >= 0) ALL[i] = x.link; refreshFolders(); draw(); if (done) done(); toast("✅ Save ho gaya"); }); }
      function edit(l) {
        var ti = h("input", { class: "inp", maxlength: "80", value: l.title }), al = h("input", { class: "inp", maxlength: "32", value: l.code, autocapitalize: "off", spellcheck: "false" });
        var fd = h("input", { class: "inp", maxlength: "30", value: l.folder, placeholder: "Jaise: Movies", list: "fdl" }), fdl = h("datalist", { id: "fdl" });
        FOLD.forEach(function (f) { fdl.appendChild(h("option", { value: f })); });
        var pw = h("input", { class: "inp", type: "text", maxlength: "50", placeholder: l.pw ? "Password laga hai — naya likho ya khaali chhodo" : "Khaali = bina password", autocomplete: "off" }), rmPw = h("input", { type: "checkbox", id: "rmpw" });
        var ex = h("input", { class: "inp", type: "datetime-local" }); if (l.exp) { var d = new Date(l.exp - new Date().getTimezoneOffset() * 60000); ex.value = d.toISOString().slice(0, 16); }
        var ls = h("input", { type: "checkbox", id: "els" }); ls.checked = l.list;
        var err = h("p", { class: "err" }), sv = h("button", { class: "btn full" }, "💾 " + t("Save"));
        var close = modal("✏️ Link badlo", h("div", null, h("label", { class: "f" }, "Title"), ti, h("label", { class: "f" }, "Short naam (alias)"), al, h("small", { class: "mu" }, "Naam badla to purana short link band ho jayega."),
          h("label", { class: "f" }, "📁 Folder"), fd, fdl, h("label", { class: "f" }, "🔒 Password (visitor ko daalna padega)"), pw, l.pw ? h("label", { class: "chk", for: "rmpw" }, rmPw, " Password hatao") : null,
          h("label", { class: "f" }, "⏳ Expiry (is time ke baad link band)"), ex, h("small", { class: "mu" }, "Khaali = kabhi expire nahi."),
          h("label", { class: "chk", for: "els" }, ls, " \"Sabke links\" list me dikhao (title zaroori)"), err, sv));
        sv.addEventListener("click", function () {
          var b = { title: ti.value.trim(), folder: fd.value.trim(), list: ls.checked, exp: ex.value ? new Date(ex.value).getTime() : 0 };
          if (al.value.trim() !== l.code) b.alias = al.value.trim();
          if (rmPw.checked) b.password = ""; else if (pw.value) b.password = pw.value;
          sv.disabled = true;
          api("PATCH", "/api/me/links/" + l.code, b).then(function (x) { sv.disabled = false; if (!x || !x.ok) { err.textContent = em(x); return; } var i = ALL.indexOf(l); if (i >= 0) ALL[i] = x.link; refreshFolders(); draw(); close(); toast("✅ Save ho gaya"); });
        });
      }
      function bulk() {
        var ta = h("textarea", { class: "inp", placeholder: "Har line me ek link (max 50)\nhttps://…\nhttps://…" }), out = h("div"), go = h("button", { class: "btn full" }, "🔗 Sab short karo");
        modal("📋 " + t("Kai link ek saath"), h("div", null, ta, go, out));
        go.addEventListener("click", function () {
          var urls = ta.value.split(/\s+/).filter(function (x) { return /^https?:\/\//i.test(x); }); if (!urls.length) { toast("https:// wale link daalo"); return; }
          go.disabled = true; out.textContent = "⏳ …";
          api("POST", "/api/me/links/bulk", { urls: urls }).then(function (x) {
            go.disabled = false; out.textContent = ""; if (!x || !x.ok) { out.textContent = em(x); return; }
            var ok = x.rows.filter(function (r) { return r.short; }), txt = ok.map(function (r) { return r.short; }).join("\n");
            add(out, [h("p", { class: "ok" }, "✅ " + ok.length + " link bane" + (x.rows.length - ok.length ? " · ❌ " + (x.rows.length - ok.length) + " nahi bane" : "")), h("textarea", { class: "inp", readonly: true }, txt),
              h("div", { class: "acts" }, h("button", { class: "btn sm", on: { click: function () { copy(txt, "Sab copy ho gaye"); } } }, "📋 Sab copy"), h("button", { class: "btn sm ghost", on: { click: function () { csv("asb-bulk.csv", [["url", "short", "error"]].concat(x.rows.map(function (r) { return [r.url, r.short || "", r.error || ""]; }))); } } }, "⬇ CSV")),
              x.rows.filter(function (r) { return r.error; }).map(function (r) { return h("small", { class: "err" }, r.url.slice(0, 60) + " — " + em(r)); })]);
            load();
          });
        });
      }
      var FOLD = [];
      function refreshFolders() { FOLD = []; ALL.forEach(function (l) { if (l.folder && FOLD.indexOf(l.folder) < 0) FOLD.push(l.folder); }); FOLD.sort(); var cur = fo.value; fo.textContent = ""; fo.appendChild(h("option", { value: "" }, t("Sab folder"))); FOLD.forEach(function (f) { fo.appendChild(h("option", { value: f, selected: f === cur }, "📁 " + f)); }); }
      var TOTAL = 0;
      function load() { api("GET", "/api/me/links-all").then(function (r) { if (!r || !r.ok) { list.textContent = ""; list.appendChild(h("p", { class: "empty" }, em(r))); return; } ALL = r.links; TOTAL = r.total || r.links.length; refreshFolders(); draw(); }); }
      load();
    }

    /* ---------- 📈 Link details ---------- */
    function pLink(main, _s, code) {
      var w = h("div", null, loading()), days = 30;
      add(main, [h("a", { class: "back", href: "#/links" }, "← " + t("Wapas")), w]);
      function load() {
        api("GET", "/api/me/links/" + encodeURIComponent(code) + "?days=" + days).then(function (r) {
          w.textContent = ""; if (!r || !r.ok) { w.appendChild(emptyState("up_doc", r && r.error === "not_found" ? "Ye link nahi mila (shayad naam badla ya delete hua)." : em(r), h("a", { class: "btn", href: "#/links" }, "My Links"))); return; }
          var l = r.link, sb = statsBlock(r.stats, days);
          add(w, [h("div", { class: "apih" }, h("h2", null, "📈 " + (l.title || l.code)), h("div", { class: "acts" }, dayPick(days, function (d) { days = d; load(); }), h("button", { class: "btn sm ghost", on: { click: function () { csv("asb-" + l.code + ".csv", sb.csvRows); } } }, "⬇ CSV"))),
            box(h("div", { class: "linkbox" }, h("input", { class: "inp", readonly: true, value: l.short }), h("button", { class: "btn sm", on: { click: function () { copy(l.short); } } }, "Copy"), h("button", { class: "btn sm ghost", on: { click: function () { qrModal(l.short); } } }, "📱 QR")),
              h("p", { class: "mu sm" }, "➜ " + l.link), h("p", { class: "mu sm" }, "Kul: 👆 " + num(l.clicks) + " clicks · ✅ " + num(l.views) + " paid visits" + (l.sus ? " · 🚫 " + num(l.sus) + " naqli roke" : "") + " · banaya " + d0(l.at))), sb]);
        });
      }
      load();
    }

    /* ---------- 📊 Statistics (poora account) ---------- */
    function pStats(main) {
      var w = h("div", null, loading()), days = 30;
      add(main, [h("div", { class: "apih" }, h("h2", null, "📊 Statistics"), h("div", { class: "acts" }, dayPick(days, function (d) { days = d; load(); }))), w]);
      function load() {
        w.textContent = ""; w.appendChild(loading());
        api("GET", "/api/me/analytics?days=" + days).then(function (r) {
          w.textContent = ""; if (!r || !r.ok) { w.appendChild(h("p", { class: "empty" }, em(r))); return; }
          var sb = statsBlock(r.stats, days), top = h("div");
          if (!r.top.length) top.appendChild(h("p", { class: "mu sm" }, "Abhi data nahi"));
          r.top.forEach(function (x, i) { top.appendChild(h("a", { class: "toprow", href: "#/link/" + encodeURIComponent(x.code) }, h("span", null, (i + 1) + ". " + x.code), h("b", null, num(x.v) + " visitors"))); });
          add(w, [sb, box(h("h3", null, "🏆 " + t("Top links")), top), h("button", { class: "btn ghost sm", on: { click: function () { csv("asb-stats.csv", sb.csvRows); } } }, "⬇ CSV download"),
            h("p", { class: "tz" }, "🕑 India time · Visitors = jinhone link kholkar Continue dabaya · paid visits (kamai wale) har network se din me ek hi baar ginte hain")]);
        });
      }
      load();
    }

    /* ---------- 💵 Earnings ---------- */
    function pEarnings(main, setMoney) {
      var w = h("div", null, loading()); add(main, [h("h2", null, "💵 " + t("Kamai ka hisaab")), w]);
      Promise.all([api("GET", "/api/me/stats"), api("GET", "/api/me/ledger"), api("GET", "/api/me/withdrawals")]).then(function (rs) {
        var s = rs[0], led = rs[1], wd = rs[2]; w.textContent = "";
        if (!s || !s.ok) { w.appendChild(h("p", { class: "empty" }, em(s))); return; }
        setMoney(s.money); var m = s.money;
        var cards = h("div", { class: "g3 ecards" }, [[t("Kul kamai"), m.earned], [t("Referral kamai"), m.refEarned], [t("Nikal sakte ho"), m.available], [t("Pending"), m.pending], [t("Nikala"), m.withdrawn], [t("Balance sudhaar"), m.adjust || 0], [t("Ad par kharch"), m.adSpend || 0]].map(function (x) {
          return h("div", { class: "box ec" }, h("small", { class: "mu" }, x[0]), h("b", null, usd(x[1])), h("small", null, dol(x[1], 3))); }));
        var tb = h("tbody"); s.days.slice().reverse().filter(function (d) { return d.views || d.usd; }).forEach(function (d) { tb.appendChild(h("tr", null, h("td", null, d.day), h("td", { class: "v" }, num(d.views)), h("td", null, usd(d.usd)), h("td", null, dol(d.usd, 4)))); });
        if (!tb.children.length) tb.appendChild(h("tr", null, h("td", { colspan: "4", class: "mu" }, "Is mahine abhi kamai nahi")));
        var ll = h("div"); ((led && led.rows) || []).forEach(function (l) { ll.appendChild(h("div", { class: "toprow" }, h("span", null, d0(l.at) + " · " + l.note), h("b", { class: l.usd < 0 ? "neg" : "pos" }, (l.usd > 0 ? "+" : "") + dol(l.usd, 3)))); });
        if (!ll.children.length) ll.appendChild(h("p", { class: "mu sm" }, "Koi sudhaar nahi"));
        var wl = h("div"); ((wd && wd.rows) || []).forEach(function (x) { wl.appendChild(h("div", { class: "toprow" }, h("span", null, d0(x.at) + " · " + (x.method || "") + " · " + x.status), h("b", null, dol(x.usd)))); });
        if (!wl.children.length) wl.appendChild(h("p", { class: "mu sm" }, "Abhi koi withdraw nahi"));
        add(w, [cards, box(h("h3", null, "📅 Is mahine roz ki kamai"), h("div", { class: "scrollx" }, h("table", { class: "tbl" }, h("thead", null, h("tr", null, h("th", null, "DATE"), h("th", null, "PAID VISITS"), h("th", null, "POINTS"), h("th", null, "USD"))), tb)),
            h("button", { class: "btn ghost sm", on: { click: function () { csv("asb-earnings.csv", [["date", "paid_visits", "usd"]].concat(s.days.map(function (d) { return [d.day, d.views, d.usd]; }))); } } }, "⬇ CSV")),
          h("div", { class: "g2" }, box(h("h3", null, "🧾 " + t("Balance sudhaar")), ll), box(h("h3", null, "💸 Withdraw history"), wl, h("a", { class: "btn sm", href: "#/withdraw" }, "💸 Withdraw karo")))]);
      });
    }

    /* ---------- 🛡 Profile & Security ---------- */
    function pProfile(main) {
      var w = h("div", null, loading()); add(main, [h("h2", null, "🛡 " + t("Profile & Security")), w]);
      function load() { api("GET", "/api/me/security").then(draw); }
      function draw(r) {
        w.textContent = ""; if (!r || !r.ok) { w.appendChild(h("p", { class: "empty" }, em(r))); return; }
        var isBot = /@t\.links$/.test(r.email);
        // email (v52: koi email service nahi — reset / alert Telegram bot se)
        var ev = box(h("h3", null, "📧 Login email"), h("p", null, isBot ? "Ye account Telegram bot se bana hai." : r.email),
          h("p", { class: "mu sm" }, r.tg ? "✅ Password bhoolne par reset link aapke ASB Links bot par aayega (bot me /reset bhi chalta hai)." : "⚠️ Telegram nahi juda — password bhoolne par reset ka koi raasta nahi. Neeche \"Telegram jodo\" zaroor karo."));
        // 2FA
        var tf = box(h("h3", null, "🔐 " + t("2-step login")), h("p", { class: "mu sm" }, "Login par password ke saath phone ki authenticator app (koi bhi 2-step / TOTP app) ka 6 ank ka code bhi lagega."));
        if (r.twofa) add(tf, [h("p", null, h("span", { class: "bdg grn" }, "✅ Chalu hai")), h("button", { class: "btn sm ghost", on: { click: function () {
          var c = h("input", { class: "inp", inputmode: "numeric", maxlength: "6", placeholder: "Code ya password" }), b = h("button", { class: "btn full" }, "2-step band karo");
          var close = modal("2-step band karein?", h("div", null, h("p", { class: "mu sm" }, "App ka code ya apna password daalo."), c, b));
          b.addEventListener("click", function () { var v = c.value.trim(); api("POST", "/api/me/2fa/disable", /^\d{6}$/.test(v) ? { code: v } : { password: v }).then(function (x) { if (x && x.ok) { close(); toast("2-step band"); load(); } else toast(em(x)); }); });
        } } }, "Band karo")]);
        else add(tf, h("button", { class: "btn sm", on: { click: function (e) {
          e.currentTarget.disabled = true;
          api("POST", "/api/me/2fa/setup").then(function (x) {
            if (!x || !x.ok) { toast(em(x)); return; }
            var im = new Image(); im.alt = "2FA QR"; im.className = "qrimg"; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x.svg);
            var c = h("input", { class: "inp", inputmode: "numeric", maxlength: "6", placeholder: "App ka 6 ank ka code", autocomplete: "one-time-code" }), b = h("button", { class: "btn full" }, "✅ Chalu karo"), er = h("p", { class: "err" });
            var close = modal("🔐 2-step login chalu karo", h("div", null, h("p", { class: "mu sm" }, "1. Authenticator app kholo → + → QR scan karo (ya code likho)."), im, h("div", { class: "linkbox" }, h("input", { class: "inp mono", readonly: true, value: x.secret }), h("button", { class: "btn sm", on: { click: function () { copy(x.secret); } } }, "Copy")),
              h("p", { class: "mu sm" }, "2. App me jo 6 ank aaye, yahan daalo:"), c, er, b), load);
            b.addEventListener("click", function () { api("POST", "/api/me/2fa/enable", { code: c.value.trim() }).then(function (y) { if (y && y.ok) { close(); toast("🔐 2-step login chalu"); } else er.textContent = em(y); }); });
          });
        } } }, "🔐 Chalu karo"));
        // sessions
        var lg = h("div"); r.logins.forEach(function (x) { lg.appendChild(h("div", { class: "toprow" }, h("span", null, (x.me ? "🟢 " : "") + x.ua + (x.c ? " · " + flag(x.c) : "")), h("small", { class: "mu" }, dt(x.at) + (x.me ? " · ye device" : "")))); });
        if (!r.logins.length) lg.appendChild(h("p", { class: "mu sm" }, "Abhi koi record nahi"));
        var ss = box(h("h3", null, "🖥 " + t("Login history")), lg, h("button", { class: "btn sm ghost", on: { click: function () { if (!confirm("Saare device (ye wala bhi) se logout karein? Is device par naya login apne aap ho jayega.")) return; api("POST", "/api/me/logout-all").then(function (x) { if (x && x.ok) { A.setTok(x.token); toast("✅ Baaki sab device se logout"); load(); } else toast(em(x)); }); } } }, "↪ " + t("Sab device se logout")));
        // telegram
        var tg = box(h("h3", null, "🤖 Telegram"));
        if (r.tg) add(tg, [h("p", null, h("span", { class: "bdg grn" }, "✅ Juda hai"), r.tgUser ? " @" + r.tgUser : ""), h("p", { class: "mu sm" }, "Login alert, withdraw status, milestone aur roz ka hisaab Telegram par aata hai."),
          isBot ? null : h("button", { class: "btn sm ghost", on: { click: function () { if (!confirm("Telegram hataayein?")) return; api("POST", "/api/me/tg/disconnect").then(function () { load(); }); } } }, t("Telegram hatao"))]);
        else add(tg, [h("p", { class: "mu sm" }, "Bot ke saath jodo — ek hi account, bot me bhi links / stats / withdraw, aur security alert."), h("button", { class: "btn sm", on: { click: function () {
          api("POST", "/api/me/tg/code").then(function (x) {
            if (!x || !x.ok) { toast(em(x)); return; }
            var cmd = "/link " + x.code;
            modal("🤖 " + t("Telegram jodo"), h("div", null, h("p", null, "1. Bot kholo" + (x.bot ? " (@" + x.bot + ")" : "")), x.bot ? h("a", { class: "btn sm tgb", href: "https://t.me/" + x.bot, target: "_blank", rel: "noopener" }, "🤖 Bot kholo") : null,
              h("p", null, "2. Ye bhejo (10 minute tak):"), h("div", { class: "linkbox" }, h("input", { class: "inp mono", readonly: true, value: cmd }), h("button", { class: "btn sm", on: { click: function () { copy(cmd); } } }, "Copy")),
              h("p", { class: "mu sm" }, "Ek Telegram se ek hi account jud sakta hai. Jud jaane ke baad ye page dobara kholo.")), load);
          });
        } } }, "🤖 " + t("Telegram jodo"))]);
        // notifications + language + domain
        var np = r.np;
        function savePrefs(b, inp) { api("POST", "/api/me/prefs", b).then(function (x) { if (x && x.ok) toast("✅ Save"); else { if (inp) inp.checked = !inp.checked; toast(em(x)); } }); }
        var pr = box(h("h3", null, "🔔 " + t("Khabar (Telegram par)")),
          sw("🌙 Roz ka hisaab", "Raat 9 baje (jis din visit aaye)", np.daily, function (v, i) { np.daily = v; savePrefs({ np: np }, i); }),
          sw("📅 Hafte ka report", "Har Sunday", np.weekly, function (v, i) { np.weekly = v; savePrefs({ np: np }, i); }),
          sw("🎯 Link milestone", "100, 1,000, 10,000, 1 lakh visits par", np.milestone, function (v, i) { np.milestone = v; savePrefs({ np: np }, i); }),
          h("p", { class: "mu sm" }, "Login alert, password badalna aur withdraw status hamesha aate hain (security ke liye)."));
        var lgS = sel([["hi", "Hinglish"], ["en", "English"]], lgGet()); lgS.addEventListener("change", function () { setLang(lgS.value); savePrefs({ lang: lgS.value }); });
        var opt = box(h("h3", null, "🌐 " + t("Bhasha")), lgS, h("p", { class: "mu sm" }, "Website aur bot dono ki bhasha."),
          sw("🔊 Aawaz", "Copy, link banne aur galti par chhoti aawaz (isi phone / browser par)", sndOn(), function (v) { try { localStorage.setItem(SNK, v ? "1" : "0"); } catch (e) {} if (v) sfx("ok"); }));
        if (r.domains && r.domains.length) {
          var dS = sel([["", "Default (" + location.host + ")"]].concat(r.domains.map(function (d) { return [d, d.replace(/^https:\/\//, "")]; })), r.dom);
          dS.addEventListener("change", function () { savePrefs({ domain: dS.value }); });
          add(opt, [h("h3", null, "🔗 " + t("Short domain")), dS, h("p", { class: "mu sm" }, "Naye short link isi domain par banenge (purane bhi dono par chalte hain).")]);
        }
        add(w, [h("div", { class: "g2" }, ev, tf), h("div", { class: "g2" }, tg, pr), h("div", { class: "g2" }, ss, opt), h("a", { class: "btn ghost sm", href: "#/settings" }, "👛 Payment settings / password badlo")]);
      }
      load();
    }

    /* ---------- 🎧 Support tickets ---------- */
    var TST = { open: ["🟡 " + t("Khula"), "ye"], pending: ["🟢 " + t("Jawab aaya"), "grn"], resolved: ["✅ " + t("Hal ho gaya"), ""] };
    function pSupport(main) {
      var w = h("div", null, loading()), url = (A.cfg() || {}).support || "";
      add(main, [h("div", { class: "apih" }, h("h2", null, "🎧 " + t("Support tickets")), h("div", { class: "acts" }, h("button", { class: "btn sm", on: { click: newT } }, "＋ " + t("Naya ticket")), url ? h("a", { class: "btn sm ghost", href: url, target: "_blank", rel: "noopener" }, "✈️ Telegram") : null, h("a", { class: "btn sm ghost", href: "/help" }, "❓ Help Center"))), w]);
      function newT() {
        var su = h("input", { class: "inp", maxlength: "60", placeholder: "Jaise: Withdraw nahi aaya" }), tx = h("textarea", { class: "inp", maxlength: "2000", placeholder: "Poori baat likho — link, amount, date…" }), im = h("input", { class: "inp", type: "url", placeholder: "Screenshot ka https link (optional)" });
        var lk = h("input", { class: "inp", maxlength: "300", placeholder: "Link jiske baare me hai (optional)" }), er = h("p", { class: "err" }), b = h("button", { class: "btn full" }, "📨 Bhejo");
        var close = modal("🎫 " + t("Naya ticket"), h("div", null, h("label", { class: "f" }, "Vishay"), su, h("label", { class: "f" }, "Baat"), tx, h("label", { class: "f" }, "Screenshot"), im, h("small", { class: "mu" }, "Photo seedha upload nahi hoti — photo ka https link daalo. ASB Links bot me photo seedha bhej sakte ho (/support caption ke saath)."), h("label", { class: "f" }, "Link"), lk, er, b));
        b.addEventListener("click", function () { b.disabled = true; api("POST", "/api/me/tickets", { subject: su.value, text: tx.value, img: im.value.trim(), link: lk.value.trim() }).then(function (x) { b.disabled = false; if (!x || !x.ok) { er.textContent = x && x.error === "too_many_tickets" ? "Pehle ke 5 ticket abhi khule hain" : em(x); return; } close(); toast("🎫 Ticket " + x.ticket.id + " ban gaya"); load(); }); });
      }
      function view(tk) {
        var msgs = h("div", { class: "msgs" }); tk.msgs.forEach(function (m) { msgs.appendChild(h("div", { class: "msg " + (m.from === "admin" ? "adm" : "me") }, h("small", { class: "mu" }, (m.from === "admin" ? "🛠 ASB Links team" : "👤 Aap") + " · " + dt(m.at)), h("p", null, m.text || ""), m.img ? h("a", { href: m.img, target: "_blank", rel: "noopener noreferrer" }, "🖼 Screenshot") : null, m.tgImg ? h("small", { class: "mu" }, "🖼 Telegram photo (team ko dikhti hai)") : null)); });
        var tx = h("textarea", { class: "inp", maxlength: "2000", placeholder: "Jawab likho…" }), b = h("button", { class: "btn sm" }, "📨 " + t("Jawab bhejo"));
        var close = modal("🎫 " + tk.id + " · " + tk.subject, h("div", null, h("p", null, h("span", { class: "bdg " + (TST[tk.status] || [])[1] }, (TST[tk.status] || [tk.status])[0])), msgs, tk.status !== "resolved" ? [tx, h("div", { class: "acts" }, b, h("button", { class: "btn sm ghost", on: { click: function () { api("POST", "/api/me/tickets/" + tk.id, { close: true }).then(function () { close(); load(); }); } } }, "✅ " + t("Ticket band karo")))] : null));
        b.addEventListener("click", function () { b.disabled = true; api("POST", "/api/me/tickets/" + tk.id, { text: tx.value }).then(function (x) { b.disabled = false; if (x && x.ok) { close(); toast("✅ Bhej diya"); load(); } else toast(em(x)); }); });
      }
      function load() {
        api("GET", "/api/me/tickets").then(function (r) {
          w.textContent = ""; if (!r || !r.ok) { w.appendChild(h("p", { class: "empty" }, em(r))); return; }
          var bx = h("div", { class: "box" });
          if (!r.rows.length) bx.appendChild(emptyState("up_done", "Koi ticket nahi. Dikkat ho to \"Naya ticket\" dabao — jawab yahin aur Telegram par aata hai."));
          r.rows.forEach(function (tk) { var st = TST[tk.status] || [tk.status, ""]; bx.appendChild(h("button", { class: "trow", on: { click: function () { view(tk); } } }, h("b", null, tk.id + " · " + tk.subject), h("span", { class: "bdg " + st[1] }, st[0]), h("small", { class: "mu" }, dt(tk.upd) + " · " + tk.msgs.length + " message"))); });
          w.appendChild(bx);
        });
      }
      load();
    }

    /* ---------- 🔑 API (key sirf banate waqt dikhti hai) ---------- */
    function pApi(main) {
      var w = h("div", null, loading()), NEWKEY = "";
      add(main, [h("div", { class: "apih" }, h("h2", null, "🔑 API"), h("p", { class: "mu sm" }, "Movies bot, file bot, apni website ya app se short link banao — kamai isi account me.")), w]);
      function code(txt) { var pre = h("pre", { class: "code" }, txt); return h("div", { class: "codew" }, pre, h("button", { class: "btn sm ghost cpy", on: { click: function () { copy(txt); } } }, "Copy")); }
      function line(lbl, v) { return [h("label", { class: "f" }, lbl), h("div", { class: "linkbox" }, h("input", { class: "inp", readonly: true, value: v }), h("button", { class: "btn sm", on: { click: function () { copy(v); } } }, "Copy"))]; }
      function draw(r) {
        w.textContent = ""; if (!r || !r.ok) { w.appendChild(h("p", { class: "empty" }, em(r))); return; }
        var K = NEWKEY || "YOUR_API_KEY", base = r.base || location.origin, host = String(base).replace(/^https?:\/\//, ""), c = r.cfg || { on: true, list: false, read: true };
        function save(b, inp) { api("POST", "/api/me/apicfg", b).then(function (x) { if (x && x.ok) { c = x.cfg; toast("✅ Save"); } else { if (inp) inp.checked = !inp.checked; toast(em(x)); } }); }
        function newKey(btn) { if (r.has && !confirm("Nayi key banayein? Purani key turant band ho jayegi — bot me nayi key daalni padegi.")) return; btn.disabled = true; api("POST", "/api/me/apikey/new").then(function (x) { btn.disabled = false; if (x && x.ok) { NEWKEY = x.key; api("GET", "/api/me/apikey").then(draw); } else toast(em(x)); }); }
        var keyBox = box(h("div", { class: "apist" }, h("span", { class: "dot " + (c.on ? "on" : "") }), h("b", null, c.on ? "API chalu hai" : "API band hai"), h("span", { class: "sp" }), h("small", { class: "mu" }, "Aaj " + num(r.today || 0) + " / " + num(r.daily) + " naye link")), h("h3", null, "Aapki API key"));
        if (NEWKEY) add(keyBox, [h("div", { class: "keynew" }, h("p", null, "✅ Nayi key ban gayi — copy karke bot me daalo. Ye baad me bhi yahan \u201c👁 Dikhao\u201d se mil jayegi."), h("div", { class: "linkbox" }, h("input", { class: "inp mono", readonly: true, value: NEWKEY }), h("button", { class: "btn sm", on: { click: function () { copy(NEWKEY, "🔑 Key copy ho gayi"); } } }, "Copy")))]);
        else if (r.has && r.canShow) {        // v56: apni key dekho + copy (taala-band rakhi hai, sirf aapko dikhti hai)
          var ki = h("input", { class: "inp mono", readonly: true, value: "•••••••••••••••••••••••••••••••••••" + r.last4 }), shownK = "";
          function getK() { return shownK ? Promise.resolve(shownK) : api("POST", "/api/me/apikey/show").then(function (x) { if (x && x.ok) { shownK = x.key; return shownK; } toast(em(x)); return ""; }); }
          var eye = h("button", { class: "btn sm ghost", on: { click: function (e) { var b = e.currentTarget; if (shownK && ki.value === shownK) { ki.value = "•••••••••••••••••••••••••••••••••••" + r.last4; b.textContent = "👁 Dikhao"; return; } getK().then(function (k) { if (k) { ki.value = k; b.textContent = "🙈 Chhupao"; K = k; } }); } } }, "👁 Dikhao");
          add(keyBox, [h("div", { class: "linkbox" }, ki, eye, h("button", { class: "btn sm", on: { click: function () { getK().then(function (k) { if (k) copy(k, "🔑 Key copy ho gayi"); }); } } }, "📋 Copy")),
            h("p", { class: "mu sm" }, "🔒 Key kisi ko mat do — is key se koi bhi aapke account par link bana sakta hai. Galti se kisi ko di ho to \u201cNayi key banao\u201d dabao, purani turant band." + (r.at ? " Bani: " + d0(r.at) : ""))]);
        }
        else if (r.has) add(keyBox, [h("div", { class: "linkbox" }, h("input", { class: "inp mono", readonly: true, value: "•••••••••••••••••••••••••••••••••••" + r.last4 }), h("span", { class: "bdg" }, r.at ? "bani " + d0(r.at) : "")), h("p", { class: "mu sm" }, "Ye purani key dobara nahi dikh sakti. \u201cNayi key banao\u201d dabao — nayi key hamesha yahan dikhegi aur copy hogi (purani band ho jayegi, bot me nayi daalni hogi).")]);
        else add(keyBox, h("p", { class: "mu sm" }, "Abhi koi key nahi."));
        add(keyBox, h("div", { class: "acts" }, h("button", { class: "btn sm", on: { click: function (e) { newKey(e.currentTarget); } } }, r.has ? "♻️ Nayi key banao" : "🔑 Key banao"),
          r.has ? h("button", { class: "btn sm ghost", on: { click: function () { if (!confirm("Key band karein? Is key se koi link nahi banega.")) return; api("POST", "/api/me/apikey/revoke").then(function () { NEWKEY = ""; api("GET", "/api/me/apikey").then(draw); toast("Key band"); }); } } }, "⛔ Key band karo") : null));
        // usage
        var u = (r.usage || []).slice().reverse(), mx = Math.max.apply(null, [1].concat(u.map(function (x) { return x.calls || 0; }))), ub = h("div", { class: "ubars" });
        u.forEach(function (x) { var ok = (x.calls || 0) - (x.err || 0), i = h("i"), j = h("i", { class: "bad" }); i.style.height = Math.round(ok / mx * 100) + "%"; j.style.height = Math.round((x.err || 0) / mx * 100) + "%"; ub.appendChild(h("div", { class: "ub", title: x.day + ": " + ok + " ok, " + (x.err || 0) + " error" }, j, i, h("small", null, String(x.day).slice(8)))); });
        add(w, [keyBox,
          box(h("h3", null, "⚙️ Settings"), sw("API chalu", "Band = is key se naye link nahi (purane chalte rahenge).", c.on, function (v, i) { save({ on: v }, i); }),
            sw("Padhne ki ijazat (read scope)", "API v1 se apne links aur stats padhna.", c.read !== false, function (v, i) { save({ read: v }, i); })),
          box(h("h3", null, "📊 Pichhle 14 din ka istemal"), u.length ? ub : h("p", { class: "mu sm" }, "Abhi koi istemal nahi"), h("p", { class: "mu sm" }, "Hara = sahi, laal = error. Limit: 60 request / minute, " + num(r.daily) + " naye link / din.")),
          box(h("h3", null, "🤖 Movies / file bot"), h("p", { class: "mu sm" }, "Zyadatar bot me ye 2 setting:"), line("SHORTLINK_URL", host), line("SHORTLINK_API", K),
            h("h3", null, "🌐 Seedha link (aam shortener format)"), code(base + "/api?api=" + K + "&url=https://example.com/file"), h("p", { class: "mu sm" }, "Optional: &alias=naam · &title=… · &format=text")),
          box(h("h3", null, "📘 API v1 (developers)"), h("p", { class: "mu sm" }, "Header: Authorization: Bearer KEY (ya X-API-Key). Idempotency-Key header se dobara bhejne par wahi jawab."),
            code("curl -X POST " + base + "/api/v1/shorten \\\n  -H \"Authorization: Bearer " + K + "\" \\\n  -H \"Content-Type: application/json\" \\\n  -H \"Idempotency-Key: order-123\" \\\n  -d '{\"url\":\"https://example.com\",\"alias\":\"my-link\",\"title\":\"Hello\"}'"),
            code("GET " + base + "/api/v1/links?limit=50\nGET " + base + "/api/v1/links/CODE/stats?days=30\nGET " + base + "/api/v1/me")),
          box(h("h3", null, "🌐 Publisher — apni website par"), h("p", { class: "mu sm" }, "Ye 2 line website ke har page me </body> se pehle — bahar wale link apne aap short:"), code('<script>var asbLinks = { api: "' + K + '" };</script>\n<script src="' + base + '/fp.js" async></script>'),
            h("h3", null, "⚡ Quick link"), code(base + "/st?api=" + K + "&url=https://example.com/file")),
          !NEWKEY && r.has ? h("p", { class: "mu sm" }, "Code me YOUR_API_KEY ki jagah apni key daalo (nayi key banate hi yahan apne aap bhar jayegi).") : null,
          box(h("h3", null, "🤖 Telegram bot"), h("p", { class: "mu sm" }, r.botTg ? "✅ Aapka Telegram is account se juda hai." : "Bot aur website ko ek account banane ke liye: Profile & Security → Telegram jodo."), h("a", { class: "btn sm ghost", href: "#/profile" }, "🛡 Profile & Security"))]);
      }
      api("GET", "/api/me/apikey").then(draw);
    }

    /* ---------- dashboard ke naye card ---------- */
    function dashExtra(main) {
      var w = h("div"); main.insertBefore(w, main.children[3] || null);
      Promise.all([api("GET", "/api/me/analytics?days=1"), api("GET", "/api/me/analytics?days=30"), api("GET", "/api/me/links-all"), api("GET", "/api/me/withdrawals")]).then(function (rs) {
        var d1 = rs[0], d30 = rs[1], ls = rs[2], wd = rs[3], m = (A.me() || {}).money || {};
        if (!d1 || !d1.ok) return;
        var links = (ls && ls.links) || [];
        add(w, h("div", { class: "grid4" },
          A.stat("🔗", "#1d2b55", "#60a5fa", h("b", null, num(ls && ls.total != null ? ls.total : links.length)), "Total links"), A.stat("👆", "#2a1d55", "#a78bfa", h("b", null, num(d1.stats.c)), t("Aaj ke clicks")),
          A.stat("👁", "#123524", "#4ade80", h("b", null, num(d1.stats.v)), t("Aaj ke visitors")), A.stat("✅", "#3a2a12", "#f5b81c", h("b", null, num(m.linkVisits || 0)), t("Unique visits (paid)")),
          A.stat("💸", "#2a1d55", "#a78bfa", h("b", null, usd(m.available)), "Available"), A.stat("⏳", "#3a2a12", "#f5b81c", h("b", null, usd(m.pending)), t("Pending")),
          A.stat("👥", "#123524", "#4ade80", h("b", null, usd(m.refEarned)), t("Referral kamai")), A.stat("📈", "#1d2b55", "#60a5fa", h("b", null, num(d30.stats.v)), "Visitors (30 din)")));
        var act = [];
        links.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 4).forEach(function (l) { act.push([l.at, "🔗 Naya link: " + (l.title || l.code)]); });
        ((wd && wd.rows) || []).slice(0, 3).forEach(function (x) { act.push([x.at, "💸 Withdraw " + dol(x.usd) + " · " + x.status]); });
        act.sort(function (a, b) { return b[0] - a[0]; });
        var al = h("div"); act.slice(0, 6).forEach(function (x) { al.appendChild(h("div", { class: "toprow" }, h("span", null, x[1]), h("small", { class: "mu" }, dt(x[0])))); });
        if (!act.length) al.appendChild(h("p", { class: "mu sm" }, "Abhi kuch nahi — pehla link banao"));
        var tl = h("div"), code2 = {}; links.forEach(function (l) { code2[l.code] = l; });
        (d30.top || []).slice(0, 5).forEach(function (x, i) { var l = code2[x.code]; tl.appendChild(h("a", { class: "toprow", href: "#/link/" + encodeURIComponent(x.code) }, h("span", null, (i + 1) + ". " + (l && l.title ? l.title : x.code)), h("b", null, num(x.v)))); });
        if (!tl.children.length) tl.appendChild(h("p", { class: "mu sm" }, "30 din me abhi visit nahi"));
        add(w, h("div", { class: "g2" }, box(h("h3", null, "🕑 " + t("Recent activity")), al), box(h("h3", null, "🏆 " + t("Top links") + " (30 din)"), tl, h("a", { class: "btn sm ghost", href: "#/stats" }, "📊 Poore stats"))));
        w.querySelector(".grid4").style.marginBottom = "14px";
      });
    }

    /* ---------- site settings (admin ka site editor) + announcement ---------- */
    var SITE = null, SITEP = null;
    function site() { if (!SITEP) SITEP = fetch("/api/site").then(function (r) { return r.json(); }).then(function (j) { SITE = (j && j.site) || {}; applyColors(); return SITE; }).catch(function () { SITE = {}; return SITE; }); return SITEP; }
    function applyColors() { if (!SITE) return; var r = document.documentElement.style; if (/^#[0-9a-f]{6}$/i.test(SITE.c1 || "")) r.setProperty("--pu", SITE.c1); if (/^#[0-9a-f]{6}$/i.test(SITE.c2 || "")) r.setProperty("--pk", SITE.c2); }
    function annBar() {
      var b = h("div", { class: "annb", hidden: true });
      site().then(function (s) { var txt = s.maint ? "🛠 " + (s.maintMsg || "Abhi maintenance chal raha hai — links khulte rahenge, naya account / withdraw thodi der baad.") : s.announce || s.banner || ""; if (!txt) return;
        b.textContent = ""; add(b, [h("span", null, txt), s.bannerLink && !s.maint ? h("a", { href: s.bannerLink, target: "_blank", rel: "noopener" }, "Dekho →") : null, h("button", { "aria-label": "Band karo", on: { click: function () { b.remove(); } } }, "✕")]); b.hidden = false; if (s.maint) b.classList.add("mt"); });
      return b;
    }
    function applySite(root) {
      site().then(function (s) {
        var h1 = root.querySelector(".lhero h1"), ld = root.querySelector(".lhero .lead");
        if (s.heroTitle && h1) { h1.textContent = ""; add(h1, h("span", { class: "gt" }, s.heroTitle)); }
        if (s.heroSub && ld) ld.textContent = s.heroSub;
        [].forEach.call(root.querySelectorAll('[data-site="footer"]'), function (e) { if (s.footer) e.textContent = s.footer; });
        [].forEach.call(root.querySelectorAll('[data-site="tgSupport"]'), function (e) { if (s.tgSupport) { e.href = s.tgSupport; e.target = "_blank"; e.rel = "noopener"; } else e.remove(); });
        if (s.logo) [].forEach.call(root.querySelectorAll(".lgm img"), function (im) { im.src = s.logo; });
        if (s.brand) [].forEach.call(root.querySelectorAll(".lg b"), function (b) { b.textContent = s.brand; });
      });
    }
    function banner(main) { var b = annBar(); main.appendChild(b); }

    /* ---------- landing ke naye hisse ---------- */
    function landingExtra() {
      var CI = { "⚡": "up_rocket", "🎯": "up_link", "🔒": "up_lock", "📊": "up_chart", "📁": "up_doc", "📋": "up_zip", "🌙": "up_gear", "🔐": "up_lock", "🛡": "up_done", "🚫": "up_trash", "🧾": "up_doc", "🔑": "up_gear" };
      function card(i, b, p) { var ic = h("i", null, i); if (CI[i]) { var im = new Image(); im.src = "/img/" + CI[i] + ".webp?v=1"; im.alt = ""; im.loading = "lazy"; im.onerror = function () { ic.textContent = i; ic.classList.remove("hasi"); }; ic.textContent = ""; ic.appendChild(im); ic.className = "hasi"; }
        return h("div", { class: "wc" }, ic, h("span", { class: "wct" }, h("b", null, b), h("p", null, p))); }
      var why = h("section", { class: "lsec", id: "why" }, h("div", { class: "in" }, h("p", { class: "kick2" }, "Features"), h("h2", null, t("Kyun ASB Links?")),
        h("div", { class: "fgrid" }, [["⚡", "Turant short link", "Website, bot ya API — 1 second me."], ["🎯", "Apna naam (alias)", "pushpa2-hd jaisa yaad rehne wala link."], ["🔒", "Password wala link", "Sirf jinhe password pata ho wahi kholein."],
          ["⏳", "Expiry date", "Is din ke baad link apne aap band."], ["📱", "QR code", "Har link ka QR — poster / video me lagao."], ["📊", "Desh / device / source", "Kaun kahan se aaya — saaf graph."],
          ["📁", "Folder + ⭐", "Hazaaron link bhi saaf-suthre."], ["📋", "Kai link ek saath", "50 link ek baar me + CSV download."], ["🌙", "Dark / light + Hindi / English", "Jaisa aapko pasand."]].map(function (x) { return card(x[0], x[1], x[2]); }))));
      // dashboard + analytics jhalak (sirf design — asli number aapke account me)
      function mock(lbl, val) { return h("div", { class: "mk" }, h("small", null, lbl), h("b", null, val)); }
      var bars = h("div", { class: "mkbars" }); [30, 46, 38, 60, 52, 74, 68, 88, 80, 95].forEach(function (v) { var i = h("i"); i.style.height = v + "%"; bars.appendChild(i); });
      var prev = h("section", { class: "lsec alt", id: "preview" }, h("div", { class: "in two" },
        h("div", null, h("p", { class: "kick2 l" }, "Dashboard"), h("h2", { class: "l" }, t("Dashboard ki jhalak")), h("p", { class: "mu" }, "Aaj ki kamai, clicks, visitors, pending payout, top links aur recent activity — ek hi screen par."),
          h("ul", { class: "ck" }, h("li", null, "Roz ka graph aur mahine ka hisaab"), h("li", null, "Har link ka alag stats page"), h("li", null, "CSV download (sheet me kholo)")), h("a", { class: "lbtn", href: "#/signup" }, "Dashboard kholo →")),
        h("div", { class: "mock", "aria-hidden": "true" }, h("div", { class: "mkh" }, h("span"), h("span"), h("span"), h("small", null, "Sirf design ki jhalak")), h("div", { class: "mkg" }, mock("Clicks", "—"), mock("Visitors", "—"), mock("Kamai", "—"), mock("Pending", "—")), bars,
          h("div", { class: "mkr" }, h("span", null, "🇮🇳 India"), h("i")), h("div", { class: "mkr s2" }, h("span", null, "📱 Mobile"), h("i")), h("div", { class: "mkr s3" }, h("span", null, "✈️ Telegram"), h("i")))));
      var sec = h("section", { class: "lsec", id: "security" }, h("div", { class: "in" }, h("p", { class: "kick2" }, "Security"), h("h2", null, t("Aapka paisa aur data surakshit")),
        h("div", { class: "fgrid" }, [["🔐", "2-step login", "Authenticator app ka code — password chori ho tab bhi account safe."], ["🛡", "Naqli click rok", "Bot, VPN, server IP, khud ke click — kamai me nahi ginte."], ["🚫", "Khatarnaak link rok", "Virus / phishing / band site ke link nahi bante."],
          ["🔔", "Login alert", "Naye browser se login hote hi Telegram par khabar."], ["🔑", "API key hash", "Poori key hum bhi nahi dekh sakte — sirf aap."], ["🧾", "Har badlav ka record", "Admin ka har kaam audit log me."]].map(function (x) { return card(x[0], x[1], x[2]); })),
        h("p", { class: "note2" }, "🕑 Upar ke kul visits / links / creators asli ginti hai — page khulte waqt server se aati hai.")));
      return [why, prev, sec];
    }

    /* ---------- bina login: password bhool gaye / reset / email verify ---------- */
    function authShell(title, body) {
      var app = document.getElementById("app"); app.textContent = "";
      add(app, [h("header", { class: "lnav" }, h("div", { class: "in" }, A.logoEl(), h("span", { class: "sp" }), themeCtl(), h("a", { class: "lbtn ghost", href: "#/login" }, "Login"))),
        h("div", { class: "authx one", id: "main" }, h("div", { class: "aform" }, h("div", { class: "acard" }, h("h1", null, title), body)))]);
    }
    function publicRoute(hs) {
      if (hs === "forgot") {
        var e1 = h("input", { class: "inp", type: "email", autocomplete: "email", placeholder: "aap@gmail.com" }), b = h("button", { class: "btn full" }, t("Reset link bhejo")), out = h("p", { class: "mu sm" });
        b.addEventListener("click", function () { if (!/@/.test(e1.value)) { toast("Sahi email daalo"); return; } b.disabled = true; api("POST", "/api/auth/forgot", { email: e1.value.trim() }).then(function (r) { b.disabled = false;
          out.textContent = r && r.ok ? "✅ Agar is email ka account Telegram se juda hai to reset link ASB Links bot par bheja gaya (30 minute tak)." : em(r); }); });
        authShell("🔑 " + t("Password bhool gaye?"), h("div", null, h("p", { class: "mu" }, "Naya password banane ka link aapke ASB Links Telegram bot par aata hai."), h("label", { class: "f" }, "Email"), e1, b, out,
          h("p", { class: "mu sm" }, "Ya seedha bot me /reset bhejo. Bot me /login bhejoge to bina password website khul jayegi."), botBtn(), h("p", { class: "center" }, h("a", { href: "#/login" }, "← Login"))));
        b.style.marginTop = "14px"; return true;
      }
      if (hs.indexOf("reset/") === 0) {
        var tk = hs.slice(6), p1 = h("input", { class: "inp", type: "password", autocomplete: "new-password", placeholder: "Naya password (6+)" }), p2 = h("input", { class: "inp", type: "password", autocomplete: "new-password", placeholder: "Dobara likho" }), er = h("p", { class: "err" }), bb = h("button", { class: "btn full" }, "💾 Save");
        bb.addEventListener("click", function () { er.textContent = ""; if (p1.value.length < 6) { er.textContent = "Kam se kam 6 akshar"; return; } if (p1.value !== p2.value) { er.textContent = "Dono password ek jaise nahi"; return; }
          bb.disabled = true; api("POST", "/api/auth/reset", { t: tk, password: p1.value }).then(function (r) { bb.disabled = false; if (!r || !r.ok) { er.textContent = em(r); return; } A.setTok(r.token); toast("✅ Naya password set — baaki sab device se logout"); history.replaceState(null, "", location.pathname + "#/dash"); A.route(); }); });
        authShell("🔑 " + t("Naya password banao"), h("div", null, h("label", { class: "f" }, "Naya password"), p1, h("label", { class: "f" }, "Phir se"), p2, er, bb)); bb.style.marginTop = "14px"; return true;
      }
      return false;
    }

    /* ---------- theme / bhasha buttons ---------- */
    function themeCtl() {
      var b = h("button", { type: "button", class: "thb", "aria-label": "Light / dark theme" }, thGet() === "light" ? "🌙" : "☀️");
      b.addEventListener("click", function () { var v = thGet() === "light" ? "dark" : "light"; thSet(v); [].forEach.call(document.querySelectorAll(".thb"), function (x) { x.textContent = v === "light" ? "🌙" : "☀️"; }); });
      return b;
    }
    function setLang(v) { try { localStorage.setItem(LGK, v); } catch (e) {} document.documentElement.setAttribute("lang", v === "en" ? "en" : "hi"); A.route(); translate(document.getElementById("app")); }
    function langCtl() {
      var b = h("button", { type: "button", class: "lgb", "aria-label": "Bhasha / Language" }, lgGet() === "en" ? "हिं" : "EN");
      b.addEventListener("click", function () { var v = lgGet() === "en" ? "hi" : "en"; setLang(v); if (A.tok()) api("POST", "/api/me/prefs", { lang: v }); });
      return b;
    }
    /* purane page ke text bhi English me (jo shabd EN list me hain) */
    function translate(root) {
      if (lgGet() !== "en" || !root) return;
      var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, list = [];
      while ((n = tw.nextNode())) list.push(n);
      list.forEach(function (x) { var s = x.nodeValue.trim(); if (s && EN[s]) x.nodeValue = x.nodeValue.replace(s, EN[s]); });
      [].forEach.call(root.querySelectorAll("input[placeholder]"), function (i) { var p = i.getAttribute("placeholder"); if (EN[p]) i.setAttribute("placeholder", EN[p]); });
    }
    var appEl = document.getElementById("app");
    if (window.MutationObserver && appEl) new MutationObserver(function () { translate(appEl); }).observe(appEl, { childList: true, subtree: true });

    site();
    Object.assign(A.PG, { links: pLinks, link: pLink, stats: pStats, earnings: pEarnings, profile: pProfile, support: pSupport, api: pApi });
    return { publicRoute: publicRoute, dashExtra: dashExtra, landingExtra: landingExtra, annBar: annBar, applySite: applySite, banner: banner, themeCtl: themeCtl, langCtl: langCtl, t: t };
  };
})();
