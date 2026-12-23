(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  try { $("k").value = sessionStorage.getItem("asb_adm") || ""; } catch (e) {}
  function call(m, p, b) { return fetch(p, { method: m, headers: { "Content-Type": "application/json", "x-admin-key": $("k").value.trim() }, body: b ? JSON.stringify(b) : undefined }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); }); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function load() {
    $("e").textContent = ""; try { sessionStorage.setItem("asb_adm", $("k").value.trim()); } catch (e) {}
    call("GET", "/api/admin/withdrawals?status=" + encodeURIComponent($("s").value)).then(function (r) {
      var L = $("list"); L.textContent = "";
      if (!r || !r.ok) { $("e").textContent = "Key galat hai ya server me dikkat"; return; }
      if (!r.rows.length) { L.appendChild(el("p", "empty", "Kuch nahi")); return; }
      r.rows.forEach(function (w) {
        var c = el("div", "card"); c.style.marginTop = "12px";
        c.appendChild(el("h3", null, "$" + Number(w.usd).toFixed(2) + " · " + w.method));
        c.appendChild(el("p", null, w.payId)); c.appendChild(el("p", "mu sm", w.email + " · " + new Date(w.at).toLocaleString("en-IN") + " · " + w.status + (w.note ? " · " + w.note : "")));
        var row = el("div", "acts"); row.style.display = "flex"; row.style.flexWrap = "wrap"; row.style.gap = "6px";
        [["approved", "✅ Approve"], ["complete", "💸 Paid (complete)"], ["cancelled", "❌ Cancel"], ["returned", "↩ Return"]].forEach(function (x) {
          var b = el("button", "btn sm" + (x[0] === "complete" ? " green" : x[0] === "approved" ? "" : " ghost"), x[1]);
          b.addEventListener("click", function () { var note = x[0] === "cancelled" || x[0] === "returned" ? (prompt("Wajah (user ko dikhegi)", "") || "") : "";
            b.disabled = true; call("POST", "/api/admin/withdrawals/" + w.id, { status: x[0], note: note }).then(function (o) { b.disabled = false; if (o && o.ok) load(); else alert("Nahi hua"); }); });
          row.appendChild(b); });
        c.appendChild(row); L.appendChild(c);
      });
    });
  }
  $("go").addEventListener("click", load);
  /* v49: ₹40 unlock (ek phone, doosra account) — UPI app me UTR + rakam check karke hi Approve */
  function loadUnlocks() {
    $("e").textContent = ""; try { sessionStorage.setItem("asb_adm", $("k").value.trim()); } catch (e) {}
    call("GET", "/api/admin/unlocks?status=pending").then(function (r) {
      var L = $("list"); L.textContent = "";
      if (!r || !r.ok) { $("e").textContent = "Key galat hai ya server me dikkat"; return; }
      if (!r.rows.length) { L.appendChild(el("p", "empty", "Koi pending unlock request nahi")); return; }
      r.rows.forEach(function (u) {
        var c = el("div", "card"); c.style.marginTop = "12px";
        c.appendChild(el("h3", null, "₹" + u.feeInr + " · UTR " + u.utr));
        c.appendChild(el("p", "mu sm", u.email + " · " + new Date(u.at).toLocaleString("en-IN") + " · pehla account: " + (u.other || "—")));
        var row = el("div", "acts"); row.style.display = "flex"; row.style.gap = "6px";
        [["approved", "✅ Paisa mila — kholo"], ["rejected", "❌ Nahi mila"]].forEach(function (x) {
          var b = el("button", "btn sm" + (x[0] === "approved" ? " green" : " ghost"), x[1]);
          b.addEventListener("click", function () { b.disabled = true; call("POST", "/api/admin/unlocks/" + u._id, { status: x[0] }).then(function (o) { b.disabled = false; if (o && o.ok) loadUnlocks(); else alert("Nahi hua"); }); });
          row.appendChild(b); });
        c.appendChild(row); L.appendChild(c);
      });
    });
  }
  $("gu").addEventListener("click", loadUnlocks);
  /* v50: report hue short links / posts — dekho, band karo ya wapas kholo */
  function loadReported() {
    $("e").textContent = ""; try { sessionStorage.setItem("asb_adm", $("k").value.trim()); } catch (e) {}
    call("GET", "/api/admin/reported").then(function (r) {
      var L = $("list"); L.textContent = "";
      if (!r || !r.ok) { $("e").textContent = "Key galat hai ya server me dikkat"; return; }
      if (!r.rows.length) { L.appendChild(el("p", "empty", "Koi report nahi")); return; }
      r.rows.forEach(function (p) {
        var c = el("div", "card"); c.style.marginTop = "12px";
        c.appendChild(el("h3", null, (p.hidden ? "🚫 " : "🟢 ") + (p.kind === "short" ? "🔗 " : "🎞 ") + (p.title || p.id) + " · 🚩 " + p.reports));
        c.appendChild(el("p", "mu sm", "Code: " + p.id + " · user: " + (p.acct || "—") + " · " + new Date(p.at).toLocaleString("en-IN")));
        if (p.link) c.appendChild(el("p", "mu sm", "➜ " + p.link));
        var b = el("button", "btn sm" + (p.hidden ? " green" : " ghost"), p.hidden ? "✅ Wapas kholo" : "🚫 Band karo");
        b.addEventListener("click", function () { b.disabled = true; call("POST", (p.kind === "short" ? "/api/admin/links/" : "/api/admin/posts/") + encodeURIComponent(p.id) + "/hide", { hidden: !p.hidden }).then(function (o) { b.disabled = false; if (o && o.ok) loadReported(); else alert("Nahi hua"); }); });
        c.appendChild(b); L.appendChild(c);
      });
    });
  }
  $("gr").addEventListener("click", loadReported);
  /* v50.1: DB kitna bhara + Telegram me gaye purane links */
  function loadStorage(run) {
    $("e").textContent = ""; try { sessionStorage.setItem("asb_adm", $("k").value.trim()); } catch (e) {}
    (run ? call("POST", "/api/admin/storage/run") : Promise.resolve()).then(function () { return call("GET", "/api/admin/storage"); }).then(function (r) {
      var L = $("list"); L.textContent = "";
      if (!r || !r.ok) { $("e").textContent = "Key galat hai ya server me dikkat"; return; }
      var c = el("div", "card"); c.style.marginTop = "12px";
      c.appendChild(el("h3", null, "🗄 Database"));
      (r.sizes || []).forEach(function (x) { c.appendChild(el("p", null, "DB " + (x.i + 1) + ": " + (x.mb < 0 ? "pata nahi" : Math.round(x.mb) + " MB") + " / 512 MB")); });
      c.appendChild(el("p", "mu sm", r.atMb + " MB se upar purane links Telegram me jaate hain · " + r.hardMb + " MB par naye link band · Telegram: " + (r.telegram ? "✅ juda" : "❌ TG_BOT_TOKEN / TG_LOG_CHANNEL daalo")));
      if (r.err) c.appendChild(el("p", "err", r.err));
      var b = el("button", "btn sm", "📦 Abhi check karo / bhejo"); b.addEventListener("click", function () { b.disabled = true; loadStorage(true); }); c.appendChild(b);
      L.appendChild(c);
      (r.archives || []).forEach(function (a) { var d = el("div", "card"); d.style.marginTop = "8px"; d.appendChild(el("p", null, "📦 " + new Date(a.at).toLocaleString("en-IN") + " · " + a.n + " links · " + a.kb + " KB · code " + a.id)); L.appendChild(d); });
    });
  }
  $("gs").addEventListener("click", function () { loadStorage(false); });
})();
