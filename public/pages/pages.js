/* Copyright by - @asbhaibsr — ASB Links ke static page: theme, forms, updates, help search */
(function () {
  "use strict";
  var v = ""; try { v = localStorage.getItem("asb_theme") || ""; } catch (e) {}
  if (v !== "light" && v !== "dark") v = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", v);
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("on"); setTimeout(function () { t.classList.remove("on"); }, 2600); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  document.addEventListener("DOMContentLoaded", function () {
    var tb = document.getElementById("thb");
    function lab() { if (tb) tb.textContent = document.documentElement.getAttribute("data-theme") === "light" ? "🌙" : "☀️"; }
    lab(); if (tb) tb.addEventListener("click", function () { var n = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light"; document.documentElement.setAttribute("data-theme", n); try { localStorage.setItem("asb_theme", n); } catch (e) {} lab(); });
    // contact / report form
    [].forEach.call(document.querySelectorAll("form.sform"), function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault(); var err = f.querySelector("#ferr"), ok = f.querySelector("#fok"), b = f.querySelector("button"); err.textContent = "";
        var body = { kind: f.getAttribute("data-kind"), text: f.text.value, email: f.email.value, link: f.link ? f.link.value : "" };
        if (body.text.trim().length < 5) { err.textContent = "Thoda aur likho"; return; }
        b.disabled = true;
        fetch("/api/public/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (j) { j._st = r.status; return j; }); }).then(function (j) {
          b.disabled = false;
          if (j && j.ok) { f.reset(); ok.hidden = false; ok.textContent = "✅ Bhej diya — aapka number: " + j.id + ". Team dekhegi."; }
          else err.textContent = j && j._st === 429 ? "Bahut zyada — 1 ghante baad try karo" : "Kuch gadbad — thodi der baad try karo";
        }).catch(function () { b.disabled = false; err.textContent = "Internet check karo"; });
      });
    });
    // updates
    var al = document.getElementById("annl");
    if (al) fetch("/api/announcements").then(function (r) { return r.json(); }).then(function (j) {
      al.textContent = ""; if (!j || !j.ok || !j.rows.length) { al.appendChild(el("p", "mu", "Abhi koi update nahi.")); return; }
      j.rows.forEach(function (a) { var c = el("article", "box ann"); c.appendChild(el("small", "mu", new Date(a.at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }))); c.appendChild(el("h2", null, a.title)); c.appendChild(el("p", null, a.text)); al.appendChild(c); });
    }).catch(function () { al.textContent = "Load nahi hua"; });
    // status
    var sb = document.getElementById("stbox");
    if (sb) Promise.all([fetch("/health").then(function (r) { return r.json(); }).catch(function () { return null; }), fetch("/api/site").then(function (r) { return r.json(); }).catch(function () { return null; })]).then(function (rs) {
      sb.textContent = ""; var ok = rs[0] && rs[0].ok, m = rs[1] && rs[1].site && rs[1].site.maint;
      sb.appendChild(el("div", "box", ok ? (m ? "🛠 Maintenance chal raha hai — short links khulte rahenge. " + ((rs[1].site.maintMsg) || "") : "🟢 Sab chal raha hai (website, short links, API).") : "🔴 Server se jawab nahi aaya — thodi der baad dekho."));
      sb.appendChild(el("p", "mu sm", "Check kiya: " + new Date().toLocaleString("en-IN")));
    });
    // help search
    var q = document.getElementById("hsq");
    if (q) q.addEventListener("input", function () {
      var s = q.value.trim().toLowerCase(), any = false;
      [].forEach.call(document.querySelectorAll(".faq2 details"), function (d) { var hit = !s || d.textContent.toLowerCase().indexOf(s) >= 0; d.hidden = !hit; if (hit) any = true; if (s && hit) d.open = true; });
      document.getElementById("hsnone").hidden = any;
    });
    // v56: guide me asli rate / min (server se)
    if (document.querySelector("[data-rate],[data-min],[data-cpm]")) fetch("/api/stats").then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) return; var set = function (a, v) { [].forEach.call(document.querySelectorAll(a), function (x) { x.textContent = v; }); };
      if (j.short1000Usd != null) set("[data-rate]", "$" + j.short1000Usd); if (j.minWithdrawUsd != null) set("[data-min]", "$" + j.minWithdrawUsd); if (j.advCpm != null) set("[data-cpm]", "$" + j.advCpm);
    }).catch(function () {});
    // contact: Telegram support link
    var tg = document.getElementById("tgs");
    if (tg) fetch("/api/site").then(function (r) { return r.json(); }).then(function (j) { if (j && j.site && j.site.tgSupport) { tg.href = j.site.tgSupport; tg.textContent = j.site.tgSupport.replace(/^https:\/\//, ""); tg.target = "_blank"; tg.rel = "noopener"; } }).catch(function () {});
  });
})();
