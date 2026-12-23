"use strict";
/* v50.3 · 🤖 ASB Links: Short & Earn — Telegram bot, upload site ke andar hi (Koyeb par alag service nahi).
   Sirf tab chalta hai jab LINKS_BOT_TOKEN set ho. PUBLIC_URL (https) ho to webhook (Koyeb so jaye to bhi Telegram jaga deta hai),
   warna long polling. Wahi links DB, wahi balance, wahi withdraw rule (ek phone ek free withdraw, min, 2 pending).
   Kaam: link bhejo -> short link · ek message me kai link (bulk) · channel post forward -> saare link short ·
   /stats /balance /withdraw /setpay /api /refer /login (website par bina password) /connect (purana website account jodo) /settings /help */
const crypto = require("crypto");
const { newId } = require("./security");

const URL_RE = /\bhttps?:\/\/[^\s<>"'`]+/gi;
const esc = (v) => String(v == null ? "" : v).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const DAY = 86400000;

function mount(app, store, cfg, h) {
  const token = cfg.LINKS_BOT_TOKEN;
  if (!token) return null;
  const { S, jsonBody, acc, short } = h; const touch = h.touch || (() => {});
  const API = `https://api.telegram.org/bot${token}/`;
  const rate = cfg.SHORT_PER_1000_USD / 1000, PPU = cfg.PTS_PER_USD;
  let ME = { username: cfg.LINKS_BOT_USERNAME || "" };
  const pts = (usd) => Math.round((usd || 0) * PPU).toLocaleString("en-IN") + " pts";
  const dol = (usd) => "$" + Number(usd || 0).toFixed(3);
  const dayKey = (ms) => new Date(ms + cfg.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
  const site = () => cfg.PUBLIC_URL || "";

  async function tg(method, body) {
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), method === "getUpdates" ? 40000 : 15000);
    try {
      const r = await fetch(API + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}), signal: ctrl.signal });
      const j = await r.json().catch(() => ({})); if (!j.ok && method !== "getUpdates") console.warn("[linksbot]", method, j.description || r.status); return j;
    } catch (e) { return { ok: false, description: String(e.message || e) }; } finally { clearTimeout(tm); }
  }
  const send = (chat, text, kb, extra) => tg("sendMessage", { chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}), ...(extra || {}) });

  /* ---------- account (Telegram id se) ---------- */
  async function acctOf(u, ref) {
    let a = await store.getAccountByTg(u.id);
    if (a) { if (a.banned) return { banned: true }; touch(a._id, ""); return a; }
    let refBy = ""; if (ref && /^[A-Za-z0-9_-]{6,32}$/.test(ref) && await store.getAccount(ref)) refBy = ref;
    a = { _id: newId(9), email: `tg${u.id}@t.links`, name: String(u.first_name || u.username || "User").replace(/[\u0000-\u001f<>]/g, "").slice(0, 40), pw: acc.pwHash(crypto.randomBytes(18).toString("hex")),
      createdAt: Date.now(), refBy: refBy || null, pay: null, banned: false, tg: u.id, tgUser: u.username || "", via: "bot" };
    try { await store.createAccount(a); } catch (e) { const b = await store.getAccountByTg(u.id); if (b) return b; throw e; }
    if (h.notify) h.notify.send("🆕 <b>Naya user (bot)</b>\n" + esc(a.name) + (u.username ? " · @" + esc(u.username) : "") + (refBy ? "\n👥 refer se" : ""));
    return a;
  }

  /* ---------- buttons ---------- */
  const MENU = () => [
    [{ text: "🔗 Link short karo", callback_data: "m:short" }, { text: "📊 Stats", callback_data: "m:stats" }],
    [{ text: "💰 Balance", callback_data: "m:bal" }, { text: "💸 Withdraw", callback_data: "m:wd" }],
    [{ text: "🔑 API key", callback_data: "m:api" }, { text: "👥 Refer", callback_data: "m:ref" }],
    [{ text: "⚙️ Settings", callback_data: "m:set" }, { text: "❓ Madad", callback_data: "m:help" }],
    ...(site() ? [[{ text: "🌐 Website dashboard", callback_data: "m:login" }]] : []),
  ];
  const WELCOME = (a) => `🔗 <b>ASB Links: Short &amp; Earn</b>\n\nNamaste ${esc(a.name)}! Koi bhi link bhejo — turant short link milega. Har asli visit par kamai: <b>1,000 visits = $${cfg.SHORT_PER_1000_USD}</b>.\n\n` +
    `✨ <b>Kya kar sakte ho</b>\n• Ek message me kai link — sab ek saath short\n• Channel ka post forward karo — uske saare link short\n• Roz ke visits aur kamai: /stats\n• UPI / Paytm / PayPal par withdraw\n• API key — movies bot / website ke liye\n• Dost laao, unki kamai ka ${cfg.REF_PCT}% aapko\n\n` +
    `🛡 Naqli click (bot, VPN, khud khol-na) ki kamai nahi ginti. Chori ki movie / 18+ / scam link mana hain.`;

  /* ---------- link short (ek ya kai) ---------- */
  async function shortenText(a, text, opts) {
    const urls = [...new Set((String(text || "").match(URL_RE) || []).map((u) => u.replace(/[).,!?\]]+$/, "")))].slice(0, 50);
    if (!urls.length) return null;
    const map = {}, bad = [];
    for (const u of urls) {
      const r = await short.createLink(a._id, { url: u, api: true, via: "bot", list: !!(a.botCfg && a.botCfg.list) && !!(opts && opts.title), title: (opts && opts.title) || "" }, null);
      if (r.code) map[u] = `${site()}/${r.code}`; else bad.push([u, r.error]);
    }
    let out = String(text); Object.keys(map).sort((x, y) => y.length - x.length).forEach((u) => { out = out.split(u).join(map[u]); });
    return { out, map, bad, n: Object.keys(map).length };
  }

  async function doStats(chat, a) {
    const m = await acc.money(a), now = Date.now();
    const today = (await store.dailyRange(a._id, dayKey(now), dayKey(now)))[0] || {};
    const yest = (await store.dailyRange(a._id, dayKey(now - DAY), dayKey(now - DAY)))[0] || {};
    const rows = (await store.listByAcct(a._id)).filter((p) => p.kind === "short").sort((x, y) => (y.views || 0) - (x.views || 0)).slice(0, 5);
    let t = `📊 <b>Aapke stats</b>\n\nAaj: <b>${(today.sv || 0)}</b> paid visits · ${pts((today.sv || 0) * rate)}\nKal: ${(yest.sv || 0)} visits · ${pts((yest.sv || 0) * rate)}\nKul: <b>${m.linkVisits || 0}</b> visits · ${pts(m.earned)}\n`;
    if (rows.length) { t += `\n🏆 <b>Top links</b>\n`; rows.forEach((p, i) => { t += `${i + 1}. <code>${esc(p._id)}</code> ${esc((p.title || p.link || "").slice(0, 32))} — ✅ ${p.views || 0} · 👆 ${p.clicks || 0}${p.sus ? " · 🚫 " + p.sus : ""}\n`; }); }
    t += `\n<i>Ginti har ~10 sec me update hoti hai.</i>`;
    return send(chat, t, [[{ text: "💰 Balance", callback_data: "m:bal" }, { text: "🔄 Refresh", callback_data: "m:stats" }]]);
  }
  async function doBal(chat, a) {
    const m = await acc.money(a);
    return send(chat, `💰 <b>Balance</b>\n\nNikal sakte ho: <b>${pts(m.available)}</b> (${dol(m.available)})\nKul kamai: ${pts(m.earned)} · Referral: ${pts(m.refEarned)}\nPending: ${pts(m.pending)} · Nikala: ${pts(m.withdrawn)}\n\nKam se kam withdraw: $${cfg.MIN_WITHDRAW_USD} (${pts(cfg.MIN_WITHDRAW_USD)})\nPayment: ${a.pay ? esc((acc.METHODS[a.pay.method] || a.pay.method) + " · " + a.pay.id) : "❌ abhi nahi — /setpay upi aapka@upi"}`,
      [[{ text: "💸 Withdraw", callback_data: "m:wd" }]]);
  }
  async function doWd(chat, a, arg) {
    if (!a.pay) return send(chat, "💳 Pehle payment set karo:\n<code>/setpay upi aapka@upi</code>\n<code>/setpay paytm 98xxxxxx</code>\n<code>/setpay paypal you@mail.com</code>\n<code>/setpay bank IFSC A/C naam</code>\n<code>/setpay usdt TRC20-address</code>");
    const m = await acc.money(a); const usd = arg ? Number(String(arg).replace(/[$,\s]/g, "")) : m.available;
    const r = await acc.withdrawCore(a, usd);
    if (r.ok) return send(chat, `✅ <b>Withdraw request bhej di</b>: ${pts(r.row.usd)} (${dol(r.row.usd)}) · ${esc(r.row.method)}\n24–48 ghante me payment. Status website ke Withdraw page par.`);
    const why = { phone_lock: "📱 Is phone se pehle doosre account ka withdraw ho chuka hai. Website par Withdraw kholo — wahan ₹40 se unlock ka tareeka hai.",
      below_min: `Kam se kam $${cfg.MIN_WITHDRAW_USD} (${pts(cfg.MIN_WITHDRAW_USD)}) chahiye. Abhi ${pts(m.available)}.`, low_balance: "Itna balance nahi hai.", too_many_pending: "Pehle wali 2 request abhi pending hain.", bad_amount: "Amount sahi likho, jaise /withdraw 5" };
    return send(chat, "⚠️ " + (why[r.error] || r.error));
  }
  async function doApi(chat, a, regen) {
    let k = a.apiKey; if (!k || regen) { k = crypto.randomBytes(20).toString("hex"); await store.updateAccount(a._id, { apiKey: k }); a.apiKey = k; }
    const host = String(site() || "").replace(/^https?:\/\//, "");
    return send(chat, `🔑 <b>API key</b> (kisi ko mat do)\n<code>${k}</code>\n\n🤖 <b>Movies bot me:</b>\nSHORTLINK_URL = <code>${esc(host)}</code>\nSHORTLINK_API = <code>${k}</code>\n\n🌐 <b>Seedha:</b>\n<code>${esc(site())}/api?api=${k}&amp;url=https://example.com</code>\n<code>&amp;format=text</code> = sirf link · <code>&amp;alias=naam</code>`,
      [[{ text: "♻️ Nayi key banao", callback_data: "m:apinew" }]]);
  }
  async function doRef(chat, a) {
    const r = await store.refInfo(a._id); const bl = ME.username ? `https://t.me/${ME.username}?start=ref_${a._id}` : "";
    return send(chat, `👥 <b>Dost laao, kamao</b>\nDost ki kamai ka <b>${cfg.REF_PCT}%</b> aapko alag se (dost ka kuch nahi katta).\n\n${bl ? "🤖 Bot link:\n" + bl + "\n" : ""}${site() ? "🌐 Website link:\n" + site() + "/?ref=" + a._id + "\n" : ""}\nDost jude: <b>${r.count}</b>`,
      bl ? [[{ text: "📤 Share", url: "https://t.me/share/url?url=" + encodeURIComponent(bl) + "&text=" + encodeURIComponent("Link short karo, har visit par kamao 💸") }]] : null);
  }
  async function doSet(chat, a, toggle) {
    const c = a.botCfg || { list: false };
    if (toggle) { c.list = !c.list; await store.updateAccount(a._id, { botCfg: c }); a.botCfg = c; }
    return send(chat, `⚙️ <b>Settings</b>\n\n📋 Title wale links Mini App ki "Sabke links" list me: <b>${c.list ? "ON" : "OFF"}</b>\n(Title dene ke liye: <code>/short https://link... | Movie ka naam</code>)`,
      [[{ text: c.list ? "📋 List: OFF karo" : "📋 List: ON karo", callback_data: "m:list" }]]);
  }
  async function doLogin(chat, a) {
    if (!site()) return send(chat, "🌐 Website ka address abhi set nahi hai.");
    const t = S.sign({ t: "tl", a: a._id, n: newId(6), exp: Date.now() + 10 * 60e3 });
    return send(chat, "🌐 Is button se website dashboard <b>bina password</b> khulega (10 min tak, sirf aapke liye — kisi ko mat bhejo).", [[{ text: "🌐 Dashboard kholo", url: `${site()}/#/tg/${t}` }]]);
  }
  const HELP = () => `❓ <b>Madad</b>\n\n• Link bhejo → short link\n• Kai link ek saath bhejo → sab short\n• Channel post forward karo → saare link short\n• <code>/short link | title</code> — title ke saath\n• /stats · /balance · /withdraw 5 · /setpay upi id@upi\n• /api — API key · /refer — dost laao\n• /login — website dashboard · /connect API_KEY — website wala purana account jodo\n• /settings\n\n📜 Rules: ${site() ? site() + "/terms" : "/terms"}`;

  /* ---------- update handler ---------- */
  const RL = new Map();
  setInterval(() => RL.clear(), 60e3).unref();
  async function onUpdate(up) {
    try {
      if (up.callback_query) {
        const q = up.callback_query, chat = q.message && q.message.chat.id, u = q.from; tg("answerCallbackQuery", { callback_query_id: q.id });
        if (!chat || !u || u.is_bot) return;
        const a = await acctOf(u); if (a.banned) return send(chat, "🚫 Account band hai.");
        const d = String(q.data || "");
        if (d === "m:short") return send(chat, "🔗 Link bhejo (ek ya kai) — main short kar dunga.");
        if (d === "m:stats") return doStats(chat, a); if (d === "m:bal") return doBal(chat, a); if (d === "m:wd") return doWd(chat, a);
        if (d === "m:api") return doApi(chat, a); if (d === "m:apinew") return doApi(chat, a, true); if (d === "m:ref") return doRef(chat, a);
        if (d === "m:set") return doSet(chat, a); if (d === "m:list") return doSet(chat, a, true); if (d === "m:help") return send(chat, HELP());
        if (d === "m:login") return doLogin(chat, a);
        return;
      }
      const m = up.message; if (!m || !m.from || m.from.is_bot || !m.chat || m.chat.type !== "private") return;
      const chat = m.chat.id, u = m.from;
      const n = (RL.get(u.id) || 0) + 1; RL.set(u.id, n); if (n > 30) { if (n === 31) send(chat, "⏳ Bahut tez — 1 minute ruko."); return; }
      const text = String(m.text || m.caption || "");
      const cmd = /^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/.exec(text.trim());
      if (cmd) {
        const c = cmd[1].toLowerCase(), arg = cmd[2].trim();
        if (c === "start") {
          const ref = /^ref_([A-Za-z0-9_-]{6,32})$/.exec(arg); const a = await acctOf(u, ref && ref[1]);
          if (a.banned) return send(chat, "🚫 Account band hai.");
          return send(chat, WELCOME(a), MENU());
        }
        if (c === "connect") {
          const k = arg.toLowerCase(); if (!/^[a-f0-9]{40}$/.test(k)) return send(chat, "Website → API page se apni key copy karke bhejo:\n<code>/connect aapki_key</code>");
          const w = await store.getAccountByApiKey(k); if (!w) return send(chat, "❌ Ye key nahi mili.");
          if (w.tg && w.tg !== u.id) return send(chat, "❌ Ye account pehle se kisi aur Telegram se juda hai.");
          const cur = await store.getAccountByTg(u.id);
          if (cur && cur._id !== w._id) {
            const cm = await acc.money(cur); const links = (await store.listByAcct(cur._id)).length;
            if (cm.earned > 0 || links > 0) return send(chat, "⚠️ Is Telegram ke bot account me pehle se links / kamai hai, isliye jod nahi sakte. Support se baat karo.");
            await store.updateAccount(cur._id, { tg: null, tgOld: u.id });
          }
          await store.updateAccount(w._id, { tg: u.id, tgUser: u.username || "" });
          return send(chat, `✅ Website account <b>${esc(w.name || w.email)}</b> jud gaya. Ab bot ke saare link, stats aur balance wahi hain.`, MENU());
        }
        const a = await acctOf(u); if (a.banned) return send(chat, "🚫 Account band hai.");
        if (c === "myid") return send(chat, "🆔 Aapka Telegram id: <code>" + u.id + "</code>\n(Admin ho to ise Koyeb me ADMIN_TG_ID me daalo.)");
        if (c === "admin" && cfg.ADMIN_TG_ID && String(u.id) === String(cfg.ADMIN_TG_ID) && h.adminUrl) return send(chat, "🔐 Admin panel (kisi ko mat bhejo):\n" + esc(h.adminUrl()));
        if (c === "help") return send(chat, HELP());
        if (c === "stats") return doStats(chat, a);
        if (c === "balance" || c === "bal") return doBal(chat, a);
        if (c === "withdraw") return doWd(chat, a, arg);
        if (c === "api") return doApi(chat, a, arg === "new");
        if (c === "refer") return doRef(chat, a);
        if (c === "settings") return doSet(chat, a);
        if (c === "login") return doLogin(chat, a);
        if (c === "setpay") {
          const mm = /^(\w+)\s+(.{4,120})$/.exec(arg); const meth = mm && mm[1].toLowerCase();
          if (!mm || !acc.METHODS[meth]) return send(chat, "Aise likho:\n<code>/setpay upi aapka@upi</code>\nMethods: " + Object.keys(acc.METHODS).join(", "));
          const pay = { method: meth, id: mm[2].replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 120) };
          await store.updateAccount(a._id, { pay }); return send(chat, `✅ Payment set: ${esc(acc.METHODS[meth])} · ${esc(pay.id)}`);
        }
        if (c === "short") {
          if (!arg) return send(chat, "Aise: <code>/short https://link.com</code>  ya  <code>/short https://link.com | Title</code>");
          const parts = arg.split("|"); const r = await shortenText(a, parts[0], { title: (parts[1] || "").trim().slice(0, 80) });
          if (!r || !r.n) return send(chat, "❌ Sahi https:// link nahi mila.");
          return replyShort(chat, r);
        }
        return send(chat, HELP());
      }
      const a = await acctOf(u); if (a.banned) return send(chat, "🚫 Account band hai.");
      const fwd = !!(m.forward_origin || m.forward_from_chat || m.forward_date);
      const r = await shortenText(a, text);
      if (!r) return send(chat, "🔗 Koi https:// link bhejo — ya channel post forward karo. Menu: /start", fwd ? null : MENU());
      return replyShort(chat, r, fwd || r.n > 1 || text.trim() !== Object.keys(r.map)[0]);
    } catch (e) { console.error("[linksbot]", e && e.message); }
  }
  async function replyShort(chat, r, whole) {
    let t;
    if (!whole && r.n === 1) { const s = Object.values(r.map)[0]; t = `✅ <b>Short link taiyaar</b>\n\n<code>${esc(s)}</code>\n\nShare karo — har asli visit par kamai 💸`; }
    else t = `✅ <b>${r.n} link short ho gaye</b> — neeche ka text copy karke post karo:\n\n${esc(r.out).slice(0, 3800)}`;
    if (r.bad.length) t += `\n\n⚠️ ${r.bad.length} link nahi bane (galat link / limit / server bhara).`;
    const s1 = Object.values(r.map)[0];
    return send(chat, t, s1 ? [[{ text: "📤 Share", url: "https://t.me/share/url?url=" + encodeURIComponent(s1) }]] : null);
  }

  /* ---------- website par bot se login (/login ka button) ---------- */
  app.post("/api/auth/tglink", jsonBody, async (req, res) => {
    const t = S.verify(String((req.body || {}).t || ""));
    if (!t || t.t !== "tl" || typeof t.a !== "string") return res.status(401).json({ ok: false, error: "expired" });
    const a = await store.getAccount(t.a); if (!a || a.banned) return res.status(401).json({ ok: false, error: "expired" });
    res.json({ ok: true, token: acc.tokenFor(a), me: acc.pub(a) });
  });
  // website ko bot ka username chahiye (button dikhane ke liye)
  app.get("/api/bot", (req, res) => res.json({ ok: true, username: ME.username || "" }));

  /* ---------- webhook ya polling ---------- */
  const hookPath = "/tg/" + crypto.createHash("sha256").update("hook|" + token).digest("hex").slice(0, 24);
  const secret = crypto.createHash("sha256").update("sec|" + token + "|" + cfg.SECRET).digest("hex").slice(0, 48);
  app.post(hookPath, jsonBody, (req, res) => {
    if (req.get("x-telegram-bot-api-secret-token") !== secret) return res.status(401).end();
    res.json({ ok: true }); onUpdate(req.body || {});
  });
  const st = { mode: "", ok: false };
  (async () => {
    const me = await tg("getMe");
    if (me.ok && cfg.MAIN_BOT_USERNAME && String(me.result.username || "").toLowerCase() === cfg.MAIN_BOT_USERNAME.toLowerCase()) {
      // v50.4: galti se main ASB bot ka token aa gaya — us bot ka webhook chhedna nahi (warna main bot ruk jayega)
      st.mode = "main-bot-token"; console.error("[linksbot] ye token main bot @" + me.result.username + " ka hai — ASB Links bot band. Naye bot ka token LINKS_BOT_TOKEN me daalo."); return;
    }
    if (me.ok) { ME = me.result; st.ok = true; if (short.setBotUser) short.setBotUser(ME.username); }
    await tg("setMyCommands", { commands: [["start", "Bot shuru karo"], ["short", "Link chhota karo"], ["stats", "Links ke visits aur kamai"], ["balance", "Balance dekho"], ["withdraw", "Paise nikalo"],
      ["api", "Apni API key lo"], ["refer", "Dost laao, kamai badhao"], ["login", "Website dashboard kholo"], ["settings", "Settings"], ["help", "Madad"]].map(([command, description]) => ({ command, description })) });
    if (/^https:\/\//.test(site()) && !cfg.LINKS_BOT_POLL) {
      const r = await tg("setWebhook", { url: site() + hookPath, secret_token: secret, allowed_updates: ["message", "callback_query"], drop_pending_updates: false });
      st.mode = r.ok ? "webhook" : "webhook-failed"; console.log("[linksbot] @" + (ME.username || "?") + " " + st.mode);
    } else {
      st.mode = "polling"; await tg("deleteWebhook", {}); let off = 0;
      console.log("[linksbot] @" + (ME.username || "?") + " polling");
      for (;;) {
        const r = await tg("getUpdates", { offset: off, timeout: 30, allowed_updates: ["message", "callback_query"] });
        if (r.ok) for (const u of r.result) { off = u.update_id + 1; await onUpdate(u); } else await new Promise((ok) => setTimeout(ok, 3000));
      }
    }
  })().catch((e) => console.error("[linksbot] start", e && e.message));
  return { onUpdate, status: () => ({ ...st, username: ME.username || "" }), _test: { shortenText } };
}
module.exports = { mount };
