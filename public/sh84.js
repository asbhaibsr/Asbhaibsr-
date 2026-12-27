/* Copyright by - @asbhaibsr · ASB Links v70 — app jaisa sidebar (dashboard) + mobile bottom bar + kam box-box layout + code se bani animated visuals (landing) */
(function () {
  "use strict";
  var D = document, H = D.documentElement, LS = window.localStorage;
  var RM = false; try { RM = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function mk(t, c, txt) { var e = D.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function lsGet(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function en() { return (H.getAttribute("lang") || "").indexOf("en") === 0 || lsGet("asb_up_lang") === "en"; }
  function L(hi, e) { return en() ? e : hi; }
  var lastInd = null;

  /* ================= 1) dashboard shell ================= */
  function shell() {
    var app = D.getElementById("app"); if (!app) return;
    var sh = app.querySelector(":scope > .shell"); if (!sh || sh.__s84) return; sh.__s84 = 1;
    H.classList.add("s84"); H.classList.remove("s84l");
    var side = sh.querySelector(".side"), top = app.querySelector(":scope > .top"), main = sh.querySelector("main.pg");
    if (!side) return;
    var ava = top && top.querySelector(":scope > .ava"), bal = top && top.querySelector(".bal > span:last-child");
    /* user card */
    var uc = mk("div", "s84u"), av = mk("span", "s84av", ava ? ava.textContent : "A"), who = mk("div", "s84w");
    who.appendChild(mk("b", null, L("Mera account", "My account"))); var bs = mk("small", null, bal ? bal.textContent : ""); who.appendChild(bs);
    var wd = mk("button", "s84wd", L("Withdraw", "Withdraw")); wd.type = "button"; wd.addEventListener("click", function () { side.classList.remove("on"); location.hash = "#/withdraw"; });
    uc.appendChild(av); uc.appendChild(who); uc.appendChild(wd); side.insertBefore(uc, side.firstChild);
    if (bal && "MutationObserver" in window) new MutationObserver(function () { bs.textContent = bal.textContent; }).observe(bal, { childList: true, characterData: true, subtree: true });
    /* items: tooltip + group wrap */
    [].forEach.call(side.querySelectorAll(":scope > button"), function (b) { var t = (b.textContent || "").trim(); b.setAttribute("data-tip", t); b.setAttribute("title", t); });
    /* sliding active pill */
    var ind = mk("span", "s84ind"); ind.setAttribute("aria-hidden", "true"); side.insertBefore(ind, side.firstChild);
    function place(anim) {
      var on = side.querySelector(":scope > button.on"); if (!on) { ind.style.opacity = "0"; return; }
      var y = on.offsetTop, hgt = on.offsetHeight; ind.style.opacity = "1";
      if (!anim) { ind.style.transition = "none"; ind.style.transform = "translateY(" + y + "px)"; ind.style.height = hgt + "px"; void ind.offsetWidth; ind.style.transition = ""; }
      else { ind.style.transform = "translateY(" + y + "px)"; ind.style.height = hgt + "px"; }
      lastInd = { y: y, h: hgt };
    }
    if (lastInd && !RM) { ind.style.transition = "none"; ind.style.transform = "translateY(" + lastInd.y + "px)"; ind.style.height = lastInd.h + "px"; ind.style.opacity = "1"; requestAnimationFrame(function () { requestAnimationFrame(function () { ind.style.transition = ""; place(true); }); }); }
    else requestAnimationFrame(function () { place(false); });
    window.addEventListener("resize", function () { if (ind.isConnected) place(false); });
    /* footer: chhota karo + logout */
    var ft = mk("div", "s84ft");
    var mini = mk("button", "s84mini", ""); mini.type = "button";
    function setMini(v) { H.classList.toggle("s84min", v); lsSet("asb_side_mini", v ? "1" : "0"); mini.setAttribute("aria-label", v ? L("Menu bada karo", "Expand menu") : L("Menu chhota karo", "Collapse menu")); mini.textContent = v ? "»" : "« " + L("Chhota karo", "Collapse"); setTimeout(function () { place(false); }, 260); }
    mini.addEventListener("click", function () { setMini(!H.classList.contains("s84min")); });
    var out = mk("button", "s84out", "↪ " + L("Log out", "Log out")); out.type = "button"; out.setAttribute("data-tip", "Log out");
    out.addEventListener("click", function () { try { LS.removeItem("asb_up_tok"); } catch (e) {} location.hash = "#/"; location.reload(); });
    var ppl = mk("button", "s84pp", "✅ " + L("Payment proofs", "Payment proofs")); ppl.type = "button"; ppl.setAttribute("data-tip", "Payment proofs"); ppl.addEventListener("click", function () { window.open("https://asbrewards.online/proofs", "_blank", "noopener"); }); side.insertBefore(ppl, null);
    ft.appendChild(mini); ft.appendChild(out); side.appendChild(ft);
    setMini(lsGet("asb_side_mini") === "1");
    /* mobile: backdrop + swipe + Esc */
    var bg = mk("div", "s84bg"); bg.setAttribute("aria-hidden", "true"); sh.appendChild(bg);
    function sync() { var o = side.classList.contains("on"); bg.classList.toggle("on", o); H.classList.toggle("s84open", o); if (o) setTimeout(function () { place(false); }, 30); }
    if ("MutationObserver" in window) new MutationObserver(sync).observe(side, { attributes: true, attributeFilter: ["class"] });
    bg.addEventListener("click", function () { side.classList.remove("on"); });
    D.addEventListener("keydown", function (e) { if (e.key === "Escape" && side.classList.contains("on")) side.classList.remove("on"); });
    var sx = null; side.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    side.addEventListener("touchmove", function (e) { if (sx == null) return; var dx = e.touches[0].clientX - sx; if (dx < 0) side.style.transform = "translateX(" + dx + "px)"; }, { passive: true });
    side.addEventListener("touchend", function (e) { if (sx == null) return; var dx = (e.changedTouches[0].clientX - sx); side.style.transform = ""; sx = null; if (dx < -70) side.classList.remove("on"); }, { passive: true });
    /* mobile: neeche tab bar */
    var hs = (location.hash || "").replace(/^#\/?/, "").split("/")[0] || "dash";
    var tab = mk("nav", "s84tab"); tab.setAttribute("aria-label", "Quick menu");
    var MAP = { dash: 0, links: 2, earnings: 6, withdraw: 7 };
    var btns = side.querySelectorAll(":scope > button");
    [["dash", L("Home", "Home")], ["links", L("Links", "Links")], ["create", ""], ["earnings", L("Kamai", "Earnings")], ["menu", L("Menu", "Menu")]].forEach(function (x) {
      var b = mk("button", "s84t" + (x[0] === "create" ? " plus" : "") + ((hs === x[0] || (hs === "link" && x[0] === "links")) ? " on" : "")); b.type = "button";
      if (x[0] === "create") { b.setAttribute("aria-label", L("Naya link", "Create link")); b.appendChild(mk("span", "pl", "+")); }
      else if (x[0] === "menu") { b.appendChild(mk("span", "ic", "☰")); b.appendChild(mk("small", null, x[1])); }
      else { var src = btns[MAP[x[0]]], ic = src && src.querySelector("i"); var s = mk("span", "ic"); if (ic) s.appendChild(ic.cloneNode(true)); b.appendChild(s); b.appendChild(mk("small", null, x[1])); }
      b.addEventListener("click", function () { if (x[0] === "menu") { side.classList.add("on"); return; } location.hash = "#/" + x[0]; });
      tab.appendChild(b);
    });
    app.appendChild(tab);
    /* dashboard: 3 alag box → ek hero panel · 4 stat box → ek patti */
    if (main) dash(main);
  }
  function dash(main) {
    var t = main.querySelector(":scope > .box.today"); if (!t || main.querySelector(".d84h")) return;
    var e = main.querySelector(":scope > .box.exp"), m = main.querySelector(":scope > .box.mon"), g = main.querySelector(":scope > .grid2");
    var hero = mk("section", "d84h"); main.insertBefore(hero, t);
    [t, e, m].forEach(function (x) { if (x) { x.style.marginBottom = ""; hero.appendChild(x); } });
    hero.appendChild(mk("span", "d84g"));
    if (g) { g.classList.add("d84s"); g.style.marginBottom = "14px"; }
  }

  /* ================= 2) landing: image → code visuals, box → saaf list, section rail ================= */
  function shrinker() {
    var w = mk("div", "l84v"); w.setAttribute("aria-hidden", "true");
    w.innerHTML = '<div class="l84glow"></div><div class="l84card">' +
      '<div class="l84bar"><i></i><i></i><i></i><span>up.asbrewards.online</span></div>' +
      '<div class="l84url"><span class="l84long">https://drive.example.com/file/d/1aB2c3D4e5F6g7H8/view?usp=sharing&amp;resourcekey=0-x</span></div>' +
      '<div class="l84arrow"><svg viewBox="0 0 24 24"><path d="M12 4v14M6 12l6 6 6-6"/></svg></div>' +
      '<div class="l84short"><b>up.asbrewards.online/</b><em>ff-codes</em><span class="l84cp">' + L("Copy", "Copy") + '</span></div>' +
      '<div class="l84stats"><div><small>' + L("Visits", "Visits") + '</small><b class="l84vis">0</b></div><div><small>' + L("Kamai", "Earned") + '</small><b class="l84pts">0 pts</b></div>' +
      '<div class="l84bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div></div>';
    if (RM) { w.classList.add("st"); w.querySelector(".l84vis").textContent = "1,284"; w.querySelector(".l84pts").textContent = "1,540 pts"; return w; }
    var vis = 0, pts = 0, cyc = 0;
    function run() {
      if (!w.isConnected) return;
      if (w.classList.contains("go")) { w.classList.add("out"); setTimeout(function () { w.classList.remove("go", "out"); void w.offsetWidth; w.classList.add("go"); }, 420); }
      else w.classList.add("go");
      cyc++;
      var vb = w.querySelector(".l84vis"), pb = w.querySelector(".l84pts"), t0 = 0, from = vis, to = vis + 180 + (cyc % 3) * 60, pf = pts, pt = pts + Math.round((to - from) * 1.2);
      setTimeout(function () {
        var f = (function (ts) { if (!t0) t0 = ts; var u = Math.min(1, (ts - t0) / 1600), k = 1 - Math.pow(1 - u, 3);
          vb.textContent = Math.round(from + (to - from) * k).toLocaleString("en-IN"); pb.textContent = Math.round(pf + (pt - pf) * k).toLocaleString("en-IN") + " pts";
          if (u < 1 && w.isConnected) requestAnimationFrame(f); else { vis = to; pts = pt; } }); requestAnimationFrame(f);
      }, 2700);
    }
    setTimeout(run, 400); var iv = setInterval(function () { if (!w.isConnected) { clearInterval(iv); return; } if (!D.hidden) run(); }, 6500);
    return w;
  }
  function codeWin() {
    var w = mk("div", "l84code"); w.setAttribute("aria-hidden", "true");
    w.innerHTML = '<div class="l84bar"><i></i><i></i><i></i><span>index.html</span></div><pre><code>' +
      '<span class="c">&lt;!-- ASB Links: 2 line --&gt;</span>\n<span class="k">&lt;script</span> <span class="a">src</span>=<span class="s">"up.asbrewards.online/fp.js"</span>\n  <span class="a">data-key</span>=<span class="s">"YOUR_KEY"</span><span class="k">&gt;&lt;/script&gt;</span>\n\n<span class="c">// har download link apne aap short ✓</span></code></pre>' +
      '<div class="l84ok"><i></i>' + L("Site ke link short ho gaye", "Site links are now short") + '</div>';
    return w;
  }
  function adWin() {
    var w = mk("div", "l84ad"); w.setAttribute("aria-hidden", "true");
    w.innerHTML = '<div class="l84bar"><i></i><i></i><i></i><span>' + L("Aapka ad", "Your ad") + '</span></div>' +
      '<div class="l84adc"><span class="l84ai">▶</span><div><b>' + L("Apna channel / app", "Your channel / app") + '</b><small>' + L("Sponsored · ASB Links", "Sponsored · ASB Links") + '</small></div><span class="l84ab">' + L("Kholo", "Open") + '</span></div>' +
      '<div class="l84am"><div><small>' + L("Views", "Views") + '</small><b>12.4k</b></div><div><small>' + L("Clicks", "Clicks") + '</small><b>842</b></div><div><small>CTR</small><b>6.8%</b></div></div>' +
      '<div class="l84line"><svg viewBox="0 0 200 60" preserveAspectRatio="none"><path d="M0 52 L25 44 L50 47 L75 33 L100 36 L125 22 L150 26 L175 12 L200 8"/></svg></div>';
    return w;
  }
  var RAIL = [["rates", "Kamai", "Rates"], ["how", "Kaise", "How"], ["why", "Features", "Features"], ["ways", "Bot / API", "Bot / API"], ["pub", "Publisher", "Publisher"], ["adv", "Advertiser", "Advertiser"], ["security", "Security", "Security"], ["calc", "Calculator", "Calculator"], ["faq", "FAQ", "FAQ"]];
  function rail() {
    var r = mk("nav", "l84rail"); r.setAttribute("aria-label", L("Is page par", "On this page"));
    r.appendChild(mk("small", null, L("Is page par", "On this page")));
    var pill = mk("span", "l84rp"); r.appendChild(pill);
    var links = [];
    RAIL.forEach(function (x) { var s = D.getElementById(x[0]); if (!s) return; var a = mk("a", null, en() ? x[2] : x[1]); a.href = "#" + x[0];
      a.addEventListener("click", function (e) { e.preventDefault(); s.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" }); }); r.appendChild(a); links.push([a, s]); });
    function mark(a) { links.forEach(function (l) { l[0].classList.toggle("on", l[0] === a); }); if (a) { pill.style.opacity = "1"; pill.style.transform = "translateY(" + a.offsetTop + "px)"; pill.style.height = a.offsetHeight + "px"; } else pill.style.opacity = "0"; }
    if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var l = links.filter(function (x) { return x[1] === e.target; })[0]; if (l) mark(l[0]); } }); }, { rootMargin: "-40% 0px -55% 0px" });
      links.forEach(function (l) { io.observe(l[1]); }); }
    var hero = D.getElementById("main"); if (hero && "IntersectionObserver" in window) new IntersectionObserver(function (es) { r.classList.toggle("show", !es[0].isIntersecting); }, { threshold: .15 }).observe(hero);
    return r;
  }
  function landing() {
    var app = D.getElementById("app"); if (!app) return;
    var hero = app.querySelector(":scope > .lhero"); if (!hero || hero.__l84) return; hero.__l84 = 1;
    H.classList.add("s84l"); H.classList.remove("s84");
    var hr = hero.querySelector(".hr"); if (hr) { hr.textContent = ""; hr.classList.add("l84hr"); hr.appendChild(shrinker()); }
    var pp = D.querySelector("#pub .ph.secp"); if (pp) pp.replaceWith(codeWin());
    var ap = D.querySelector("#adv .ph.secp"); if (ap) ap.replaceWith(adWin());
    [].forEach.call(D.querySelectorAll(".steps4, .fgrid, .wgrid, .rgrid, .faq2, .nums2"), function (g) { g.classList.add("l84g"); });
    if (!app.querySelector(".l84rail")) app.appendChild(rail());
    try { proofs(D.getElementById("faq")); } catch (e) {}
    if ("IntersectionObserver" in window && !RM) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("l84in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -10% 0px" });
      [].forEach.call(D.querySelectorAll(".l84g, .l84code, .l84ad"), function (n) { io.observe(n); }); }
    else [].forEach.call(D.querySelectorAll(".l84g, .l84code, .l84ad"), function (n) { n.classList.add("l84in"); });
  }

  /* v86: ✅ ASB Rewards ke asli payment proof (naam + amount + screenshot) */
  var MAIN = "https://asbrewards.online";
  function proofs(before) {
    if (!before || D.querySelector(".pp86")) return;
    var sec = mk("section", "lsec pp86"), inn = mk("div", "in"); sec.appendChild(inn);
    inn.appendChild(mk("h2", null, L("Asli payment proofs ✅", "Real payment proofs ✅")));
    var sub = mk("p", "pp86s", L("ASB parivaar ke logon ko bheja gaya paisa — naam aur amount ke saath (UPI / number chhupa hua).", "Money sent to the ASB family — with name and amount (UPI / numbers hidden).")); inn.appendChild(sub);
    var row = mk("div", "pp86r"); inn.appendChild(row);
    var ac = mk("div", "pp86a"), a1 = mk("a", "btn pp86b", "📢 " + L("Telegram proof channel", "Telegram proof channel")), a2 = mk("a", "btn ghost pp86b", "📊 " + L("Sab proof dekho", "See all proofs"));
    a1.href = "https://t.me/+_AFQYKV8UNdjMjFl"; a2.href = MAIN + "/proofs"; a1.target = a2.target = "_blank"; a1.rel = a2.rel = "noopener"; ac.appendChild(a1); ac.appendChild(a2); inn.appendChild(ac);
    before.parentNode.insertBefore(sec, before);
    fetch(MAIN + "/api/proofs").then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.items || !d.items.length) { sec.remove(); return; }
      if (d.channel) a1.href = d.channel;
      sub.textContent += " · " + "₹" + Math.round((d.total_p || 0) / 100).toLocaleString("en-IN") + " · " + d.n + " payments";
      d.items.slice(0, 12).forEach(function (it) { var c = mk("div", "pp86c"), im = mk("div", "pp86i"), rs = "₹" + ((it.a || 0) / 100).toLocaleString("en-IN");
        if (it.img) { var i = new Image(); i.loading = "lazy"; i.alt = ""; i.src = MAIN + it.img; im.appendChild(i); } else { im.classList.add("rc"); im.appendChild(mk("b", null, "✅")); im.appendChild(mk("span", null, rs)); }
        c.appendChild(im); c.appendChild(mk("b", null, it.n)); c.appendChild(mk("em", null, rs + (it.m ? " · " + it.m : ""))); row.appendChild(c); });
    }).catch(function () { sec.remove(); });
  }

  function tick() { try { shell(); } catch (e) {} try { landing(); } catch (e) {} }
  var app0 = D.getElementById("app"); if (app0 && "MutationObserver" in window) new MutationObserver(tick).observe(app0, { childList: true });
  tick();

  var css =
  /* ---------- sidebar ---------- */
  ".s84 .side{display:flex;flex-direction:column;gap:2px;width:268px;padding:12px 12px 14px;background:linear-gradient(180deg,var(--s1),var(--bg));transition:width .25s cubic-bezier(.2,.9,.25,1),transform .35s cubic-bezier(.2,.9,.25,1)}" +
  ".s84 .side>*{flex:none}.s84 .side>h6{margin:14px 12px 6px;font-size:.66rem;letter-spacing:.1em;opacity:.6;white-space:nowrap}" +
  ".s84 .side>button{position:relative;z-index:1;display:flex;align-items:center;gap:11px;padding:8px 10px;border-radius:13px;font-size:.92rem;font-weight:650;color:var(--mu);white-space:nowrap;overflow:hidden;transition:color .2s,background .2s}" +
  ".s84 .side>button:hover{color:var(--tx);background:rgba(124,77,255,.08)}" +
  ".s84 .side>button.on{background:transparent!important;box-shadow:none!important;color:#fff!important}" +
  ".s84 .side>button i{flex:none;width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:var(--s2);font-size:1rem;transition:background .2s,transform .25s}" +
  ".s84 .side>button:hover i{transform:scale(1.06)}.s84 .side>button.on i{background:rgba(255,255,255,.18)}" +
  ".s84ind{position:absolute;left:12px;right:12px;top:0;height:48px;border-radius:13px;background:linear-gradient(135deg,var(--pu),var(--pu2));box-shadow:0 12px 26px -10px rgba(124,77,255,.75);transition:transform .5s cubic-bezier(.2,.9,.25,1.15),height .3s,opacity .2s;z-index:0;pointer-events:none;opacity:0}" +
  ".s84ind::before{content:'';position:absolute;left:-12px;top:22%;bottom:22%;width:4px;border-radius:0 4px 4px 0;background:#fff;opacity:.9}" +
  ".s84u{position:relative;z-index:1;display:flex;align-items:center;gap:10px;padding:10px;margin:0 0 6px;border-radius:16px;background:linear-gradient(135deg,rgba(124,77,255,.18),rgba(34,197,94,.08));border:1px solid var(--bd);overflow:hidden}" +
  ".s84av{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-weight:900;color:#fff;background:linear-gradient(135deg,#a78bfa,#7c4dff)}" +
  ".s84w{min-width:0;flex:1}.s84w b{display:block;font-size:.84rem;white-space:nowrap}.s84w small{display:block;font-size:.76rem;font-weight:800;color:var(--gr);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
  ".s84 .side .s84wd{display:inline-block!important;width:auto!important;flex:none!important;margin:0!important;border:0;padding:6px 10px!important;border-radius:10px;font-size:.72rem;font-weight:800;color:#fff;background:linear-gradient(135deg,#22c55e,#15803d)}" +
  ".s84ft{margin-top:auto!important;padding-top:10px;border-top:1px solid var(--bd);display:flex;gap:6px}" +
  ".s84 .side .s84ft button{display:block!important;width:auto!important;flex:1!important;text-align:center!important;border:0;padding:9px 10px!important;border-radius:11px;background:var(--s2);color:var(--mu);font-size:.78rem;font-weight:700;white-space:nowrap}.s84ft button:hover{color:var(--tx)}.s84out:hover{color:var(--re)!important}" +
  ".s84bg,.s84tab{display:none}" +
  ".s84 .side .s84pp{margin-top:10px!important;border:1px dashed var(--bd)!important;border-radius:12px!important;padding:10px 12px!important;color:var(--gr)!important;font-weight:800!important;background:none!important;width:100%;text-align:left}" +
  "html.s84min .side .s84pp{font-size:0!important;text-align:center}html.s84min .side .s84pp::before{content:'✅';font-size:1rem}" +
  ".pp86s{color:var(--mu);margin:-4px 0 14px}.pp86r{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px;scrollbar-width:none}.pp86r::-webkit-scrollbar{display:none}" +
  ".pp86c{flex:0 0 130px;scroll-snap-align:start;display:flex;flex-direction:column;gap:2px;min-width:0}.pp86i{width:130px;height:182px;border-radius:16px;overflow:hidden;background:var(--s2);border:1px solid var(--bd);display:grid;place-items:center}" +
  ".pp86i img{width:100%;height:100%;object-fit:cover;object-position:top}.pp86i.rc{background:linear-gradient(160deg,#22c55e,#15803d);color:#fff;align-content:center;gap:4px}.pp86i.rc b{font-size:1.6rem}.pp86i.rc span{font-weight:900}" +
  ".pp86c>b{font-size:.82rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pp86c>em{font-style:normal;font-size:.74rem;font-weight:800;color:var(--gr)}.pp86a{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.pp86a .btn{width:auto}" +
  /* rail (chhota) — sirf desktop */
  "@media (min-width:901px){html.s84min .side{width:80px}html.s84min .side>button{font-size:0;justify-content:center;padding:8px}html.s84min .side>button i{font-size:1rem}" +
  "html.s84min .side>h6{font-size:0;margin:10px 18px;height:1px;background:var(--bd)}html.s84min .s84u{justify-content:center;padding:8px}html.s84min .s84w,html.s84min .s84wd{display:none}" +
  "html.s84min .s84ft{flex-direction:column}html.s84min .s84out{font-size:0}html.s84min .s84out::before{content:'↪';font-size:.9rem}" +
  "html.s84min .side>button::after{content:attr(data-tip);position:fixed;left:88px;margin-top:2px;padding:6px 10px;border-radius:9px;background:#1f1d3f;color:#fff;font-size:.78rem;font-weight:700;white-space:nowrap;opacity:0;transform:translateX(-6px);pointer-events:none;transition:.18s;box-shadow:0 8px 20px rgba(0,0,0,.35)}" +
  "html.s84min .side>button:hover::after{opacity:1;transform:none}}" +
  /* mobile drawer + bottom bar */
  "@media (max-width:900px){.s84 .side{top:0!important;height:100%!important;z-index:60!important;width:min(300px,86vw)!important;box-shadow:24px 0 60px rgba(0,0,0,.35)}" +
  ".s84bg{display:block;position:fixed;inset:0;z-index:55;background:rgba(6,5,20,.48);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:opacity .3s}.s84bg.on{opacity:1;pointer-events:auto}" +
  ".s84mini{display:none}.s84 .top>.icb{display:none}.s84 .fab{display:none!important}.s84 main.pg{padding-bottom:104px!important}" +
  ".s84tab{display:grid;grid-template-columns:repeat(5,1fr);align-items:center;position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:50;height:64px;padding:0 4px;border-radius:22px;background:rgba(19,18,42,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--bd);box-shadow:0 16px 40px -12px rgba(0,0,0,.55)}" +
  "[data-theme=light] .s84tab{background:rgba(255,255,255,.92)}" +
  ".s84t{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;border:0;background:none;color:var(--mu);padding:6px 0;font-weight:700}.s84t small{font-size:.64rem}" +
  ".s84t .ic{width:28px;height:28px;display:grid;place-items:center;font-size:1.05rem;transition:transform .25s}.s84t .ic i{font-style:normal;display:grid;place-items:center}.s84t .ic img,.s84t .ic .i3d{width:24px;height:24px}" +
  ".s84t.on{color:var(--pl)}.s84t.on .ic{transform:translateY(-2px)}.s84t.on::after{content:'';position:absolute;bottom:1px;width:18px;height:3px;border-radius:3px;background:linear-gradient(90deg,var(--pu),#ff4fd8);animation:s84dot .4s cubic-bezier(.2,1.4,.4,1)}" +
  ".s84t.plus .pl{width:52px;height:52px;margin-top:-26px;border-radius:18px;display:grid;place-items:center;font-size:1.9rem;font-weight:400;color:#fff;background:linear-gradient(135deg,#8b5cf6,#5b2ee0);box-shadow:0 10px 24px rgba(124,77,255,.55),0 0 0 5px var(--bg)}" +
  ".s84t:active .ic,.s84t.plus:active .pl{transform:scale(.9)}}" +
  "@media (max-width:420px){.s84 .top{gap:6px!important;padding-left:12px!important;padding-right:12px!important}.s84 .top .bal{padding:6px 9px!important;font-size:.84rem!important}.s84 .top .thb{width:34px;height:34px}}" +
  /* dashboard: hero panel + patti */
  ".d84h{position:relative;display:grid;grid-template-columns:1fr;margin-bottom:14px;border-radius:24px;overflow:hidden;isolation:isolate;color:#fff;background:linear-gradient(160deg,#211656,#120f2c 70%);border:1px solid #3b2a7a;box-shadow:0 20px 44px -24px rgba(124,77,255,.6)}" +
  ".d84h>.box{background:none!important;border:0!important;border-radius:0!important;margin:0!important;box-shadow:none!important;color:inherit}" +
  ".d84h>.box.exp{border-top:1px solid rgba(255,255,255,.1)!important}.d84h>.box.exp small,.d84h>.box.today small{color:#c8c3ee!important}" +
  ".d84h>.box.mon{display:flex;align-items:center;gap:8px;padding:12px 18px!important;border-top:1px solid rgba(255,255,255,.1)!important}.d84h>.box.mon select{background:rgba(255,255,255,.1)!important;color:#fff!important;border:1px solid rgba(255,255,255,.18)!important}.d84h>.box.mon select option{color:#111}" +
  ".d84g{position:absolute;right:-60px;top:-80px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(167,139,250,.45),transparent 65%);z-index:-1;animation:s84breathe 7s ease-in-out infinite}" +
  "@media (min-width:760px){.d84h{grid-template-columns:1.25fr 1fr}.d84h>.box.exp{border-top:0!important;border-left:1px solid rgba(255,255,255,.1)!important}.d84h>.box.mon{grid-column:1/-1}}" +
  ".d84s{gap:0!important;border-radius:22px;background:var(--s1);border:1px solid var(--bd);overflow:hidden}" +
  ".d84s>.box{border:0!important;border-radius:0!important;background:none!important;min-height:0!important;padding:16px!important;box-shadow:none!important}" +
  ".d84s>.box:nth-child(odd){border-right:1px solid var(--bd)!important}.d84s>.box:nth-child(-n+2){border-bottom:1px solid var(--bd)!important}" +
  ".d84s>.box .ic{width:40px!important;height:40px!important}" +
  "@media (min-width:1100px){.d84s{grid-template-columns:repeat(4,minmax(0,1fr))!important}.d84s>.box{border-bottom:0!important;border-right:1px solid var(--bd)!important}.d84s>.box:last-child{border-right:0!important}}" +
  ".s84 .pg .box{box-shadow:none}" +
  /* ---------- landing ---------- */
  ".l84hr{display:flex;align-items:center;justify-content:center}" +
  ".l84v{position:relative;width:min(440px,100%);margin:0 auto}" +
  ".l84glow{position:absolute;inset:12% 6%;border-radius:40px;background:conic-gradient(from 90deg,#7c4dff,#ff4fd8,#22c3ee,#7c4dff);filter:blur(40px);opacity:.35;animation:s84spin 16s linear infinite}" +
  ".l84card,.l84code,.l84ad{position:relative;border-radius:22px;background:var(--s1);border:1px solid var(--bd);box-shadow:0 30px 60px -28px rgba(40,20,120,.5);overflow:hidden}" +
  ".l84card{padding:0 16px 16px}" +
  ".l84bar{display:flex;align-items:center;gap:6px;margin:0 -16px 14px;padding:10px 14px;border-bottom:1px solid var(--bd);background:var(--s2)}.l84bar i{width:9px;height:9px;border-radius:50%;background:#ff5f57}.l84bar i+i{background:#febc2e}.l84bar i+i+i{background:#28c840}.l84bar span{margin-left:8px;font-size:.72rem;color:var(--mu);font-weight:600}" +
  ".l84url{padding:11px 12px;border-radius:12px;background:var(--s2);border:1px dashed var(--bd);overflow:hidden;white-space:nowrap}" +
  ".l84long{display:inline-block;font-size:.76rem;color:var(--mu);font-family:ui-monospace,Menlo,monospace;clip-path:inset(0 100% 0 0)}" +
  ".l84arrow{display:grid;place-items:center;height:30px}.l84arrow svg{width:20px;height:20px;fill:none;stroke:var(--pl);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;opacity:0}" +
  ".l84short{display:flex;align-items:center;gap:0;padding:12px;border-radius:14px;background:linear-gradient(135deg,rgba(124,77,255,.16),rgba(255,79,216,.1));border:1px solid rgba(124,77,255,.35);font-size:.9rem;opacity:0;transform:scale(.9)}" +
  ".l84short b{font-weight:700;color:var(--mu)}.l84short em{font-style:normal;font-weight:900;color:var(--pl)}.l84cp{margin-left:auto;padding:5px 10px;border-radius:9px;font-size:.7rem;font-weight:800;color:#fff;background:linear-gradient(135deg,var(--pu),var(--pu2))}" +
  ".l84stats{display:grid;grid-template-columns:auto auto 1fr;gap:14px;align-items:end;margin-top:14px}.l84stats small{display:block;font-size:.66rem;color:var(--mu);font-weight:700}.l84stats b{font-size:1.25rem;font-weight:900;font-variant-numeric:tabular-nums}.l84pts{color:var(--gr)}" +
  ".l84bars{display:flex;align-items:flex-end;gap:4px;height:40px;justify-content:flex-end}.l84bars i{width:9px;border-radius:4px 4px 2px 2px;background:linear-gradient(180deg,#a78bfa,#7c4dff);height:12%;transform-origin:bottom}" +
  ".l84v.go .l84long{animation:l84type 1.3s steps(40) .1s forwards,l84squeeze .5s cubic-bezier(.6,0,.4,1) 1.7s forwards}" +
  ".l84v.go .l84arrow svg{animation:l84drop .5s ease 1.75s both}.l84v.go .l84short{animation:l84pop .55s cubic-bezier(.2,1.4,.4,1) 2s both}.l84v.go .l84cp{animation:l84cp 1.2s ease 2.8s both}" +
  ".l84v.go .l84bars i{animation:l84bar 1.6s cubic-bezier(.2,.9,.25,1) both}" +
  ".l84v.go .l84bars i:nth-child(1){--h:30%;animation-delay:2.3s}.l84v.go .l84bars i:nth-child(2){--h:48%;animation-delay:2.4s}.l84v.go .l84bars i:nth-child(3){--h:40%;animation-delay:2.5s}.l84v.go .l84bars i:nth-child(4){--h:66%;animation-delay:2.6s}.l84v.go .l84bars i:nth-child(5){--h:58%;animation-delay:2.7s}.l84v.go .l84bars i:nth-child(6){--h:82%;animation-delay:2.8s}.l84v.go .l84bars i:nth-child(7){--h:100%;animation-delay:2.9s}" +
  ".l84v.out .l84short,.l84v.out .l84arrow svg,.l84v.out .l84long{transition:opacity .35s;opacity:0!important}.l84v.out .l84bars i{transition:height .35s;height:12%!important}" +
  ".l84v.st .l84long{clip-path:none;opacity:.5}.l84v.st .l84arrow svg,.l84v.st .l84short{opacity:1;transform:none}.l84v.st .l84bars i{height:70%}" +
  /* code + ad windows */
  ".l84code .l84bar,.l84ad .l84bar{margin:0}.l84code pre{margin:0;padding:16px;font:600 .78rem/1.65 ui-monospace,Menlo,monospace;white-space:pre-wrap;color:var(--tx)}" +
  ".l84code .c{color:var(--mu)}.l84code .k{color:#ff79c6}.l84code .a{color:#8be9fd}.l84code .s{color:#50fa7b}[data-theme=light] .l84code .s{color:#15803d}[data-theme=light] .l84code .a{color:#0369a1}[data-theme=light] .l84code .k{color:#be185d}" +
  ".l84code code>span{opacity:0;transition:opacity .4s}.l84code.l84in code>span{opacity:1}.l84code.l84in code>span:nth-child(2){transition-delay:.25s}.l84code.l84in code>span:nth-child(3){transition-delay:.4s}.l84code.l84in code>span:nth-child(4){transition-delay:.55s}.l84code.l84in code>span:nth-child(5){transition-delay:.7s}.l84code.l84in code>span:nth-child(n+6){transition-delay:.9s}" +
  ".l84ok{display:flex;align-items:center;gap:8px;margin:0 16px 16px;padding:10px 12px;border-radius:12px;background:rgba(34,197,94,.12);color:var(--gr);font-weight:800;font-size:.8rem;opacity:0;transform:translateY(8px);transition:.5s 1.3s}.l84code.l84in .l84ok{opacity:1;transform:none}.l84ok i{width:8px;height:8px;border-radius:50%;background:var(--gr);box-shadow:0 0 0 4px rgba(34,197,94,.2)}" +
  ".l84adc{display:flex;align-items:center;gap:10px;margin:16px;padding:12px;border-radius:14px;background:var(--s2);border:1px solid var(--bd)}.l84ai{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#ff4f8b,#a64dff)}" +
  ".l84adc b{display:block;font-size:.86rem}.l84adc small{font-size:.68rem;color:var(--mu)}.l84ab{margin-left:auto;padding:6px 12px;border-radius:10px;font-size:.74rem;font-weight:800;color:#fff;background:linear-gradient(135deg,var(--pu),var(--pu2))}" +
  ".l84am{display:grid;grid-template-columns:repeat(3,1fr);margin:0 16px;border-radius:14px;border:1px solid var(--bd);overflow:hidden}.l84am div{padding:10px;text-align:center}.l84am div+div{border-left:1px solid var(--bd)}.l84am small{display:block;font-size:.64rem;color:var(--mu);font-weight:700}.l84am b{font-size:1rem;font-weight:900}" +
  ".l84line{margin:8px 16px 16px;height:60px}.l84line svg{width:100%;height:100%;overflow:visible}.l84line path{fill:none;stroke:var(--pl);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:400;stroke-dashoffset:400;vector-effect:non-scaling-stroke}.l84ad.l84in .l84line path{animation:l84ln 1.6s cubic-bezier(.5,0,.2,1) .3s forwards}" +
  /* boxes → saaf list */
  ".s84l .l84g.nums2{gap:0;border-radius:18px;background:var(--s1);border:1px solid var(--bd);overflow:hidden}.s84l .nums2>div{border:0!important;border-radius:0!important;background:none!important}.s84l .nums2>div+div{border-left:1px solid var(--bd)!important}" +
  "@media (max-width:900px){.s84l .nums2>div:nth-child(3){border-left:0!important}.s84l .nums2>div:nth-child(n+3){border-top:1px solid var(--bd)!important}}" +
  ".s84l .fgrid.l84g{gap:0!important;border-top:1px solid var(--bd)}.s84l .fgrid.l84g>*{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;border-bottom:1px solid var(--bd)!important;padding:16px 8px!important;opacity:0;transform:translateY(14px);transition:opacity .5s,transform .6s cubic-bezier(.2,.9,.25,1)}" +
  ".s84l .fgrid.l84g.l84in>*{opacity:1;transform:none}.s84l .fgrid.l84g>*:nth-child(3n+2){transition-delay:.08s}.s84l .fgrid.l84g>*:nth-child(3n){transition-delay:.16s}" +
  "@media (min-width:861px){.s84l .fgrid.l84g>*:not(:nth-child(3n)){border-right:1px solid var(--bd)!important}.s84l .fgrid.l84g>*{padding:20px 18px!important}}" +
  "@media (max-width:860px){.s84l .fgrid.l84g>*:nth-child(odd){border-right:1px solid var(--bd)!important}}" +
  ".s84l .wgrid.l84g{gap:0!important;border-radius:22px;border:1px solid var(--bd);overflow:hidden;background:var(--s1)}.s84l .wgrid.l84g>*{border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important}" +
  ".s84l .wgrid.l84g>*+*{border-top:1px solid var(--bd)!important}@media (min-width:901px){.s84l .wgrid.l84g>*+*{border-top:0!important;border-left:1px solid var(--bd)!important}}" +
  ".s84l .steps4.l84g{position:relative;gap:0!important}.s84l .steps4.l84g>*{background:none!important;border:0!important;box-shadow:none!important;position:relative;opacity:0;transform:translateY(16px);transition:opacity .5s,transform .6s cubic-bezier(.2,.9,.25,1)}" +
  ".s84l .steps4.l84g.l84in>*{opacity:1;transform:none}.s84l .steps4.l84g.l84in>*:nth-child(2){transition-delay:.15s}.s84l .steps4.l84g.l84in>*:nth-child(3){transition-delay:.3s}" +
  ".s84l .steps4.l84g>*:not(:last-child)::after{content:'';position:absolute;background:linear-gradient(90deg,var(--pu),#ff4fd8);border-radius:2px;transition:transform .8s cubic-bezier(.2,.9,.25,1) .4s}" +
  "@media (min-width:901px){.s84l .steps4.l84g>*:not(:last-child)::after{right:-14%;top:58px;width:28%;height:2px;transform:scaleX(0);transform-origin:left}.s84l .steps4.l84g.l84in>*::after{transform:scaleX(1)}}" +
  "@media (max-width:900px){.s84l .steps4.l84g>*:not(:last-child)::after{left:50%;bottom:-6px;width:2px;height:22px;transform:scaleY(0);transform-origin:top}.s84l .steps4.l84g.l84in>*::after{transform:scaleY(1)}.s84l .steps4.l84g>*{padding-bottom:26px!important}}" +
  ".s84l .faq2.l84g>*{border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;border-bottom:1px solid var(--bd)!important;margin:0!important}" +
  ".s84l .lsec.alt{background:none}" +
  /* section rail */
  ".l84rail{display:none}" +
  "@media (min-width:1380px){.l84rail{display:flex;flex-direction:column;gap:2px;position:fixed;left:22px;top:50%;z-index:20;width:150px;padding:12px 10px;border-radius:18px;background:var(--s1);border:1px solid var(--bd);box-shadow:0 20px 40px -24px rgba(0,0,0,.4);transform:translate(-20px,-50%);opacity:0;pointer-events:none;transition:opacity .35s,transform .45s cubic-bezier(.2,.9,.25,1)}" +
  ".l84rail.show{opacity:1;transform:translate(0,-50%);pointer-events:auto}.l84rail>small{font-size:.66rem;color:var(--mu);font-weight:800;padding:0 10px 6px}" +
  ".l84rail a{position:relative;z-index:1;padding:7px 10px;border-radius:10px;font-size:.8rem;font-weight:700;color:var(--mu);text-decoration:none;transition:color .2s}.l84rail a:hover{color:var(--tx)}.l84rail a.on{color:#fff}" +
  ".l84rp{position:absolute;left:10px;right:10px;top:0;border-radius:10px;background:linear-gradient(135deg,var(--pu),var(--pu2));transition:transform .45s cubic-bezier(.2,.9,.25,1.1),height .3s,opacity .2s;opacity:0;z-index:0}}" +
  "@keyframes l84type{to{clip-path:inset(0 0 0 0)}}@keyframes l84squeeze{to{transform:scaleX(.2);opacity:0;filter:blur(2px)}}@keyframes l84drop{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}" +
  "@keyframes l84pop{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:none}}@keyframes l84cp{0%,100%{transform:none}30%{transform:scale(1.12)}}" +
  "@keyframes l84bar{from{height:12%}to{height:var(--h)}}@keyframes l84ln{to{stroke-dashoffset:0}}" +
  "@keyframes s84spin{to{transform:rotate(360deg)}}@keyframes s84breathe{50%{transform:scale(1.15);opacity:.7}}@keyframes s84dot{from{width:0}}" +
  "@media (prefers-reduced-motion:reduce){.s84ind,.l84rp{transition:none!important}.l84glow,.d84g{animation:none!important}.s84l .l84g>*{opacity:1!important;transform:none!important}}";
  var st = D.createElement("style"); st.id = "sh84css"; st.textContent = css; D.head.appendChild(st);
})();
