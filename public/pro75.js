/* Copyright by - @asbhaibsr · All rights reserved. · Bina likhit permission copy / use / bechna mana hai — LICENSE dekho. */
/* v75 · ASB Links — "zanjeer" (chain) wala premium layer. Har jagah alag asar, sab CSS / chhota JS — server par koi bojh nahi.
   Login: ghoomne wala selector · zanjeer latch tick · aankh ka aperture · Google ke 4 rang ke kone · tooti zanjeer error · press wala button
   App: link-tag toast · neeche ki patti me sarakne wali carriage · + ka 3D ghumaav · kamai ke ghoomne wale ank · tiles ka deal · khaali jagah ki zanjeer
   Admin: hara seal (approve) / laal tape (mana) · ubhre number · dhaari wali table */
(function () {
  "use strict";
  if (window.__pro75) return; window.__pro75 = 1;
  var D = document, H = D.documentElement, RM = false;
  try { RM = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function mk(t, c, txt) { var e = D.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  var LINKS = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 30"><g fill="none" stroke-width="4" stroke-linecap="round"><rect x="3" y="7" width="24" height="15" rx="7.5" stroke="#b39bff" transform="rotate(-14 15 14.5)"/><rect x="37" y="8" width="24" height="15" rx="7.5" stroke="#ffd34d" transform="rotate(14 49 15.5)"/></g><g stroke="#ffd34d" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M31 6v4M28 3l1.5 3M34 3l-1.5 3"/></g></svg>');

  var css = [
    /* ── Login: ghoomne wala selector (Login / Naya account) ── */
    ".acard .tabs{position:relative;isolation:isolate}",
    ".acard .tabs button{position:relative;z-index:1;transition:color .3s}",
    ".acard .tabs button.on{background:transparent!important;color:#fff}",
    ".rs75{position:absolute;top:4px;bottom:4px;left:4px;width:0;border-radius:11px;z-index:0;pointer-events:none;transition:left .52s cubic-bezier(.3,1.35,.4,1),width .52s cubic-bezier(.3,1.35,.4,1);",
    "  background:repeating-linear-gradient(180deg,rgba(255,255,255,.1) 0 2px,transparent 2px 6px),linear-gradient(135deg,var(--pu,#7c4dff),#a855f7 60%,#ec4899);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -3px 0 rgba(0,0,0,.25),0 6px 16px -6px rgba(124,77,255,.8)}",
    ".rs75.roll{animation:rs75r .56s cubic-bezier(.35,1.2,.45,1)}",
    "@keyframes rs75r{0%{transform:perspective(260px) rotateX(0)}45%{transform:perspective(260px) rotateX(-200deg) scale(1.06,.86)}100%{transform:perspective(260px) rotateX(-360deg)}}",
    /* ── zanjeer latch (18+ / rules wala tick) ── */
    ".t88 .t88b{position:relative;width:34px;height:22px;border:0!important;border-radius:0;background:none!important;transform:none!important;display:block}",
    ".t88 .t88b::before,.t88 .t88b::after{content:''!important;position:absolute;top:5px;width:17px;height:11px;border-radius:7px;border:3px solid #b39bff;box-sizing:border-box;transition:transform .45s cubic-bezier(.3,1.6,.4,1),border-color .25s,box-shadow .25s;color:transparent!important;font-size:0!important}",
    ".t88 .t88b::before{left:0;transform:rotate(-16deg)}",
    ".t88 .t88b::after{left:17px;transform:translate(5px,-4px) rotate(58deg);border-color:rgba(179,155,255,.55);border-style:dashed}",
    ".t88 input:checked+.t88b::before{border-color:#ffd34d;box-shadow:0 0 10px rgba(255,211,77,.55);transform:rotate(-6deg)}",
    ".t88 input:checked+.t88b::after{left:11px;border-style:solid;border-color:#22c55e;box-shadow:0 0 10px rgba(34,197,94,.6);transform:translate(0,0) rotate(6deg)}",
    ".t88 input:focus-visible+.t88b{outline:2px solid #ffd34d;outline-offset:3px;border-radius:6px}",
    ".t88 input:checked+.t88b{animation:lt75 .5s}",
    "@keyframes lt75{30%{transform:scale(1.12)}}",
    /* ── aankh ka aperture (password dikhao) ── */
    ".pwr.ap75::after{content:'';position:absolute;inset:0;border-radius:14px;pointer-events:none;background:linear-gradient(100deg,transparent 0 34%,rgba(255,211,77,.32) 44%,rgba(255,255,255,.55) 50%,transparent 60%);background-size:300% 100%;animation:ap75s .6s ease-out forwards}",
    "@keyframes ap75s{from{background-position:100% 0}to{background-position:0 0}}",
    ".pwr .eye{transition:transform .2s}",
    ".pwr .eye::before{content:'';position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px;border-radius:50%;border:2px solid #ffd34d;opacity:0;pointer-events:none}",
    ".pwr.ap75 .eye::before{animation:ap75i .55s ease-out}",
    "@keyframes ap75i{0%{opacity:1;transform:scale(.3)}60%{opacity:.9;transform:scale(1.1)}100%{opacity:0;transform:scale(1.5)}}",
    /* ── Google: 4 rang ke kone aakar jud jaate hain ── */
    ".gwrap{position:relative}.gf75{position:absolute;pointer-events:none;z-index:2}",
    ".gc75{position:absolute;width:16px;height:16px;pointer-events:none;border:3px solid;opacity:0;animation:gc75 .7s cubic-bezier(.3,1.5,.4,1) forwards}",
    ".gc75.a{left:-6px;top:-6px;border-color:#4285f4 transparent transparent #4285f4;border-radius:8px 0 0 0;--gx:-26px;--gy:-20px}",
    ".gc75.b{right:-6px;top:-6px;border-color:#ea4335 #ea4335 transparent transparent;border-radius:0 8px 0 0;--gx:26px;--gy:-20px;animation-delay:.07s}",
    ".gc75.c{right:-6px;bottom:-6px;border-color:transparent #fbbc05 #fbbc05 transparent;border-radius:0 0 8px 0;--gx:26px;--gy:20px;animation-delay:.14s}",
    ".gc75.d{left:-6px;bottom:-6px;border-color:transparent transparent #34a853 #34a853;border-radius:0 0 0 8px;--gx:-26px;--gy:20px;animation-delay:.21s}",
    "@keyframes gc75{0%{opacity:0;transform:translate(var(--gx),var(--gy)) rotate(25deg) scale(.6)}100%{opacity:1;transform:none}}",
    /* ── tooti zanjeer wala error ── */
    ".acard .err:not(:empty),.aform .err:not(:empty){position:relative;padding:9px 12px 9px 46px;border-radius:12px;color:#ff6b7f;background:linear-gradient(90deg,rgba(239,68,68,.18),rgba(239,68,68,.04));box-shadow:inset 3px 0 0 #ef4444;animation:er75 .5s cubic-bezier(.3,1.6,.4,1)}",
    ".acard .err:not(:empty)::before,.acard .err:not(:empty)::after,.aform .err:not(:empty)::before,.aform .err:not(:empty)::after{content:'';position:absolute;top:50%;width:13px;height:9px;margin-top:-5px;border:2.5px solid #ef4444;box-sizing:border-box}",
    ".acard .err:not(:empty)::before,.aform .err:not(:empty)::before{left:10px;border-right:0;border-radius:6px 0 0 6px;animation:er75a .5s ease-out both}",
    ".acard .err:not(:empty)::after,.aform .err:not(:empty)::after{left:25px;border-left:0;border-radius:0 6px 6px 0;animation:er75b .5s ease-out both}",
    "@keyframes er75{0%{transform:translateX(-10px);opacity:0}40%{transform:translateX(6px);opacity:1}70%{transform:translateX(-3px)}100%{transform:none}}",
    "@keyframes er75a{0%{transform:translateX(3px)}100%{transform:translateX(-1px) rotate(-14deg)}}",
    "@keyframes er75b{0%{transform:translateX(-3px)}100%{transform:translateX(1px) rotate(14deg)}}",
    /* ── press wala button + zanjeer spinner (login / signup) ── */
    ".acard .btn.full{position:relative;box-shadow:0 6px 0 #3b1c9e,0 14px 26px -10px rgba(124,77,255,.7);transition:transform .08s,box-shadow .08s}",
    ".acard .btn.full:active:not(:disabled){transform:translateY(4px);box-shadow:0 2px 0 #3b1c9e,0 6px 14px -8px rgba(124,77,255,.7)}",
    ".acard .btn.full:disabled{opacity:.8}",
    ".acard .btn.full:disabled::after{content:'';width:22px;height:13px;border-radius:7px;border:3px solid rgba(255,255,255,.85);border-right-color:transparent;box-sizing:border-box;animation:sp75 .8s linear infinite}",
    "@keyframes sp75{to{transform:rotate(360deg)}}",
    /* ── link-tag toast (chhed + dhaga, latak kar aata hai) ── */
    "#toast.toast{width:max-content;max-width:min(92vw,440px);padding-left:38px;border-radius:10px 16px 16px 10px;-webkit-mask:radial-gradient(circle 6px at 19px 50%,transparent 97%,#000 100%);mask:radial-gradient(circle 6px at 19px 50%,transparent 97%,#000 100%);background:linear-gradient(135deg,#2a1f63,#1b1733)!important;color:#fff;border:1px solid rgba(255,211,77,.35)!important}",
    "#toast.toast::before{content:'';position:absolute;left:11px;top:50%;width:16px;height:16px;margin-top:-8px;border-radius:50%;box-shadow:0 0 0 2px #ffd34d;pointer-events:none}",
    "#toast.toast.on{animation:tg75 .75s cubic-bezier(.3,1.45,.4,1)}",
    "@keyframes tg75{0%{transform:translate(-50%,22px) rotate(-10deg)}50%{transform:translate(-50%,0) rotate(4deg)}78%{transform:translate(-50%,0) rotate(-1.6deg)}100%{transform:translate(-50%,0) rotate(0)}}",
    /* ── neeche ki patti: sarakne wali carriage + 3D plus ── */
    ".s84tab{isolation:isolate}",
    ".s84tab .s84t.on::after{display:none!important}",
    ".cg75{position:absolute;bottom:6px;left:0;width:34px;height:4px;border-radius:4px;z-index:0;pointer-events:none;background:linear-gradient(90deg,#7c4dff,#ffd34d);box-shadow:0 0 10px rgba(255,211,77,.7);transition:transform .5s cubic-bezier(.3,1.4,.4,1)}",
    ".cg75.mv{animation:cg75 .5s cubic-bezier(.3,1.4,.4,1)}",
    "@keyframes cg75{40%{width:58px}}",
    ".cg75::before,.cg75::after{content:'';position:absolute;top:-3px;width:6px;height:10px;border-radius:3px;border:2px solid #ffd34d;box-sizing:border-box}",
    ".cg75::before{left:-5px}.cg75::after{right:-5px}",
    ".s84t.plus .pl{display:inline-block;transition:transform .2s}",
    ".s84t.plus.fl75 .pl{animation:pl75 .6s cubic-bezier(.3,1.4,.4,1)}",
    "@keyframes pl75{0%{transform:perspective(200px) rotateY(0)}100%{transform:perspective(200px) rotateY(360deg)}}",
    /* ── kamai ke ghoomne wale ank (aaj ki kamai) ── */
    ".oh75{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    ".od75{display:flex;align-items:flex-end;gap:2px;font-weight:900;line-height:1;margin:4px 0 2px}",
    ".od75 .w{--n:0;position:relative;display:inline-block;width:.68em;height:1.12em;overflow:hidden;border-radius:6px;background:linear-gradient(180deg,#5a3000,#ffe48a 22%,#fff6c4 38%,#ffd34d 64%,#b86f00 88%,#4a2600);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3),0 3px 0 #4a2600}",
    ".od75 .w::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,8,0,.5),transparent 30%,transparent 70%,rgba(20,8,0,.55));pointer-events:none}",
    ".od75 .w i{position:absolute;left:0;right:0;top:0;font-style:normal;text-align:center;color:#3b1d00;transform:translateY(calc(var(--n) * -1.12em));transition:transform .9s cubic-bezier(.25,1.3,.35,1)}",
    ".od75 .w i s{display:block;height:1.12em;line-height:1.12em;text-decoration:none}",
    ".od75 .sx{font-size:.5em;margin-left:6px;color:#ffd34d;font-weight:800;align-self:center}",
    ".od75 .pf{color:#ffd34d;margin-right:2px}",
    /* ── tiles ka deal (ek hi baar) + ubhre number ── */
    ".stat b,.box.stat b{text-shadow:0 1px 0 rgba(255,255,255,.28),0 -1px 0 rgba(0,0,0,.35)}",
    ".deal75{animation:dl75 .62s cubic-bezier(.3,1.3,.4,1) both;transform-origin:50% 0}",
    "@keyframes dl75{0%{opacity:0;transform:perspective(600px) rotateX(-78deg)}70%{opacity:1}100%{transform:perspective(600px) rotateX(0)}}",
    ".stat .ic{transition:transform .15s}.stat:active .ic{transform:translateY(2px) scale(.95)}",
    /* ── khaali jagah: do alag zanjeer ── */
    ".empty::before{content:'';display:block;width:64px;height:30px;margin:0 auto 8px;background:url(\"" + LINKS + "\") center/contain no-repeat;animation:em75 2.8s ease-in-out infinite}",
    "@keyframes em75{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg) translateY(-2px)}}",
    /* ── admin: seal / tape + dhaari wali table ── */
    ".st75{position:absolute;z-index:5;pointer-events:none;display:grid;place-items:center;font:900 12px/1 system-ui,sans-serif;letter-spacing:.06em}",
    ".st75.ok{width:54px;height:54px;border-radius:50%;color:#eafff2;background:radial-gradient(circle at 35% 30%,#4ade80,#15803d 70%);box-shadow:0 0 0 3px rgba(21,128,61,.35),inset 0 -3px 6px rgba(0,0,0,.35),0 6px 14px -4px #000;animation:se75 1.3s cubic-bezier(.3,1.5,.4,1) forwards}",
    ".st75.no{height:26px;padding:0 14px;color:#fff;background:repeating-linear-gradient(135deg,#dc2626 0 10px,#b91c1c 10px 20px);box-shadow:0 4px 10px -4px #000;animation:tp75 1.3s cubic-bezier(.3,1.5,.4,1) forwards}",
    "@keyframes se75{0%{opacity:0;transform:scale(2.2) rotate(-30deg)}22%{opacity:1;transform:scale(.92) rotate(-8deg)}32%{transform:scale(1) rotate(-10deg)}80%{opacity:1}100%{opacity:0;transform:scale(1) rotate(-10deg)}}",
    "@keyframes tp75{0%{opacity:0;transform:translateX(-30px) rotate(-14deg) scaleX(.3)}22%{opacity:1;transform:rotate(-8deg) scaleX(1.05)}32%{transform:rotate(-8deg) scaleX(1)}80%{opacity:1}100%{opacity:0;transform:rotate(-8deg)}}",
    ".tbl tr:nth-child(even) td,table.tbl tbody tr:nth-child(even){background:rgba(124,92,255,.06)}",
    "@media (prefers-reduced-motion:reduce){.rs75,.rs75.roll,.deal75,.cg75,.cg75.mv,#toast.toast.on,.gc75,.empty::before,.od75 .w i,.st75{animation:none!important;transition:none!important}.gc75{opacity:1}}"
  ].join("\n");
  var st = mk("style"); st.id = "pro75css"; st.textContent = css; (D.head || H).appendChild(st);

  /* ── Login tabs: ghoomne wala selector ── */
  function tabs(t) {
    if (t.__p75) return; t.__p75 = 1;
    var bs = [].slice.call(t.querySelectorAll("button")); if (bs.length < 2) return;
    var on = bs.findIndex ? bs.findIndex(function (b) { return b.classList.contains("on"); }) : -1; if (on < 0) on = 0;
    var pill = mk("span", "rs75"); pill.setAttribute("aria-hidden", "true"); t.insertBefore(pill, t.firstChild);
    function put(i, anim) { var b = bs[i]; if (!b) return; pill.style.left = b.offsetLeft + "px"; pill.style.width = b.offsetWidth + "px"; if (anim && !RM) { pill.classList.remove("roll"); void pill.offsetWidth; pill.classList.add("roll"); } }
    var prev = +(ss("p75tab") || -1); pill.style.transition = "none";
    put(prev >= 0 && prev !== on ? prev : on, false); void pill.offsetWidth; pill.style.transition = "";
    if (prev >= 0 && prev !== on) requestAnimationFrame(function () { put(on, true); }); ss("p75tab", String(on));
    addEventListener("resize", function () { if (t.isConnected) put(on, false); }); setTimeout(function () { if (t.isConnected && !pill.classList.contains("roll")) put(on, false); }, 400);
  }
  /* ── password aankh: aperture + scan ── */
  function eye(b) {
    if (b.__p75) return; b.__p75 = 1; var r = b.closest(".pwr"); if (!r) return;
    b.addEventListener("click", function () { if (RM) return; r.classList.remove("ap75"); void r.offsetWidth; r.classList.add("ap75"); setTimeout(function () { r.classList.remove("ap75"); }, 650); });
  }
  /* ── Google ke kone ── */
  function gwrap(g) {            // Google ka button iframe hai — use hilaate nahi (warna dobara load hota), bas upar kone rakhte hain
    if (g.hidden || !g.getClientRects().length) return;
    var host = g.querySelector(".gsi"); if (!host || !host.firstElementChild) return;
    var host2 = host.querySelector("iframe,div[role=button],button,a") || host.firstElementChild, r = host2.getBoundingClientRect(), rg = g.getBoundingClientRect();
    if (r.width < 40 || r.height < 20) return;
    var f = g.__gf; if (!f) { f = g.__gf = mk("span", "gf75"); f.setAttribute("aria-hidden", "true"); ["a", "b", "c", "d"].forEach(function (k) { f.appendChild(mk("i", "gc75 " + k)); }); g.appendChild(f); }
    f.style.left = Math.round(r.left - rg.left) + "px"; f.style.top = Math.round(r.top - rg.top) + "px"; f.style.width = Math.round(r.width) + "px"; f.style.height = Math.round(r.height) + "px";
  }
  /* ── aaj ki kamai: ghoomne wale ank ── */
  function odoBuild(b) {
    if (b.__p75) return; b.__p75 = 1;
    var od = mk("span", "od75"); od.setAttribute("aria-hidden", "true"); od.style.fontSize = getComputedStyle(b).fontSize; b.parentNode.insertBefore(od, b.nextSibling); b.classList.add("oh75");
    var first = true;
    function set() {
      var t = (b.textContent || "").trim(), m = /^([^\d]*)([\d,.]+)\s*(.*)$/.exec(t);
      if (!m) { od.textContent = t; return; }
      var digs = m[2].replace(/,/g, ""), pf = m[1].trim(), sx = m[3].trim(), parts = digs.split("");
      var ws = od.querySelectorAll(".w");
      if (ws.length !== parts.filter(function (c) { return /\d/.test(c); }).length || od.__k !== pf + "|" + sx || /\./.test(digs) !== !!od.__dot) {
        od.textContent = ""; od.__k = pf + "|" + sx; od.__dot = /\./.test(digs);
        if (pf) od.appendChild(mk("span", "pf", pf));
        parts.forEach(function (c) {
          if (!/\d/.test(c)) { od.appendChild(mk("span", "pf", c)); return; }
          var w = mk("span", "w"), i = mk("i"); for (var k = 0; k < 10; k++) i.appendChild(mk("s", null, String(k))); w.appendChild(i); od.appendChild(w);
        });
        if (sx) od.appendChild(mk("span", "sx", sx));
        ws = od.querySelectorAll(".w"); first = true;
      }
      var j = 0; parts.forEach(function (c) { if (!/\d/.test(c)) return; var w = ws[j++]; if (first) { var i = w.firstChild; i.style.transition = "none"; w.style.setProperty("--n", c); void i.offsetWidth; i.style.transition = ""; } else w.style.setProperty("--n", c); });
      first = false;
    }
    set(); new MutationObserver(set).observe(b, { childList: true, characterData: true, subtree: true });
  }
  /* ── tiles ka deal: ek page par ek hi baar ── */
  function deal(g) {
    if (g.__p75) return; g.__p75 = 1; if (RM) return;
    [].forEach.call(g.querySelectorAll(".stat"), function (s, i) { s.style.animationDelay = (i * 55) + "ms"; s.classList.add("deal75"); setTimeout(function () { s.classList.remove("deal75"); s.style.animationDelay = ""; }, 700 + i * 55); });
  }
  /* ── neeche ki patti: carriage ── */
  function bar(n) {
    if (!n.__p75) {
      n.__p75 = 1; var c = mk("span", "cg75"); c.setAttribute("aria-hidden", "true"); n.appendChild(c); n.__cg = c;
      if (getComputedStyle(n).position === "static") n.style.position = "relative";
      var pl = n.querySelector(".s84t.plus"); if (pl) pl.addEventListener("click", function () { if (RM) return; pl.classList.remove("fl75"); void pl.offsetWidth; pl.classList.add("fl75"); });
      new MutationObserver(function () { place(n); }).observe(n, { attributes: true, subtree: true, attributeFilter: ["class"] });
      addEventListener("resize", function () { place(n); });
    }
    place(n);
  }
  function place(n) {
    var c = n.__cg, on = n.querySelector(".s84t.on:not(.plus)"); if (!c) return;
    if (!on) { c.style.opacity = "0"; return; } c.style.opacity = "1";
    var x = on.offsetLeft + on.offsetWidth / 2 - 17; if (n.__x === x) return;
    var moved = n.__x != null; n.__x = x; if (!moved) c.style.transition = "none"; c.style.transform = "translateX(" + x + "px)"; if (!moved) { void c.offsetWidth; c.style.transition = ""; }
    if (moved && !RM) { c.classList.remove("mv"); void c.offsetWidth; c.classList.add("mv"); }
  }
  /* ── admin: seal / tape ── */
  D.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("button") : null; if (!b || RM) return;
    var t = (b.textContent || "").trim(), ok = /^✅\s*(Approve|Paisa mila|Chalu karo|Wapas kholo)/i.test(t), no = /^❌\s*(Mana|Cancel|Reject)/i.test(t) || /^⛔\s*(Ban|Band)/i.test(t);
    if (!ok && !no) return;
    var r = b.getBoundingClientRect(), s = mk("span", "st75 " + (ok ? "ok" : "no"), ok ? "✔ OK" : "✖ MANA");
    s.style.position = "fixed"; s.style.left = Math.round(r.left + r.width / 2 - (ok ? 27 : 40)) + "px"; s.style.top = Math.round(r.top + r.height / 2 - (ok ? 27 : 13)) + "px";
    D.body.appendChild(s); setTimeout(function () { s.remove(); }, 1400);
  }, true);

  /* ── sab dhoondo (DOM badalne par, ek frame me ek baar) ── */
  var q = 0;
  function scan() {
    q = 0;
    [].forEach.call(D.querySelectorAll(".acard .tabs"), tabs);
    [].forEach.call(D.querySelectorAll(".pwr .eye"), eye);
    [].forEach.call(D.querySelectorAll(".gwrap"), gwrap);
    [].forEach.call(D.querySelectorAll(".d84h .today b,.d84h .exp b"), odoBuild);
    [].forEach.call(D.querySelectorAll(".grid4"), deal);
    [].forEach.call(D.querySelectorAll("nav.s84tab"), bar);
  }
  function soon() { if (!q) q = requestAnimationFrame(scan); }
  new MutationObserver(soon).observe(D.body || H, { childList: true, subtree: true });
  scan(); setTimeout(scan, 600); setTimeout(scan, 2000);
})();
