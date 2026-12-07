"use strict";
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var CFG = { unlockSeconds: 120, per1000Usd: 5, perViewUsd: 0.005, maxImageKb: 600, maxText: 2000, mainAppUrl: "" };
  var OWNER_KEY = "asb_owner_id";
  var imageData = "";
  var lastLink = "";

  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); }, 2400); }
  function owner() { try { return localStorage.getItem(OWNER_KEY) || ""; } catch (e) { return ""; } }
  function setOwner(v) { try { localStorage.setItem(OWNER_KEY, v); } catch (e) {} }
  function usd(n) { var s = (Math.round(n * 1e6) / 1e6); return "$" + (s >= 1 ? s.toFixed(2) : s.toFixed(s < 0.01 && s > 0 ? 4 : 3)).replace(/(\.\d*?[1-9])0+$/, "$1"); }
  function mins(sec) { return sec % 60 === 0 ? (sec / 60) + (sec === 60 ? " minute" : " minutes") : sec + " seconds"; }
  function api(method, path, body) {
    var h = { "Content-Type": "application/json" }; var o = owner(); if (o) h["X-Owner-Id"] = o;
    return fetch(path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "server" }; }).then(function (j) { j._status = r.status; return j; }); });
  }
  var ERR = {
    agree_required: "Please tick the confirmation box.", empty: "Add a photo or some text.", text_too_long: "Text is too long.",
    image_too_big: "Photo is too big even after compression. Try another photo.", bad_image: "This photo type is not supported.",
    too_many_requests: "Too many tries. Please wait a few minutes.", server: "Server problem. Please try again."
  };

  /* ---- config ---- */
  api("GET", "/api/config").then(function (c) {
    if (!c || !c.ok) return; CFG = c;
    $("rate1000").textContent = "$" + c.per1000Usd; $("ratePer").textContent = usd(c.perViewUsd); $("stRate").textContent = usd(c.perViewUsd);
    var m = mins(c.unlockSeconds); $("unlockSec").textContent = m; document.querySelector(".unlockSec2").textContent = m;
    $("maxText").textContent = c.maxText; $("text").maxLength = c.maxText; $("title").maxLength = c.maxTitle;
  });

  /* ---- tabs ---- */
  function tab(which) {
    $("viewCreate").hidden = which !== "create"; $("viewMine").hidden = which !== "mine";
    $("tabCreate").classList.toggle("on", which === "create"); $("tabMine").classList.toggle("on", which === "mine");
    if (which === "mine") loadMine();
  }
  $("tabCreate").addEventListener("click", function () { tab("create"); });
  $("tabMine").addEventListener("click", function () { tab("mine"); });

  /* ---- image compression (also strips EXIF/location because it is re-drawn on a canvas) ---- */
  function loadBitmap(file) {
    if (window.createImageBitmap) return createImageBitmap(file).catch(function () { return viaImg(file); });
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); res(i); }; i.onerror = function () { URL.revokeObjectURL(u); rej(new Error("img")); }; i.src = u;
    });
  }
  function toBlob(cv, q) { return new Promise(function (r) { cv.toBlob(r, "image/jpeg", q); }); }
  function blobToDataUrl(b) { return new Promise(function (r) { var f = new FileReader(); f.onload = function () { r(f.result); }; f.readAsDataURL(b); }); }
  async function compress(file) {
    var bmp = await loadBitmap(file), w0 = bmp.width, h0 = bmp.height;
    var target = Math.min(CFG.maxImageKb, 450) * 1024, maxSide = 1280, q = 0.74, blob = null;
    for (var i = 0; i < 8; i++) {
      var sc = Math.min(1, maxSide / Math.max(w0, h0)), cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w0 * sc)); cv.height = Math.max(1, Math.round(h0 * sc));
      var cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
      blob = await toBlob(cv, q);
      if (blob && blob.size <= target) break;
      q -= 0.1; if (q < 0.42) { q = 0.7; maxSide = Math.round(maxSide * 0.78); }
    }
    if (!blob || blob.size > CFG.maxImageKb * 1024) throw new Error("big");
    return { dataUrl: await blobToDataUrl(blob), size: blob.size };
  }
  $("file").addEventListener("change", async function () {
    var f = this.files && this.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { toast("Please choose an image file."); this.value = ""; return; }
    $("imgInfo").textContent = "Compressing…"; $("preview").hidden = false;
    try {
      var r = await compress(f); imageData = r.dataUrl; $("prevImg").src = imageData;
      $("imgInfo").textContent = "Ready · " + Math.round(r.size / 1024) + " KB";
    } catch (e) { imageData = ""; $("preview").hidden = true; toast("Could not use this photo. Try another."); }
  });
  $("rmImg").addEventListener("click", function () { imageData = ""; $("file").value = ""; $("preview").hidden = true; });
  $("text").addEventListener("input", function () { $("cnt").textContent = this.value.length; });

  /* ---- create ---- */
  $("form").addEventListener("submit", async function (e) {
    e.preventDefault(); var err = $("err"); err.hidden = true;
    var text = $("text").value.trim();
    if (!imageData && !text) { err.textContent = ERR.empty; err.hidden = false; return; }
    if (!$("agree").checked) { err.textContent = ERR.agree_required; err.hidden = false; return; }
    var btn = $("go"); btn.disabled = true; btn.textContent = "Creating…";
    var r = await api("POST", "/api/posts", { title: $("title").value.trim(), text: text, image: imageData || undefined, agree: true }).catch(function () { return { ok: false, error: "server" }; });
    btn.disabled = false; btn.textContent = "Create Link";
    if (!r.ok) { err.textContent = ERR[r.error] || ERR.server; err.hidden = false; return; }
    setOwner(r.ownerId); lastLink = r.link; $("linkOut").value = r.link;
    var msg = encodeURIComponent("Open this: " + r.link);
    $("shWa").href = "https://wa.me/?text=" + msg; $("shTg").href = "https://t.me/share/url?url=" + encodeURIComponent(r.link) + "&text=" + encodeURIComponent("Open this");
    $("share").hidden = !navigator.share;
    $("form").hidden = true; $("result").hidden = false; $("result").scrollIntoView({ behavior: "smooth" });
    if (!r.mainAppConfigured) toast("Admin: set MAIN_APP_URL so links open your main app.");
  });
  function copy(text, ok) {
    var done = function () { toast(ok); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("Long-press to copy"); } t.remove(); }
  }
  $("copy").addEventListener("click", function () { copy(lastLink, "Link copied ✅"); });
  $("linkOut").addEventListener("focus", function () { this.select(); });
  $("share").addEventListener("click", function () { if (navigator.share) navigator.share({ title: "ASB", url: lastLink }).catch(function () {}); });
  $("again").addEventListener("click", function () {
    $("form").reset(); imageData = ""; $("preview").hidden = true; $("cnt").textContent = "0"; $("form").hidden = false; $("result").hidden = true;
  });

  /* ---- dashboard ---- */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  async function loadMine() {
    $("keyOut").value = owner();
    var r = await api("GET", "/api/me/posts").catch(function () { return null; });
    if (!r || !r.ok) { toast("Could not load. Try again."); return; }
    $("stViews").textContent = r.totals.views.toLocaleString(); $("stUsd").textContent = usd(r.totals.usd);
    var box = $("list"); box.textContent = ""; $("empty").hidden = r.posts.length > 0;
    r.posts.forEach(function (p) {
      var c = el("div", "card item"), h = el("h3", null, p.title || (p.hasImage ? "Photo post" : "Text post"));
      if (p.hidden) h.appendChild(el("span", "badge", "Hidden"));
      c.appendChild(h); c.appendChild(el("div", "meta", new Date(p.createdAt).toLocaleDateString()));
      var n = el("div", "nums"), a = el("div"), b = el("div");
      a.appendChild(document.createTextNode("Views ")); a.appendChild(el("b", null, String(p.views)));
      b.appendChild(document.createTextNode("Est. ")); b.appendChild(el("b", null, usd(p.usd))); n.appendChild(a); n.appendChild(b); c.appendChild(n);
      var row = el("div", "row"), cp = el("button", "ghost", "Copy link"), dl = el("button", "ghost", "Delete");
      cp.type = dl.type = "button";
      cp.addEventListener("click", function () { copy(p.link, "Link copied ✅"); });
      dl.addEventListener("click", async function () {
        if (!confirm("Delete this link? Views and earnings of this post will be lost.")) return;
        var d = await api("DELETE", "/api/me/posts/" + encodeURIComponent(p.viewId)); if (d.ok) { toast("Deleted"); loadMine(); } else toast("Could not delete");
      });
      row.appendChild(cp); row.appendChild(dl); c.appendChild(row); box.appendChild(c);
    });
  }
  $("keyCopy").addEventListener("click", function () { if (owner()) copy(owner(), "Key copied ✅"); else toast("Create a link first"); });
  $("keyUse").addEventListener("click", function () {
    var v = $("keyIn").value.trim().toLowerCase();
    if (!/^[a-f0-9]{48}$/.test(v)) { toast("That key does not look right"); return; }
    setOwner(v); $("keyIn").value = ""; toast("Key saved"); loadMine();
  });
})();
