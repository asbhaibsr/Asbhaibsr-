"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
/* v50.4 · Asad ko Telegram par khabar: naya user, withdraw request, admin login code.
   Kahan: ADMIN_TG_ID (Asad ka apna Telegram id) — na ho to TG_LOG_CHANNEL. Token: ASB Links bot ka.
   Kai khabar ek saath aayein to 3 sec me ek message (Telegram limit na toote). */
function create(cfg) {
  const token = cfg.LINKS_BOT_TOKEN || cfg.TG_BOT_TOKEN, to = cfg.ADMIN_TG_ID || cfg.TG_LOG_CHANNEL;
  const on = !!(token && to);
  let Q = [], t = null;
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  async function post(chat, text) {
    const send = cfg.TG_SEND_MSG || (async (c, x) => {
      const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 12000);
      try { const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: c, text: x, parse_mode: "HTML", disable_web_page_preview: true }), signal: ctrl.signal }); return (await r.json().catch(() => ({}))).ok === true; }
      catch (e) { return false; } finally { clearTimeout(tm); }
    });
    return send(chat, text);
  }
  function flush() { t = null; if (!Q.length) return; const lines = Q.splice(0, 30); post(to, lines.join("\n\n")).catch(() => {}); if (Q.length) t = setTimeout(flush, 3000); }
  return {
    on, esc,
    // khabar line (HTML ke liye pehle esc karo)
    send(html) { if (!on) return; Q.push(html); if (Q.length > 200) Q = Q.slice(-200); if (!t) { t = setTimeout(flush, 3000); if (t.unref) t.unref(); } },
    // admin login code — sirf ADMIN_TG_ID par (channel par kabhi nahi)
    async direct(html) { if (!token || !cfg.ADMIN_TG_ID) return false; return post(cfg.ADMIN_TG_ID, html); },
    canDirect: !!(token && cfg.ADMIN_TG_ID),
  };
}
module.exports = { create };
