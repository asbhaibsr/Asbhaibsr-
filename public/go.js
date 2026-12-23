/* v50 · ASB Links visitor page — captcha code -> thoda intezaar -> asli link. Chhota, bina library. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var CFG = {}; try { CFG = JSON.parse($("cfg").textContent || "{}"); } catch (e) {}
  var code = (location.pathname.replace(/^\/+/, "").split("/")[0] || "").replace(/[^A-Za-z0-9_-]/g, "");
  var TOKEN = "", WAIT = +CFG.wait || 10, busy = false;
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
  function setCap(svg, tok) { TOKEN = tok || TOKEN; if (svg) $("capimg").src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); $("ans").value = ""; }
  function fail(msg) { $("ttl").textContent = msg; $("e1").textContent = ""; $("go1").disabled = true; $("ans").disabled = true; $("newcap").disabled = true; [].forEach.call(document.querySelectorAll(".cap,.f,#ans"), function (x) { x.hidden = true; }); }

  function start(again) {
    if (!code) { fail("Link sahi nahi hai"); return; }
    $("ttl").textContent = "⏳ Link dhoondh rahe hain…";
    call("GET", "/api/go/" + encodeURIComponent(code) + "/start" + (again ? "?again=1" : ""), null, 1).then(function (r) {
      if (!r || !r.ok) {
        if (r && r._st === 404) return fail("😕 Ye link nahi mila — shayad hata diya gaya.");
        if (r && r._st === 410) return fail("🚫 Ye link report hone ki wajah se band hai.");
        if (r && r._st === 429) return fail("⏳ Bahut zyada try — 1 minute baad dobara kholo.");
        $("ttl").textContent = "📶 Internet ya server me dikkat — page dobara kholo."; return;
      }
      WAIT = r.wait || WAIT;
      $("ttl").textContent = r.title ? "🔗 " + r.title : "🔗 Aapka link taiyaar hai";
      setCap(r.captcha, r.token); $("go1").disabled = false;
      try { $("ans").focus({ preventScroll: true }); } catch (e) {}
    });
  }
  function solve() {
    if (busy) return; var a = $("ans").value.replace(/\s+/g, "").toUpperCase();
    if (a.length < 5) { $("e1").textContent = "Poora code likho (5 akshar)"; return; }
    busy = true; $("go1").disabled = true; $("e1").textContent = "";
    call("POST", "/api/go/" + encodeURIComponent(code) + "/solve", { token: TOKEN, answer: a, env: env() }).then(function (r) {
      busy = false; $("go1").disabled = false;
      if (r && r.ok) { TOKEN = r.token; step2(r.wait || WAIT); return; }
      if (r && r.captcha) setCap(r.captcha, r.token);
      $("e1").textContent = r && r.error === "wrong_code" ? "❌ Code galat hai — naya code likho" : r && r.error === "expired" ? "⏳ Code purana ho gaya — naya code likho" : r && r.error === "too_many_requests" ? "⏳ Bahut zyada try — thoda ruko" : "📶 Dikkat hui — dobara try karo";
    });
  }
  function step2(w) {
    $("s1").hidden = true; $("s2").hidden = false; try { $("s2").scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
    var end = Date.now() + w * 1000, arc = $("arc"), L = 2 * Math.PI * 52; arc.style.strokeDasharray = L;
    (function tick() {
      var left = Math.max(0, end - Date.now()); $("sec").textContent = Math.ceil(left / 1000);
      arc.style.strokeDashoffset = String(L * (left / (w * 1000)));
      if (left > 0) { setTimeout(tick, 250); return; }
      $("sec").textContent = "✓"; $("go2").disabled = false; $("go2").textContent = "🔗 Link kholo"; $("s2t").textContent = "Link taiyaar hai — neeche button dabao.";
    })();
  }
  function getLink() {
    if (busy) return; busy = true; $("go2").disabled = true; $("e2").textContent = "";
    call("POST", "/api/go/" + encodeURIComponent(code) + "/get", { token: TOKEN }).then(function (r) {
      busy = false;
      if (r && r.ok && /^https?:\/\//i.test(r.url)) { $("go2").textContent = "↗ Khul raha hai…"; location.href = r.url; return; }
      $("go2").disabled = false;
      if (r && r.error === "too_early") { step2(r.wait || 2); return; }
      if (r && r.error === "expired") { $("e2").textContent = "⏳ Bahut der ho gayi — page dobara kholo"; return; }
      $("e2").textContent = r && r._st === 410 ? "🚫 Ye link band hai" : "📶 Dikkat hui — dobara dabao";
    });
  }

  /* ---------- ads (Main App ki /ads setting se) ---------- */
  function ads() {
    var A = CFG.ads || {};
    (A.tags || []).forEach(function (t) {
      if (!/^https:\/\//.test(t.src) || !/^\d+$/.test(t.zone)) return;
      var s = document.createElement("script"); s.async = true; s.src = t.src; s.setAttribute("data-zone", t.zone); s.setAttribute("data-cfasync", "false");
      (document.body || document.documentElement).appendChild(s);
    });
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
  $("ans").addEventListener("input", function () { var v = $("ans").value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (v !== $("ans").value) $("ans").value = v; });
  $("newcap").addEventListener("click", function () { start(true); });
  $("go2").addEventListener("click", getLink);
  start();
  if (document.readyState === "complete") ads(); else window.addEventListener("load", ads);
})();
