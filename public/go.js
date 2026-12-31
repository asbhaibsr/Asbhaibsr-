/* v50.3 · ASB Links visitor page — page 1: chhota sawaal (v75: jod / ghatao, 3D tijori) · page 2..N: thoda intezaar + har page par ASB ka ek feature · aakhri page: asli link. Chhota, bina library. */
/* Copyright by - @asbhaibsr */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  /* v52: apni banayi chhoti aawaz (WebAudio, koi file nahi) */
  var ACX = null;
  function sfx(ok) { try { if (localStorage.getItem("asb_snd") === "0") return; ACX = ACX || new (window.AudioContext || window.webkitAudioContext)(); var c = ACX, t0 = c.currentTime;
    (ok ? [[660, 0, .09], [990, .08, .14]] : [[220, 0, .15]]).forEach(function (n) { var o = c.createOscillator(), gn = c.createGain(); o.frequency.value = n[0]; gn.gain.setValueAtTime(0.0001, t0 + n[1]); gn.gain.exponentialRampToValueAtTime(ok ? 0.1 : 0.04, t0 + n[1] + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]); o.connect(gn); gn.connect(c.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + 0.02); }); } catch (e) {} }
  try { if (document.referrer && document.referrer.indexOf(location.host) < 0 && !sessionStorage.getItem("asb_ref0")) sessionStorage.setItem("asb_ref0", document.referrer); } catch (e) {}
  var CFG = {}; try { CFG = JSON.parse($("cfg").textContent || "{}"); } catch (e) {}
  var code = (location.pathname.replace(/^\/+/, "").split("/")[0] || "").replace(/[^A-Za-z0-9_-]/g, "");
  var TOKEN = "", WAIT = +CFG.wait || 10, busy = false;
  var PAGES = Math.max(1, +CFG.pages || 1), PW = +CFG.pw || 6, P = 1, KEY = "asbgo:" + code;
  try { P = Math.min(PAGES, Math.max(1, parseInt(new URLSearchParams(location.search).get("p"), 10) || 1)); } catch (e) {}
  function save(o) { try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function load() { try { var o = JSON.parse(sessionStorage.getItem(KEY) || "null"); return o && o.t && o.exp > Date.now() ? o : null; } catch (e) { return null; } }
  function pageUrl(p) { return "/" + encodeURIComponent(code) + (p > 1 ? "?p=" + p : ""); }
  /* v50.1: is phone / browser ki pehchan (naqli click rokne ke liye) + browser ki chhoti jaanch */
  function vdev() {
    var v = "", re = /^[a-f0-9]{24}$/;
    try { v = localStorage.getItem("asb_vd") || ""; } catch (e) {}
    if (!re.test(v)) { var m = (document.cookie || "").match(/(?:^|;\s*)asb_vd=([a-f0-9]{24})/); v = m ? m[1] : ""; }
    if (!re.test(v)) { var a = new Uint8Array(12); crypto.getRandomValues(a); v = ""; for (var i = 0; i < a.length; i++) v += ("0" + a[i].toString(16)).slice(-2); }
    try { localStorage.setItem("asb_vd", v); } catch (e) {}
    try { document.cookie = "asb_vd=" + v + "; Max-Age=315360000; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : ""); } catch (e) {}
    return v;
  }
  function env() {
    var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    var ua = navigator.userAgent || "";
    return { vd: vdev(), wd: navigator.webdriver === true, sw: screen.width || 0, sh: screen.height || 0, tz: tz,
      hd: /HeadlessChrome|PhantomJS|Electron/i.test(ua) || (!!window.chrome && navigator.languages === undefined) };
  }

  /* Koyeb free kabhi so jata hai — pehli baar 3 koshish */
  function call(method, path, body, tries) {
    tries = tries || 1;
    var ctrl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
    return fetch(path, { method: method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined, cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(tm); return r.json().catch(function () { return { ok: false, error: "server" }; }).then(function (j) { j._st = r.status; return j; }); })
      .catch(function () { clearTimeout(tm); if (tries < 3) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return call(method, path, body, tries + 1); }); return { ok: false, error: "network" }; });
  }
  function setCap(svg, tok) { TOKEN = tok || TOKEN; if (svg) { $("capimg").src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); var sc = $("scr"); sc.classList.remove("nq"); void sc.offsetWidth; sc.classList.add("nq"); } $("ans").value = ""; $("ansrow").classList.remove("bad", "ok"); drum(); }
  /* v75: tijori — jawab ke ghoomne wale ank + 3D number pad (keyboard se bhi chalta hai) */
  var AT = [].slice.call(document.querySelectorAll("#ansrow .at"));
  AT.forEach(function (t) { t.querySelector("b").innerHTML = "<s></s>" + "0123456789".split("").map(function (d) { return "<s>" + d + "</s>"; }).join(""); });
  function drum() { var v = $("ans").value; AT.forEach(function (t, i) { var c = v.charAt(i); t.style.setProperty("--n", c === "" ? 0 : +c + 1); t.classList.toggle("on", i === v.length && !busy); }); }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function keyDn(k) { var b = KEYS[k]; if (!b) return; b.classList.remove("dn"); void b.offsetWidth; b.classList.add("dn"); setTimeout(function () { b.classList.remove("dn"); }, 160); }
  function press(k) {
    if (busy) return; var a = $("ans"); $("ansrow").classList.remove("bad");
    if (k === "ok") { solve(); return; }
    if (k === "del") a.value = a.value.slice(0, -1); else if (a.value.length < 2) a.value += k; else { buzz(20); return; }
    $("e1").textContent = ""; buzz(8); drum();
  }
  var KEYS = {};
  "1 2 3 4 5 6 7 8 9 del 0 ok".split(" ").forEach(function (k) {
    var b = document.createElement("button"); b.type = "button"; b.className = "k" + (k === "ok" ? " kok" : k === "del" ? " kdel" : "");
    b.textContent = k === "ok" ? "✓" : k === "del" ? "⌫" : k; b.setAttribute("aria-label", k === "ok" ? "Jawab bhejo" : k === "del" ? "Mitao" : k);
    b.addEventListener("click", function () { keyDn(k); press(k); }); KEYS[k] = b; $("kp").appendChild(b);
  });
  document.addEventListener("keydown", function (e) {
    var tg = e.target || {}; if ($("s1").hidden || e.ctrlKey || e.metaKey || e.altKey || tg === $("ans") || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || "")) return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); keyDn(e.key); press(e.key); }
    else if (e.key === "Backspace") { e.preventDefault(); keyDn("del"); press("del"); }
    else if (e.key === "Enter" && (tg === document.body || tg === document.documentElement)) { e.preventDefault(); keyDn("ok"); press("ok"); }
  });
  function fAns() { try { if (!(window.matchMedia && matchMedia("(pointer:coarse)").matches)) $("ans").focus({ preventScroll: true }); } catch (e) {} }
  var STAGE = 0;          // v56: 0 = "link ready" card, 1 = captcha, 2 = intezaar
  function fail(msg) { if (P === 1 && STAGE === 0) { $("rdt").textContent = msg; $("go0").hidden = true; [].forEach.call(document.querySelectorAll(".rdok,.rdp,.chips,.rdic"), function (x) { x.hidden = true; }); } $("ttl").textContent = msg; $("e1").textContent = ""; $("go1").disabled = true; $("ans").disabled = true; $("newcap").disabled = true; [].forEach.call(document.querySelectorAll(".cap,.f,#ans"), function (x) { x.hidden = true; }); }

  function start(again) {
    if (!code) { fail("Link sahi nahi hai"); return; }
    $("ttl").textContent = "⏳ Link dhoondh rahe hain…";
    var qs = []; if (again) qs.push("again=1"); if (LPW) qs.push("p=" + encodeURIComponent(LPW));
    call("GET", "/api/go/" + encodeURIComponent(code) + "/start" + (qs.length ? "?" + qs.join("&") : ""), null, 1).then(function (r) {
      if (!r || !r.ok) {
        if (r && r._st === 404) return fail("😕 Ye link nahi mila — shayad hata diya gaya ya expire ho gaya.");
        if (r && (r.error === "need_password" || r.error === "wrong_password")) { askPw(r); return; }
        if (r && r.error === "disabled") return fail("⏸ Link banane wale ne ye link abhi band kiya hai.");
        if (r && r._st === 410) return fail("🚫 Ye link report hone ki wajah se band hai.");
        if (r && r._st === 429) return fail("⏳ Bahut zyada try — 1 minute baad dobara kholo.");
        $("ttl").textContent = "📶 Internet ya server me dikkat — page dobara kholo."; return;
      }
      WAIT = r.wait || WAIT;
      $("ttl").textContent = r.title ? "🔗 " + r.title : "🔗 Aapka link taiyaar hai";
      setCap(r.captcha, r.token); $("go1").disabled = false; $("spw").hidden = true;
      if (P === 1 && STAGE === 0) { $("ready").hidden = false; if (r.title) $("rdt").textContent = "🔗 " + r.title; $("go0").disabled = false; $("go0").textContent = "🔗 Continue to Link ➜"; $("go0").classList.add("go"); return; }
      $("s1").hidden = false;
      fAns();
    });
  }
  /* v51: password wala link */
  var LPW = "";
  function askPw(r) {
    $("s1").hidden = true; $("ready").hidden = true; $("spw").hidden = false; STAGE = 1; if (r.title) $("pwt").textContent = "🔒 " + r.title;
    $("epw").textContent = r.error === "wrong_password" ? "❌ Password galat hai" : ""; LPW = ""; try { $("pwi").focus(); } catch (e) {}
  }
  $("gopw").addEventListener("click", function () { var v = $("pwi").value; if (!v) { $("epw").textContent = "Password likho"; return; } LPW = v; start(); });
  $("pwi").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); $("gopw").click(); } });
  function solve() {
    if (busy) return; var a = $("ans").value.replace(/\D+/g, "");
    if (!a) { $("e1").textContent = "Pehle jawab likho"; $("ansrow").classList.remove("bad"); void $("ansrow").offsetWidth; $("ansrow").classList.add("bad"); buzz(30); return; }
    busy = true; $("go1").disabled = true; $("e1").textContent = ""; drum();
    call("POST", "/api/go/" + encodeURIComponent(code) + "/solve", { token: TOKEN, answer: a, env: env() }).then(function (r) {
      busy = false; $("go1").disabled = false;
      if (r && r.ok) {
        sfx(true); buzz([12, 40, 18]); TOKEN = r.token; PAGES = r.pages || PAGES; PW = r.pw || PW; $("ansrow").classList.add("ok"); busy = true;
        if (PAGES > 1) { save({ t: TOKEN, exp: Date.now() + 25 * 60e3 }); $("go1").disabled = true; $("go1").textContent = "✅ Sahi! Agla step khul raha hai…"; setTimeout(function () { location.href = pageUrl(2); }, 650); return; }
        var w2 = r.wait || WAIT; setTimeout(function () { busy = false; step2(w2); }, 650); return;
      }
      sfx(false); buzz([30, 50, 30]);
      if (r && r.captcha) { busy = true; TOKEN = r.token || TOKEN; $("ansrow").classList.add("bad"); setTimeout(function () { busy = false; setCap(r.captcha, r.token); }, 700); }
      $("e1").textContent = r && r.error === "wrong_code" ? "❌ Galat jawab — naya sawaal hal karo" : r && r.error === "expired" ? "⏳ Sawaal purana ho gaya — naya sawaal hal karo" : r && r.error === "too_many_requests" ? "⏳ Bahut zyada try — thoda ruko" : "📶 Dikkat hui — dobara try karo";
    });
  }
  function step2(w) {
    STAGE = 2; if (P === 1) $("k2").textContent = PAGES > 1 ? "Step 3 / 3" : "Step 3 / 3 · Get Link";
    $("s1").hidden = true; $("s2").hidden = false; $("s2").classList.add("pop"); try { $("s2").scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
    var end = Date.now() + w * 1000, arc = $("arc"), L = 2 * Math.PI * 52; arc.style.strokeDasharray = L;
    (function tick() {
      var left = Math.max(0, end - Date.now()); $("sec").textContent = Math.ceil(left / 1000);
      arc.style.strokeDashoffset = String(L * (left / (w * 1000)));
      if (left > 0) { setTimeout(tick, 250); return; }
      $("sec").textContent = "✓"; try { $("sec").parentNode.classList.add("ok75"); } catch (e) {} sfx(true); $("go2").disabled = false; $("go2").classList.add("go");
      if (P < PAGES) { $("go2").textContent = "➡ Aage badho · Step " + (P + 1) + " / " + PAGES; $("s2t").textContent = "Bas " + (PAGES - P) + " step aur — phir aapka link khulega."; }
      else { $("go2").textContent = "Continue ➜"; $("s2t").textContent = "Link taiyaar hai — Continue dabao."; }
    })();
  }
  function next() {
    if (P < PAGES) { $("go2").disabled = true; $("go2").textContent = "⏳ Agla step…"; location.href = pageUrl(P + 1); return; }
    getLink();
  }
  function getLink() {
    if (busy) return; busy = true; $("go2").disabled = true; $("e2").textContent = "";
    call("POST", "/api/go/" + encodeURIComponent(code) + "/get", { token: TOKEN, ref: (function () { try { var x = sessionStorage.getItem("asb_ref0"); return x || document.referrer || ""; } catch (e) { return document.referrer || ""; } })() }).then(function (r) {
      busy = false;
      if (r && r.ok && /^https?:\/\//i.test(r.url)) { $("go2").textContent = "↗ Khul raha hai…"; try { sessionStorage.removeItem(KEY); } catch (e) {} location.href = r.url; return; }
      $("go2").disabled = false;
      if (r && r.error === "too_early") { step2(r.wait || 2); return; }
      if (r && r.error === "expired") { $("e2").textContent = "⏳ Bahut der ho gayi — shuru se kholo"; try { sessionStorage.removeItem(KEY); } catch (e) {} setTimeout(function () { location.href = pageUrl(1); }, 1500); return; }
      $("e2").textContent = r && r._st === 410 ? "🚫 Ye link band hai" : "📶 Dikkat hui — dobara dabao";
    });
  }

  /* ---------- steps ki patti ---------- */
  function steps() {
    var n = PAGES > 1 ? PAGES : 2, cur = PAGES > 1 ? P : 1, box = $("steps");
    for (var i = 1; i <= n; i++) { var sp = document.createElement("span"); sp.className = i < cur ? "on" : i === cur ? "now" : ""; box.appendChild(sp); }
  }
  /* ---------- har page par ASB bot / Mini App ka ek feature (link ke hisaab se alag-alag) ---------- */
  var M = String(CFG.main || "").replace(/\/+$/, ""), BOT = String(CFG.bot || "ASBFreeCodesBot").replace(/[^A-Za-z0-9_]/g, ""), LB = String(CFG.lb || "").replace(/[^A-Za-z0-9_]/g, "");
  var FEATS = [
    { e: "🎁", k: "ASB Rewards bot", t: "Free redeem codes — roz naye", img: "drops_banner", li: ["Bot me roz naye game redeem code drop hote hain", "Pehle aao, pehle pao — bot ki notification on rakho", "Bilkul free — bas bot kholo aur Start dabao"], s: "drop" },
    { e: "🎮", k: "ASB Games", t: "13 mazedaar games, jeeto points", img: "games_banner", li: ["Teer, Car Jam, Bhool Bhulaiya, Rang Milao aur bahut kuch", "Har jeet par points — phone par hi, bina download", "Weekly contest me apna naam top par lao"], s: "app" },
    { e: "💎", k: "Mini App", t: "Aaj ka Khazana", img: "earn_banner", li: ["3 ads + 5 posts + 5 levels = +15 pts + 1 spin", "Har 7ve din +2 spin extra", "Roz kholo, khazana kabhi mat chhodo"], s: "app" },
    { e: "📅", k: "Mini App", t: "Daily check-in calendar", img: "card_streak", li: ["7 din ka coin calendar — roz coin pakko", "Jitna lamba streak, utne zyada coin", "7ve din sabse bada inaam"], s: "app" },
    { e: "👥", k: "Refer & earn", t: "Dost laao, saath kamao", img: "card_refer", li: ["Apna refer link dosto ko bhejo", "Dost judte hi dono ko khabar milti hai", "Mini App me dosto ki kamai aur aapka commission dekho"], s: "app" },
    { e: "🔗", k: "Mini App", t: "Create link, earn money", img: "creator_banner", li: ["Mini App me hi short link banao", "Har asli visit par kamai, roz ka hisaab", "\u201cSabke links\u201d list me naye links dekho"], s: "app" },
    { e: "🏆", k: "Contest", t: "Giveaway aur weekly contest", img: "contest_banner", li: ["Bot me giveaway aur contest chalte rehte hain", "Games khelo, points jodo, list me upar aao", "Naye contest ki khabar seedha Telegram par"], s: "app" }
  ];
  if (LB) FEATS.push({ e: "🤖", k: "Naya bot", t: "ASB Links: Short & Earn bot", img: "", li: ["Telegram me link bhejo — short link turant", "Channel ka post forward karo — uske saare link short", "Stats, balance aur withdraw bot me hi"], s: "", bot: LB });
  function tour() {
    var hsh = 0; for (var i = 0; i < code.length; i++) hsh = (hsh * 31 + code.charCodeAt(i)) >>> 0;
    var f = FEATS[(hsh + P - 1) % FEATS.length], tim = $("tim"), ul = $("tl");
    tim.textContent = "";
    if (f.img && /^https:\/\//.test(M)) { var im = new Image(); im.alt = ""; im.loading = "lazy"; im.onerror = function () { im.remove(); tim.insertBefore(document.createTextNode(f.e), tim.firstChild); }; im.src = M + "/brand/" + f.img + ".webp"; tim.appendChild(im); }
    else tim.appendChild(document.createTextNode(f.e));
    var em = document.createElement("span"); em.className = "em"; em.textContent = f.e; tim.appendChild(em);
    $("tk").textContent = f.k + " · " + P + " / " + PAGES; $("tt").textContent = f.t;
    f.li.forEach(function (x) { var li = document.createElement("li"); li.textContent = x; ul.appendChild(li); });
    var b = f.bot || BOT; $("tb").href = "https://t.me/" + b + (f.s ? "?start=" + f.s : ""); $("tb").textContent = f.bot ? "🤖 Links bot kholo" : "🤖 ASB bot kholo";
    if (/^https:\/\//.test(M) && !f.bot) $("tb2").href = M; else $("tb2").remove();
    $("tour").hidden = false; $("tour").classList.add("pop");
    if (P === PAGES && PAGES > 1) $("up").hidden = false; else if (PAGES > 1) $("up").hidden = true;
  }

  /* ---------- ads (Monetag multitag, ya Main App ki /ads setting) ---------- */
  /* v50.4: ASB Links ke kisi user ka apna ad (advertiser) */
  function userAd() {
    call("GET", "/api/go/ad", null, 2).then(function (r) {
      var d = r && r.ok && r.ad; if (!d || !/^[A-Za-z0-9_-]{6,16}$/.test(d.id)) return;
      var a = document.createElement("a"); a.className = "uad"; a.href = "/ad/" + d.id; a.target = "_blank"; a.rel = "noopener sponsored nofollow";
      var sm = document.createElement("small"); sm.textContent = "📢 Ad · " + (d.host || "");
      a.appendChild(sm);
      if (d.img && /^https:\/\//.test(d.img)) { var im = new Image(); im.alt = ""; im.loading = "lazy"; im.onerror = function () { im.remove(); }; im.src = d.img; a.appendChild(im); }
      var b = document.createElement("b"); b.textContent = d.title; a.appendChild(b);
      if (d.text) { var p = document.createElement("span"); p.textContent = d.text; a.appendChild(p); }
      var box = $("uad"); box.textContent = ""; box.appendChild(a); var own = document.createElement("a"); own.href = "/#/ads"; own.className = "ownl"; own.textContent = "📢 Aap bhi yahan apna ad lagao"; box.appendChild(own);
    });
  }
  function ads() {
    userAd();
    var A = CFG.ads || {};
    (A.tags || []).forEach(function (t) {
      if (!/^https:\/\//.test(t.src) || !/^\d+$/.test(t.zone)) return;
      var s = document.createElement("script"); s.async = true; s.src = t.src; s.setAttribute("data-zone", t.zone); s.setAttribute("data-cfasync", "false");
      s.onerror = function () { try { window.__asbAB && window.__asbAB.scriptError(); } catch (e) {} };      /* v63: adblocker pakdo */
      (document.body || document.documentElement).appendChild(s);
    });
    if ((A.tags || []).length) { try { window.__asbAB && window.__asbAB.check({ waitMs: 4000 }); } catch (e) {} }
    if (A.link && /^https:\/\//.test(A.link)) {
      var a = document.createElement("a"); a.className = "spon"; a.href = A.link; a.target = "_blank"; a.rel = "noopener sponsored";
      a.innerHTML = "<small>Sponsored</small><b>⭐ Aaj ka offer dekho</b><span>Partner ki site naye tab me khulegi — link kholne ke liye zaroori nahi</span>";
      $("spon").appendChild(a);
    }
  }

  /* ---------- report ---------- */
  function rep() {
    var sel = $("rr"); if (!sel.options.length) { var R = CFG.reasons || { other: "Kuch aur" }; Object.keys(R).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = R[k]; sel.appendChild(o); }); }
    $("e3").textContent = ""; $("rep").hidden = false;
  }
  $("rs").addEventListener("click", function () {
    if (!TOKEN) { $("e3").textContent = "Page dobara kholo, phir report karo"; return; }
    $("rs").disabled = true;
    call("POST", "/api/go/" + encodeURIComponent(code) + "/report", { token: TOKEN, reason: $("rr").value, note: $("rn").value }).then(function (r) {
      $("rs").disabled = false;
      if (r && r.ok) { $("rep").hidden = true; $("repb").textContent = "✅ Report bhej di — shukriya"; $("repb").disabled = true; return; }
      $("e3").textContent = "Report nahi gayi — dobara try karo";
    });
  });
  $("rc").addEventListener("click", function () { $("rep").hidden = true; });
  $("rep").addEventListener("click", function (e) { if (e.target === $("rep")) $("rep").hidden = true; });
  $("repb").addEventListener("click", rep);

  $("go1").addEventListener("click", solve);
  $("ans").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); solve(); } });
  $("ans").addEventListener("input", function () { var v = $("ans").value.replace(/\D+/g, "").slice(0, 2); if (v !== $("ans").value) $("ans").value = v; $("ansrow").classList.remove("bad"); drum(); });
  $("newcap").addEventListener("click", function () { var b = $("newcap"); b.classList.remove("spin"); void b.offsetWidth; b.classList.add("spin"); start(true); });
  $("go2").addEventListener("click", next);
  steps(); tour(); $("r1").textContent = "$" + (CFG.rate || 2);
  if (P === 1) {          // v56: pehle chetavni popup -> "Link ready" (Continue) -> captcha -> intezaar -> link
    $("steps").hidden = true; $("ready").hidden = false; $("k1").textContent = "Step 2 / 3 · Captcha"; $("k2").textContent = "Step 3 / 3 · Get Link";
    $("bwok").addEventListener("click", function () { $("bwc").hidden = true; try { $("go0").focus({ preventScroll: true }); } catch (e) {} });
    $("go0").addEventListener("click", function () {
      if ($("go0").disabled) return; STAGE = 1; sfx(true); $("ready").hidden = true; $("s1").hidden = false; $("s1").classList.add("pop");
      try { $("s1").scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {} fAns();
    });
    start();
  }
  else {
    $("bwc").hidden = true;
    var st = load();
    if (!st) { location.replace(pageUrl(1)); return; }
    TOKEN = st.t; $("ttl").textContent = ""; $("k2").textContent = "Step " + P + " / " + PAGES;
    $("s2h").textContent = P < PAGES ? "Bas thoda sa ruko… ⏳" : "Aakhri step! 🎉";
    step2(PW);
  }
  if (document.readyState === "complete") ads(); else window.addEventListener("load", ads);
})();
