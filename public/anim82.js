/* Copyright by - @asbhaibsr · ASB Links v68 — har page par animation (har jagah alag andaz).
   Sirf transform / opacity · "kam motion" wale phone par band · visitor wala /go page is file ko load nahi karta. */
(function () {
  "use strict";
  if (window.__al82) return; window.__al82 = 1;
  var D = document, RM = false;
  try { RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (RM) return;
  var SP = "cubic-bezier(.34,1.56,.64,1)";
  function $(s, r) { return (r || D).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function A(el, kf, o) { if (!el || !el.animate) return null; o = o || {};
    try { return el.animate(kf, { duration: o.d || 480, delay: o.l || 0, easing: o.e || "cubic-bezier(.2,.8,.2,1)", fill: o.f || "backwards" }); } catch (e) { return null; } }
  var seen = typeof WeakSet === "function" ? new WeakSet() : { has: function () { return false; }, add: function () {} };

  var st = D.createElement("style");
  st.textContent = "#al82t{position:fixed;inset:0;pointer-events:none;z-index:95;overflow:hidden}" +
    "#al82t i{position:absolute;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.3) 0,rgba(140,120,255,.16) 45%,transparent 70%);transform:scale(0)}" +
    "@keyframes al82sh{0%{transform:translateX(-130%) skewX(-18deg)}55%,100%{transform:translateX(260%) skewX(-18deg)}}" +
    ".qbtn,.lbtn{position:relative;overflow:hidden}.qbtn::after,.lbtn:not(.ghost)::after{content:'';position:absolute;top:0;bottom:0;left:0;width:40%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);animation:al82sh 3.4s 1s ease-in-out infinite;pointer-events:none}";
  (D.head || D.documentElement).appendChild(st);

  /* har route ka apna andaz */
  var FX = {
    home: function () { return [{ opacity: 0, transform: "translateY(30px)" }, { opacity: 1, transform: "none" }]; },
    dash: function (i) { return [{ opacity: 0, transform: "translateY(24px) scale(.97)" }, { opacity: 1, transform: "none" }]; },
    links: function (i) { return [{ opacity: 0, transform: "translateX(" + (i % 2 ? 40 : -40) + "px)" }, { opacity: 1, transform: "none" }]; },
    stats: function () { return [{ opacity: 0, transform: "perspective(700px) rotateX(-60deg)", transformOrigin: "50% 0" }, { opacity: 1, transform: "perspective(700px) rotateX(0)", transformOrigin: "50% 0" }]; },
    wallet: function () { return [{ opacity: 0, transform: "scale(.85)" }, { opacity: 1, transform: "none" }]; },
    login: function () { return [{ opacity: 0, transform: "translateY(36px) scale(.95)" }, { opacity: 1, transform: "none" }]; },
    _: function () { return [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }]; }
  };
  function routeName() { var h = (location.hash || "#/").replace(/^#\/?/, "").split(/[/?]/)[0];
    if (!h) return "home"; if (/^(login|signup|forgot)/.test(h)) return "login"; if (/^(links|create)/.test(h)) return "links";
    if (/^(stats|ref)/.test(h)) return "stats"; if (/^(wallet|pay|withdraw)/.test(h)) return "wallet"; if (/^dash/.test(h)) return "dash"; return h; }
  function items(root) { var k = Array.prototype.slice.call(root.children), g = 0;
    while (k.length === 1 && k[0].children.length > 1 && g < 3) { k = Array.prototype.slice.call(k[0].children); g++; }
    return k.filter(function (e) { return e.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(e.tagName); }); }
  var io = null;
  try { io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (!en.isIntersecting) return; io.unobserve(en.target);
    A(en.target, (en.target.__f || FX._)(en.target.__i || 0), { d: 520, e: en.target.__e }); }); }, { rootMargin: "0px 0px -6% 0px" }); } catch (e) {}
  function enter(root, f, e) { var vh = window.innerHeight || 700, n = 0;
    items(root).forEach(function (k, i) { if (seen.has(k)) return; seen.add(k); var r = k.getBoundingClientRect(); if (!r.height) return;
      if (r.top < vh + 30 && n < 10) { A(k, f(n), { d: 540, l: n * 65, e: e }); n++; } else if (io) { k.__f = f; k.__i = i; k.__e = e; io.observe(k); } }); }
  function landing(app) {
    var hero = $(".lhero", app); if (!hero || seen.has(hero)) return false; seen.add(hero);
    $$(".hl > *", hero).forEach(function (k, i) { A(k, [{ opacity: 0, transform: "translateY(34px)" }, { opacity: 1, transform: "none" }], { d: 640, l: 100 + i * 90 }); });
    var gt = $("h1 .gt", hero); if (gt) A(gt, [{ opacity: 0, transform: "scale(1.4)" }, { opacity: 1, transform: "none" }], { d: 700, l: 420, e: SP });
    A($(".hr", hero), [{ opacity: 0, transform: "translateX(60px) rotate(4deg) scale(.92)" }, { opacity: 1, transform: "none" }], { d: 900, l: 200, e: SP });
    $$(".nums2 > div", app).forEach(function (k, i) { A(k, [{ opacity: 0, transform: "translateY(20px) scale(.9)" }, { opacity: 1, transform: "none" }], { d: 560, l: 500 + i * 80, e: SP }); });
    $$("section:not(.lhero)", app).forEach(function (s) { items(s).forEach(function (k, i) { if (seen.has(k) || !io) return; seen.add(k);
      k.__f = i % 3 === 1 ? function () { return [{ opacity: 0, transform: "scale(.88)" }, { opacity: 1, transform: "none" }]; } : FX._; k.__i = i; k.__e = i % 3 === 1 ? SP : null; io.observe(k); }); });
    return true;
  }
  var pend = 0;
  function tick() { pend = 0; var app = $("#app"); if (!app) return;
    if (landing(app)) return;
    var n = routeName(); enter(app, FX[n] || FX._, n === "wallet" ? SP : null); }
  function boot() {
    var app = $("#app"); if (!app) return;
    new MutationObserver(function () { if (!pend) { pend = 1; requestAnimationFrame(tick); } }).observe(app, { childList: true });
    tick();
    var t = $("#toast"); if (t) { var on = false; new MutationObserver(function () { var s = t.classList.contains("on");
      if (s && !on) A(t, [{ opacity: 0, transform: "translate(-50%,26px) scale(.85)" }, { opacity: 1, transform: "translate(-50%,-4px) scale(1.03)", offset: .6 }, { opacity: 1, transform: "translate(-50%,0) scale(1)" }], { d: 480, f: "none" });
      on = s; }).observe(t, { attributes: true, attributeFilter: ["class"] }); }
    var lay = D.createElement("div"); lay.id = "al82t"; D.body.appendChild(lay);
    D.addEventListener("pointerdown", function (e) { var x = e.target; if (!x || !x.closest || !x.closest("button,a,.btn,.lbtn,.qbtn,summary")) return;
      var i = D.createElement("i"); i.style.left = e.clientX + "px"; i.style.top = e.clientY + "px"; lay.appendChild(i);
      A(i, [{ transform: "scale(0)", opacity: 1 }, { transform: "scale(1.6)", opacity: 0 }], { d: 540, f: "forwards" }); setTimeout(function () { i.remove(); }, 580); }, { passive: true, capture: true });
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", boot); else boot();
})();
