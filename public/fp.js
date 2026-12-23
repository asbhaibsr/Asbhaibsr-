/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
/* ASB Links · Full Page Script (v50.4) — apni website par lagao, saare bahar wale link apne aap ASB Links short link ban jaate hain.
   Lagane ka tareeka:
   <script>var asbLinks = { api: "AAPKI_API_KEY", domains: ["file-site.com", "aapki-site.com"] };</script>
   <script src="https://ASB-LINKS-SITE/fp.js" async></script>
   domains = sirf in sites ke link badlo (khaali = saare bahar wale link). exclude = in sites ko kabhi mat badlo. */
(function () {
  "use strict";
  var C = window.asbLinks || {}, key = String(C.api || "");
  if (!/^[a-f0-9]{40}$/.test(key)) return;
  var me = document.currentScript && document.currentScript.src, base = "";
  try { base = new URL(me || "", location.href).origin; } catch (e) { return; }
  var inc = (C.domains || []).map(function (d) { return String(d).toLowerCase().replace(/^www\./, ""); }),
    exc = (C.exclude || []).map(function (d) { return String(d).toLowerCase().replace(/^www\./, ""); });
  var baseHost = new URL(base).hostname, here = location.hostname;
  function match(host, list) { for (var i = 0; i < list.length; i++) if (host === list[i] || host.slice(-list[i].length - 1) === "." + list[i]) return true; return false; }
  function fix(a) {
    if (!a || a.__asb || !a.href) return; a.__asb = 1;
    var u; try { u = new URL(a.href, location.href); } catch (e) { return; }
    if (!/^https?:$/.test(u.protocol)) return;
    var host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host === here.replace(/^www\./, "") || host === baseHost.replace(/^www\./, "")) return;
    if (inc.length && !match(host, inc)) return;
    if (exc.length && match(host, exc)) return;
    a.href = base + "/st?api=" + key + "&url=" + encodeURIComponent(u.href);
  }
  function all(root) { var l = (root || document).querySelectorAll ? (root || document).querySelectorAll("a[href]") : []; for (var i = 0; i < l.length; i++) fix(l[i]); }
  function go() {
    all(document);
    if (window.MutationObserver) new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes || [], function (n) { if (n.nodeType === 1) { if (n.tagName === "A") fix(n); all(n); } }); }); }).observe(document.body || document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
