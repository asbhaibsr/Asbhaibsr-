"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   ────────────────────────────────────────────────────────────── */
/* v73 (Asad): "kahin bhi chhoti si galti aaye to bot khud bata de" — server ki har console.error + website ki JS galti
   ASB Links bot se Asad ko. Ek hi galti 30 min me ek baar (+ginti), 30 sec me ek saath. Token / DB pata chhupa kar. */
function install(NT) {
  if (!NT || !NT.on || console.__ew) return { client: () => {} };
  const orig = console.error.bind(console), seen = new Map(); let buf = [], t = null;
  const HIDE = /\b\d{6,12}:[\w-]{30,}\b|mongodb(\+srv)?:\/\/\S+|[a-f0-9]{40}/gi;
  const NOISE = /ECONNRESET|socket hang up|EPIPE|aborted|429|too_many_requests|Telegram.*retry/i;
  function push(icon, text) {
    const msg = String(text).replace(HIDE, "***").slice(0, 400), sig = msg.replace(/\d+/g, "#").slice(0, 90), now = Date.now(), s = seen.get(sig);
    if (NOISE.test(msg)) return;
    if (s && now - s.t < 30 * 60e3) { s.n++; return; }
    if (seen.size > 3000) seen.clear();
    seen.set(sig, { t: now, n: 0 }); if (buf.length < 60) buf.push([icon, msg, sig]);
    if (!t) { t = setTimeout(flush, 30000); if (t.unref) t.unref(); }
  }
  function flush() {
    t = null; if (!buf.length) return;
    const rows = buf.splice(0, 14).map(([ic, m, sig]) => { const n = (seen.get(sig) || {}).n || 0; return ic + " <code>" + NT.esc(m) + "</code>" + (n ? " (+" + n + ")" : ""); });
    NT.send("🐞 <b>ASB Links — galti pakdi gayi</b>\n" + rows.join("\n"));
    if (buf.length) { t = setTimeout(flush, 30000); if (t.unref) t.unref(); }
  }
  console.error = function () {
    orig.apply(null, arguments);
    try { push("🔴", Array.prototype.map.call(arguments, (x) => (x && x.stack ? x.stack.split("\n").slice(0, 2).join(" ") : typeof x === "object" ? JSON.stringify(x) : String(x))).join(" ")); } catch (e) {}
  };
  console.__ew = 1;
  return { client: (m, page) => push("🟡", "JS (" + String(page || "?").slice(0, 40) + "): " + String(m || "").slice(0, 240)) };
}
module.exports = { install };
