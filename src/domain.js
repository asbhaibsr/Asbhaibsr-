"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ──────────────────────────────────────────────────────────────
   v55: domain band (renew bhool gaye / DNS galat) -> 30 min baad apne aap Koyeb wala address:
   naye short link, bot ka webhook, admin link sab Koyeb par. Domain wapas aaye to wapas domain par. */
function start(cfg, h) {
  const st = { pub: { fail: 0, ok: 0, on: false }, main: { fail: 0, ok: 0, on: false } };
  async function who(base, kind, key) {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 10000);
    try {
      const r = await fetch(base + "/api/whoami", { headers: { "cache-control": "no-cache" }, signal: ac.signal });
      if (!r.ok) return false; const j = await r.json().catch(() => null);
      return !!j && j.asb === kind && (!key || j.k === key);
    } catch (e) { return false; } finally { clearTimeout(t); }
  }
  async function check(name, orig, fb, kind, key, apply) {
    const s = st[name]; if (!orig || !fb || orig === fb) return;
    if (await who(orig, kind, key)) {
      s.fail = 0; s.ok++;
      if (s.on && s.ok >= 2) { s.on = false; apply(orig); h.say("✅ <b>Domain wapas chalu</b>\n" + orig + " phir se khul raha hai — ASB Links wapas domain par."); }
      return;
    }
    s.ok = 0; s.fail++;
    if (s.fail >= 3 && !s.on && await who(fb, kind, key)) {
      s.on = true; apply(fb);
      h.say("🚨 <b>Domain nahi khul raha</b>\n" + orig + " 30 min se band. Naye short link, bot aur admin ab Koyeb address par: " + fb + "\nDomain renew / DNS theek karo. Purane domain wale link domain chalu hone par hi khulenge.");
    }
  }
  const key = h.key;
  async function tick() {
    try {
      await check("pub", cfg.PUBLIC_URL0, cfg.KOYEB_URL, "links", key, (u) => { cfg.PUBLIC_URL = u; if (h.rehook) h.rehook(); });
      await check("main", cfg.MAIN_APP_URL0, cfg.MAIN_APP_FALLBACK, "rewards", "", (u) => { cfg.MAIN_APP_URL = u; });
    } catch (e) { console.error("domain", e); }
  }
  const t0 = setTimeout(tick, 120e3), iv = setInterval(tick, 600e3); if (t0.unref) t0.unref(); if (iv.unref) iv.unref();
  return { tick, st };
}
module.exports = { start };
