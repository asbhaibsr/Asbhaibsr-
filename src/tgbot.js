"use strict";
/* Copyright by - @asbhaibsr
   v51 · 🤖 ASB Links: Short & Earn — Telegram bot(s), upload site ke andar hi (alag Koyeb service nahi)
   - Kai bot ek saath (multi-bot): env wala main bot (LINKS_BOT_TOKEN / TG_BOT_TOKEN) + admin panel se aur bot (token DB me AES se band).
     Har bot: chalu/band, khabar bhejne wala bot, apni rate limit, webhook status, health, token badalna, fail message 3 baar dobara, duplicate update ignore.
   - User: link bhejo → short · bulk · channel post forward · /account /balance /stats /links /toplinks /referral /history /withdraw /setpay
     /support /ticket /language /website /api /privacy /login /link /connect /disconnect /settings /help /myid
   - Khabar: welcome, naya referral, link milestone (100 / 1000 / 10000 / 1 lakh), roz ka hisaab (raat 9 baje), hafte ka report (Sunday),
     withdraw status, security alert, announcement (broadcast)
   - Admin (Telegram id + role): /admin /sstats /users /user /search /ban /unban /links /link /disable /enable /withdrawals /approve /paid
     /reject /adjust /broadcast /tickets /reply /close /maintenance /logs /health /backup /staff /bots — zaroori kaam par "Haan" button, sab audit log me */
const crypto = require("crypto");
const { newId } = require("./security");

const URL_RE = /\bhttps?:\/\/[^\s<>"'`]+/gi;
const esc = (v) => String(v == null ? "" : v).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const DAY = 86400000;

function mount(app, store, cfg, h) {
  const { S, jsonBody, acc, short, hub, adminx, adm } = h; const touch = h.touch || (() => {});
  const RATE = () => cfg.SHORT_PER_1000_USD / 1000, PPU = cfg.PTS_PER_USD;     // v77: rate admin panel se live
  const pts = (usd) => Math.round((usd || 0) * PPU).toLocaleString("en-IN") + " pts";
  const dol = (usd) => "$" + Number(usd || 0).toFixed(3);
  const dayKey = (ms) => new Date(ms + cfg.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
  const site = () => cfg.PUBLIC_URL || "";
  const BOTS = new Map();
  const encKey = crypto.createHash("sha256").update("botcfg|" + cfg.SECRET).digest();
  const enc = (x) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", encKey, iv); const e = Buffer.concat([c.update(x, "utf8"), c.final()]); return [iv, c.getAuthTag(), e].map((b) => b.toString("base64url")).join("."); };
  const dec = (x) => { try { const [iv, t, e] = String(x).split(".").map((b) => Buffer.from(b, "base64url")); const d = crypto.createDecipheriv("aes-256-gcm", encKey, iv); d.setAuthTag(t); return Buffer.concat([d.update(e), d.final()]).toString("utf8"); } catch (e) { return ""; } };
  const BC = store.col("bot_configs");

  /* ================= ek bot ================= */
  function makeBot(id, token, opts) {
    const B = { id, name: opts.name || id, token, on: opts.on !== false, notify: !!opts.notify, rl: opts.rl || 30, me: { username: id === "main" ? cfg.LINKS_BOT_USERNAME || "" : "" }, mode: "", ok: false,
      sent: 0, failed: 0, lastErr: "", seen: new Map(), hookPath: "/tg/" + crypto.createHash("sha256").update("hook|" + token).digest("hex").slice(0, 24),
      secret: crypto.createHash("sha256").update("sec|" + token + "|" + cfg.SECRET).digest("hex").slice(0, 48), polling: false };
    B.api = async (method, body) => {
      const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), method === "getUpdates" ? 40000 : 15000);
      try {
        const r = await fetch(`https://api.telegram.org/bot${B.token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}), signal: ctrl.signal });
        const j = await r.json().catch(() => ({})); if (!j.ok && method !== "getUpdates") B.lastErr = method + ": " + (j.description || r.status); return j;
      } catch (e) { B.lastErr = method + ": " + (e.message || e); return { ok: false, description: String(e.message || e) }; } finally { clearTimeout(tm); }
    };
    B.send = async (chat, text, kb, extra) => {        // 429 par retry_after, network par 3 baar
      const body = { chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}), ...(extra || {}) };
      for (let i = 0; i < 3; i++) {
        const j = await B.api("sendMessage", body);
        if (j.ok) { B.sent++; return j; }
        if (j.error_code === 429 && j.parameters && j.parameters.retry_after) { await new Promise((r) => setTimeout(r, Math.min(30, j.parameters.retry_after) * 1000)); continue; }
        if (j.error_code && j.error_code < 500) break;
        await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
      }
      B.failed++; return { ok: false };
    };
    return B;
  }
  /* v58: callback par pehla jawab usi message ko edit kare (Back button ke saath); edit na ho sake to naya message */
  function editBot(B, q, d) {
    const msg = q.message; let used = false;
    const E = Object.create(B);
    E.send = async (chat, text, kb, extra) => {
      if (used || !msg || msg.photo || msg.document || msg.video || (extra && Object.keys(extra).length)) return B.send(chat, text, kb, extra);
      used = true;
      const isMenu = (kb || []).some((r) => r.some((b) => b.callback_data === "m:stats"));
      const rows = (kb || []).slice(); if (!isMenu && d !== "m:home") rows.push([{ text: "⬅️ Back", callback_data: "m:home" }]);
      const body = { chat_id: chat, message_id: msg.message_id, text, parse_mode: "HTML", disable_web_page_preview: true, reply_markup: { inline_keyboard: rows } };
      const j = await B.api("editMessageText", body);
      if (j.ok || /not modified/i.test(j.description || "")) { B.sent++; return { ok: true, result: j.result || msg }; }
      return B.send(chat, text, rows.length ? rows : null);
    };
    return E;
  }
  const primary = () => { for (const b of BOTS.values()) if (b.on && b.ok && b.notify) return b; for (const b of BOTS.values()) if (b.on && b.ok) return b; return BOTS.get("main") || null; };

  /* ================= account ================= */
  async function acctOf(u, ref) {
    let a = await store.getAccountByTg(u.id);
    if (a) { if (a.banned) return { banned: true }; touch(a._id, ""); return a; }
    let refBy = ""; if (ref && /^[A-Za-z0-9_-]{6,32}$/.test(ref) && await store.getAccount(ref)) refBy = ref;
    a = { _id: newId(9), email: `tg${u.id}@t.links`, name: String(u.first_name || u.username || "User").replace(/[\u0000-\u001f<>]/g, "").slice(0, 40), pw: acc.pwHash(crypto.randomBytes(18).toString("hex")),
      createdAt: Date.now(), refBy: refBy || null, pay: null, banned: false, tg: u.id, tgUser: u.username || "", via: "bot", lang: /^en/.test(u.language_code || "") ? "en" : "hi" };
    try { await store.createAccount(a); } catch (e) { const b = await store.getAccountByTg(u.id); if (b) return b; throw e; }
    if (h.notify) h.notify.send("🆕 <b>Naya user (bot)</b>\n" + esc(a.name) + (u.username ? " · @" + esc(u.username) : "") + (refBy ? "\n👥 refer se" : ""));
    if (refBy) { const r = await store.getAccount(refBy); if (r && r.tg && r.tg !== u.id) userMsg(r.tg, "👥 <b>Naya referral juda!</b> " + esc(a.name) + " ne aapke link se bot shuru kiya.").catch(() => {}); }
    return a;
  }
  const L = (a, hi, en) => (a && a.lang === "en" ? en : hi);

  /* ================= keyboards + texts ================= */
  const MENU = (a) => [
    [{ text: L(a, "🔗 Link short karo", "🔗 Shorten a link"), callback_data: "m:short" }, { text: L(a, "📂 Mere links", "📂 My links"), callback_data: "m:links" }],
    [{ text: "📊 Stats", callback_data: "m:stats" }, { text: L(a, "💰 Kamai", "💰 My earnings"), callback_data: "m:bal" }],
    [{ text: "💸 Withdraw", callback_data: "m:wd" }, { text: "👥 Referral", callback_data: "m:ref" }],
    [{ text: "🔑 API", callback_data: "m:api" }, { text: "⚙️ Settings", callback_data: "m:set" }],
    [...(site() ? [{ text: L(a, "🌐 Dashboard kholo", "🌐 Open dashboard"), callback_data: "m:login" }, { text: "❓ Help center", url: site() + "/help" }] : [{ text: "❓ Help", callback_data: "m:help" }])],
    [{ text: L(a, "🎧 Support se baat", "🎧 Contact support"), callback_data: "m:support" }],
  ];
  const WELCOME = (a) => L(a,
    `🔗 <b>ASB Links: Short &amp; Earn</b>\n\nNamaste ${esc(a.name)}! Koi bhi link bhejo — turant short link milega. Har asli visit par kamai: <b>1,000 visits = $${cfg.SHORT_PER_1000_USD}</b>.\n\n✨ <b>Kya kar sakte ho</b>\n• Ek message me kai link — sab ek saath short\n• Channel ka post forward karo — uske saare link short\n• Roz ke visits aur kamai: /stats\n• UPI / Paytm / PayPal par withdraw\n• API key — movies bot / website ke liye\n• Dost laao, unki kamai ka ${cfg.REF_PCT}% aapko\n\n🛡 Naqli click (bot, VPN, khud khol-na) ki kamai nahi ginti. Chori ki movie / 18+ / scam link mana hain.`,
    `🔗 <b>ASB Links: Short &amp; Earn</b>\n\nHi ${esc(a.name)}! Send any link and get a short link instantly. Earn on every real visit: <b>1,000 visits = $${cfg.SHORT_PER_1000_USD}</b>.\n\n✨ <b>What you can do</b>\n• Many links in one message — all shortened\n• Forward a channel post — every link shortened\n• Daily visits and earnings: /stats\n• Withdraw to UPI / Paytm / PayPal\n• API key for your bot or website\n• Invite friends, get ${cfg.REF_PCT}% of their earnings\n\n🛡 Fake clicks (bots, VPN, self clicks) don't count. Pirated / 18+ / scam links are not allowed.`);
  const HELP = (a) => L(a,
    `❓ <b>Madad</b>\n\n• Link bhejo → short link · kai link ek saath bhi\n• Channel post forward karo → saare link short\n• <code>/short link | title</code> — title ke saath\n• /account · /balance · /stats · /links · /toplinks · /history\n• /withdraw 5 · /setpay upi id@upi\n• /referral · /api · /website · /login · /reset (password bhool gaye)\n• /link CODE — website account jodo (Profile → Telegram jodo) · /disconnect\n• /support aapki baat — ticket · /ticket ID text — jawab\n• /language · /settings · /privacy\n\n📜 Rules: ${site() ? site() + "/terms" : "/terms"}`,
    `❓ <b>Help</b>\n\n• Send a link → short link · many at once too\n• Forward a channel post → all links shortened\n• <code>/short link | title</code> — with a title\n• /account · /balance · /stats · /links · /toplinks · /history\n• /withdraw 5 · /setpay upi id@upi\n• /referral · /api · /website · /login\n• /link CODE — connect your website account (Profile → Connect Telegram) · /disconnect\n• /support your message — ticket · /ticket ID text — reply\n• /language · /settings · /privacy\n\n📜 Rules: ${site() ? site() + "/terms" : "/terms"}`);

  /* ================= user actions ================= */
  async function shortenText(a, text, opts) {
    const urls = [...new Set((String(text || "").match(URL_RE) || []).map((u) => u.replace(/[).,!?\]]+$/, "")))].slice(0, 50);
    if (!urls.length) return null;
    const map = {}, bad = [], base = short.baseFor(a) || site();
    // v65: ⚡ saare link ek saath (pehle ek ke baad ek)
    const rs = await Promise.all(urls.map((u) => short.createLink(a._id, { url: u, api: true, via: "bot", list: !!(a.botCfg && a.botCfg.list) && !!(opts && opts.title), title: (opts && opts.title) || "" }, null).catch(() => ({ error: "server" }))));
    urls.forEach((u, i) => { const r = rs[i]; if (r.code) map[u] = `${base}/${r.code}`; else bad.push([u, r.error]); });
    let out = String(text); Object.keys(map).sort((x, y) => y.length - x.length).forEach((u) => { out = out.split(u).join(map[u]); });
    return { out, map, bad, n: Object.keys(map).length };
  }
  async function doStats(B, chat, a) {
    const m = await acc.money(a), now = Date.now();
    const today = (await store.dailyRange(a._id, dayKey(now), dayKey(now)))[0] || {};
    const yest = (await store.dailyRange(a._id, dayKey(now - DAY), dayKey(now - DAY)))[0] || {};
    const rows = (await store.listByAcct(a._id)).filter((p) => p.kind === "short").sort((x, y) => (y.views || 0) - (x.views || 0)).slice(0, 5);
    let t = L(a, "📊 <b>Aapke stats</b>", "📊 <b>Your stats</b>") + `\n\n${L(a, "Aaj", "Today")}: <b>${(today.sv || 0)}</b> paid visits · ${pts((today.sv || 0) * RATE())}\n${L(a, "Kal", "Yesterday")}: ${(yest.sv || 0)} · ${pts((yest.sv || 0) * RATE())}\n${L(a, "Kul", "Total")}: <b>${m.linkVisits || 0}</b> · ${pts(m.earned)}\n`;
    if (rows.length) { t += `\n🏆 <b>Top links</b>\n`; rows.forEach((p, i) => { t += `${i + 1}. <code>${esc(p._id)}</code> ${esc((p.title || p.link || "").slice(0, 32))} — ✅ ${p.views || 0} · 👆 ${p.clicks || 0}${p.sus ? " · 🚫 " + p.sus : ""}\n`; }); }
    t += L(a, `\n<i>Ginti har ~10 sec me update hoti hai.</i>`, `\n<i>Counts update every ~10 seconds.</i>`);
    return B.send(chat, t, [[{ text: "💰", callback_data: "m:bal" }, { text: "🔄", callback_data: "m:stats" }]]);
  }
  async function doBal(B, chat, a) {
    const m = await acc.money(a);
    return B.send(chat, `💰 <b>Balance</b>\n\n${L(a, "Nikal sakte ho", "Available")}: <b>${pts(m.available)}</b> (${dol(m.available)})\n${L(a, "Kul kamai", "Earned")}: ${pts(m.earned)} · Referral: ${pts(m.refEarned)}\nPending: ${pts(m.pending)} · ${L(a, "Nikala", "Withdrawn")}: ${pts(m.withdrawn)}${m.adjust ? "\nAdjust: " + dol(m.adjust) : ""}\n\n${L(a, "Kam se kam withdraw", "Minimum withdraw")}: $${cfg.MIN_WITHDRAW_USD} (${pts(cfg.MIN_WITHDRAW_USD)})\nPayment: ${a.pay ? esc((acc.METHODS[a.pay.method] || a.pay.method) + " · " + a.pay.id) : "❌ " + L(a, "abhi nahi — /setpay upi aapka@upi", "not set — /setpay upi you@upi")}`,
      [[{ text: "💸 Withdraw", callback_data: "m:wd" }, { text: "📜 History", callback_data: "m:hist" }]]);
  }
  async function doWd(B, chat, a, arg) {
    if (!a.pay) return B.send(chat, L(a, "💳 Pehle payment set karo:", "💳 Set your payment first:") + "\n<code>/setpay upi aapka@upi</code>\n<code>/setpay paytm 98xxxxxx</code>\n<code>/setpay paypal you@mail.com</code>\n<code>/setpay bank IFSC A/C naam</code>\n<code>/setpay usdt TRC20-address</code>");
    const m = await acc.money(a);
    if (!arg) {
      const rows = (await store.listWithdrawals(a._id)).slice(0, 5);
      const hist = rows.length ? "\n\n" + rows.map((w) => `• $${Number(w.usd).toFixed(2)} · ${esc(w.status)} · ${new Date(w.at).toLocaleDateString("en-IN")}`).join("\n") : "";
      if (m.available < cfg.MIN_WITHDRAW_USD) return B.send(chat, L(a, `💸 Abhi ${pts(m.available)} hai — kam se kam ${pts(cfg.MIN_WITHDRAW_USD)} chahiye.`, `💸 You have ${pts(m.available)} — minimum is ${pts(cfg.MIN_WITHDRAW_USD)}.`) + hist);
      return B.send(chat, L(a, `💸 ${pts(m.available)} (${dol(m.available)}) nikal sakte ho.\nPoora nikalne ke liye: <code>/withdraw ${m.available.toFixed(2)}</code>`, `💸 You can withdraw ${dol(m.available)}.\nSend: <code>/withdraw ${m.available.toFixed(2)}</code>`) + hist);
    }
    const r = await acc.withdrawCore(a, Number(String(arg).replace(/[$,\s]/g, "")));
    if (r.ok) return B.send(chat, L(a, `✅ <b>Withdraw request bhej di</b>: ${pts(r.row.usd)} (${dol(r.row.usd)}) · ${esc(r.row.method)}\n24–48 ghante me payment. Status update yahin aayega.`, `✅ <b>Withdraw requested</b>: ${dol(r.row.usd)} · ${esc(r.row.method)}\nPaid in 24–48 hours. You'll get updates here.`));
    const why = { phone_lock: "📱 Is phone se pehle doosre account ka withdraw ho chuka hai. Website par Withdraw kholo — wahan ₹40 se unlock ka tareeka hai.", 
      below_min: `Kam se kam $${cfg.MIN_WITHDRAW_USD} (${pts(cfg.MIN_WITHDRAW_USD)}) chahiye. Abhi ${pts(m.available)}.`, low_balance: "Itna balance nahi hai.", too_many_pending: "Pehle wali 2 request abhi pending hain.", bad_amount: "Amount sahi likho, jaise /withdraw 5", maintenance: "🛠 Abhi maintenance chal raha hai." };
    return B.send(chat, "⚠️ " + (why[r.error] || r.error));
  }
  async function doApi(B, chat, a, regen) {
    const info = short.keyInfo(a); let k = "";
    if (!info.has || regen) k = await short.setNewKey(a); else k = short.keyOfAcct(a);      // v56: apni key bot me bhi dikhti hai
    const host = String(short.baseFor(a) || site()).replace(/^https?:\/\//, "");
    const shown = k ? `<code>${k}</code>\n🔒 ${L(a, "Key par tap karo, copy ho jayegi. Kisi ko mat do — is key se aapke account par link bante hain.", "Tap the key to copy. Keep it private.")}` : `••••${esc(info.last4)} ${L(a, "(purani key dikh nahi sakti — nayi banao)", "(old key can't be shown — make a new one)")}`;
    return B.send(chat, `🔑 <b>API key</b>\n${shown}\n\n🤖 <b>Movies bot:</b>\nSHORTLINK_URL = <code>${esc(host)}</code>\nSHORTLINK_API = ${L(a, "aapki key", "your key")}\n\n🌐 <code>${esc(site())}/api?api=KEY&amp;url=https://example.com</code>\n📘 API v1: <code>${esc(site())}/api/v1</code>`,
      [[{ text: L(a, "♻️ Nayi key banao", "♻️ New key"), callback_data: "m:apinew" }]]);
  }
  async function doRef(B, chat, a) {
    const r = await store.refInfo(a._id); const bl = B.me.username ? `https://t.me/${B.me.username}?start=ref_${a._id}` : "";
    return B.send(chat, L(a, `👥 <b>Dost laao, kamao</b>\nDost ki kamai ka <b>${cfg.REF_PCT}%</b> aapko alag se (dost ka kuch nahi katta).`, `👥 <b>Invite & earn</b>\nGet <b>${cfg.REF_PCT}%</b> of your friends' earnings (they lose nothing).`) + `\n\n${bl ? "🤖 Bot:\n" + bl + "\n" : ""}${site() ? "🌐 Website:\n" + site() + "/?ref=" + a._id + "\n" : ""}\n${L(a, "Dost jude", "Friends")}: <b>${r.count}</b>`,
      bl ? [[{ text: "📤 Share", url: "https://t.me/share/url?url=" + encodeURIComponent(bl) + "&text=" + encodeURIComponent("Link short karo, har visit par kamao 💸") }]] : null);
  }
  async function doSet(B, chat, a, toggle) {
    const c = a.botCfg || { list: false }, np = { daily: true, weekly: true, milestone: true, ...(a.np || {}) };
    if (toggle === "list") { c.list = !c.list; await store.updateAccount(a._id, { botCfg: c }); a.botCfg = c; }
    if (["daily", "weekly", "milestone"].includes(toggle)) { np[toggle] = !np[toggle]; await store.updateAccount(a._id, { np }); a.np = np; }
    const on = (x) => (x ? "✅" : "❌");
    return B.send(chat, `⚙️ <b>Settings</b>\n\n📋 ${L(a, "Title wale links \"Sabke links\" list me", "Titled links in the public list")}: ${on(c.list)}\n🌙 ${L(a, "Roz ka hisaab (raat 9 baje)", "Daily summary (9 PM)")}: ${on(np.daily)}\n📅 ${L(a, "Hafte ka report", "Weekly report")}: ${on(np.weekly)}\n🎯 ${L(a, "Link milestone (100, 1000…)", "Link milestones")}: ${on(np.milestone)}`,
      [[{ text: "📋 List", callback_data: "s:list" }, { text: "🌙 Daily", callback_data: "s:daily" }], [{ text: "📅 Weekly", callback_data: "s:weekly" }, { text: "🎯 Milestone", callback_data: "s:milestone" }], [{ text: "🌐 Language", callback_data: "m:lang" }]]);
  }
  async function doLogin(B, chat, a) {
    if (!site()) return B.send(chat, "🌐 Website ka address abhi set nahi hai.");
    const t = S.sign({ t: "tl", a: a._id, v: a.tv || 0, n: newId(6), exp: Date.now() + 10 * 60e3 });
    return B.send(chat, L(a, "🌐 Is button se website dashboard <b>bina password</b> khulega (10 min tak, sirf aapke liye — kisi ko mat bhejo).", "🌐 This button opens your dashboard <b>without a password</b> (10 min, only for you — don't share)."), [[{ text: "🌐 Dashboard", url: `${site()}/#/tg/${t}` }]]);
  }
  async function doLinks(B, chat, a, top) {
    const all = (await store.listByAcct(a._id)).filter((p) => p.kind === "short"), base = short.baseFor(a) || site();
    const rows = (top ? all.slice().sort((x, y) => (y.views || 0) - (x.views || 0)) : all).slice(0, 10);
    if (!rows.length) return B.send(chat, L(a, "📂 Abhi koi link nahi — koi link bhejo.", "📂 No links yet — send me a link."));
    return B.send(chat, (top ? "🏆 <b>Top links</b>" : L(a, "📂 <b>Aapke naye links</b>", "📂 <b>Your latest links</b>")) + ` (${await store.countLinks(a._id)})\n\n` + rows.map((p, i) => `${i + 1}. ${esc(base + "/" + p._id)}${p.off ? " ⏸" : ""}\n   ${esc((p.title || p.link).slice(0, 40))} — ✅ ${p.views || 0} · 👆 ${p.clicks || 0}`).join("\n"),
      site() ? [[{ text: L(a, "🌐 Sab links website par", "🌐 All links on website"), callback_data: "m:login" }]] : null);
  }
  async function doHistory(B, chat, a) {
    const now = Date.now(), rows = await store.dailyRange(a._id, dayKey(now - 13 * DAY), dayKey(now));
    const by = {}; rows.forEach((r) => { by[r.day] = r; }); let t = L(a, "📜 <b>Kamai — pichhle 14 din</b>\n\n", "📜 <b>Earnings — last 14 days</b>\n\n");
    for (let i = 0; i < 14; i++) { const d = dayKey(now - i * DAY), r = by[d] || {}; t += `${d.slice(5)} · ${r.sv || 0} visits · ${pts((r.sv || 0) * RATE())}\n`; }
    const led = await store.col("ledger").find({ acct: a._id }, { sort: { at: -1 }, limit: 5 });
    if (led.length) t += "\n🧾 Adjust:\n" + led.map((l) => `• ${l.usd > 0 ? "+" : ""}$${l.usd} · ${esc(l.note)}`).join("\n");
    return B.send(chat, t);
  }
  async function doAccount(B, chat, a) {
    const m = await acc.money(a), links = await store.countLinks(a._id);
    return B.send(chat, `👤 <b>${esc(a.name)}</b>\n🆔 <code>${a._id}</code>\n${/@t\.links$/.test(a.email) ? L(a, "🌐 Website account: nahi juda (website Profile → Telegram jodo, phir /link CODE)", "🌐 Website: not connected") : "📧 " + esc(a.email.replace(/^(.{2}).*@/, "$1***@"))}\n📅 ${new Date(a.createdAt).toLocaleDateString("en-IN")}\n🔗 Links: ${links}\n💰 ${pts(m.available)}\n💳 ${a.pay ? esc(acc.METHODS[a.pay.method] || a.pay.method) : "—"}\n🌐 ${a.lang === "en" ? "English" : "Hinglish"}`, MENU(a));
  }
  async function replyShort(B, chat, a, r, whole) {
    let t;
    if (!whole && r.n === 1) { const s = Object.values(r.map)[0]; t = L(a, `✅ <b>Short link taiyaar</b>\n\n<code>${esc(s)}</code>\n\nShare karo — har asli visit par kamai 💸`, `✅ <b>Short link ready</b>\n\n<code>${esc(s)}</code>\n\nShare it — earn on every real visit 💸`); }
    else t = L(a, `✅ <b>${r.n} link short ho gaye</b> — neeche ka text copy karke post karo:`, `✅ <b>${r.n} links shortened</b> — copy the text below:`) + `\n\n${esc(r.out).slice(0, 3800)}`;
    if (r.bad.length) t += L(a, `\n\n⚠️ ${r.bad.length} link nahi bane (galat / band site / limit).`, `\n\n⚠️ ${r.bad.length} links failed (invalid / blocked / limit).`);
    const s1 = Object.values(r.map)[0];
    const kb = s1 ? [[{ text: "📤 Share", url: "https://t.me/share/url?url=" + encodeURIComponent(s1) }, ...(r.n === 1 && /^https:/.test(site()) ? [{ text: "📱 QR", url: site() + "/api/qr?u=" + encodeURIComponent(s1) }] : [])]] : null;
    return B.send(chat, t, kb);
  }

  /* ================= admin (Telegram) ================= */
  const CONF = new Map();
  function confirm(B, chat, tgId, label, fn) {
    const n = newId(6); CONF.set(n, { tg: tgId, fn, exp: Date.now() + 120e3 }); if (CONF.size > 500) CONF.clear();
    return B.send(chat, "❓ " + label, [[{ text: "✅ Haan, karo", callback_data: "cf:" + n }, { text: "✖ Nahi", callback_data: "cx:" + n }]]);
  }
  const ROLE_CMDS = { super: null, mod: ["admin", "sstats", "users", "user", "search", "ban", "unban", "links", "link", "disable", "enable", "tickets", "reply", "close", "logs", "health"],
    support: ["admin", "sstats", "users", "user", "search", "tickets", "reply", "close", "health"], finance: ["admin", "sstats", "users", "user", "search", "withdrawals", "approve", "paid", "reject", "adjust", "health"] };
  function can(role, c) { if (role === "owner") return true; if (c === "staff" || c === "bots") return false; const l = ROLE_CMDS[role]; return l === null || !!(l && l.includes(c)); }
  const ADMIN_CMDS = ["admin", "sstats", "users", "user", "search", "ban", "unban", "link", "disable", "enable", "withdrawals", "approve", "paid", "reject", "adjust", "broadcast", "tickets", "reply", "close", "maintenance", "logs", "health", "backup", "staff", "bots", "alinks"];
  async function adminCmd(B, chat, u, role, c, arg) {
    if (!can(role, c)) return B.send(chat, "⛔ Aapke role (" + role + ") ko ye command nahi.");
    const who = { who: String(u.id), role }; const log = (act, body) => adm && adm.audit(who, act, "bot:/" + c, body || {});
    const user = async (id) => (/^\d{4,15}$/.test(id) ? await store.getAccountByTg(Number(id)) : await store.getAccount(id));
    if (c === "admin") { const o = await store.publicStats(); return B.send(chat, `🛠 <b>Admin</b> (${role})\n👥 ${o.creators} users · 🔗 ${o.links} links · 👁 ${o.views} visits\n${h.adminUrl && role === "owner" ? "🔐 Panel: " + esc(h.adminUrl()) + "\n" : ""}\n/sstats /users /user ID /search naam /ban ID /unban ID\n/alinks /link CODE /disable CODE /enable CODE\n/withdrawals /approve ID /paid ID /reject ID wajah /adjust ID 1.5 wajah\n/tickets /reply ID text /close ID\n/broadcast text /maintenance on|off /logs /health /backup /staff /bots`); }
    if (c === "sstats") {
      const o = await store.publicStats(), t = (await store.col("astat").sum({ day: dayKey(Date.now()) }, null, ["v", "c"]))[0] || {}, pend = await store.adminWithdrawals("pending");
      return B.send(chat, `📊 <b>Site stats</b>\n👥 Users: ${o.creators}\n🔗 Links: ${o.links}\n👁 Kul visits: ${o.views}\n📅 Aaj: ${t.v || 0} visits · ${t.c || 0} clicks\n💸 Pending withdraw: ${pend.length} ($${pend.reduce((x, w) => x + w.usd, 0).toFixed(2)})`);
    }
    if (c === "users") { const n = await store.countAccounts({}); const recent = await store.recentAccounts(10); return B.send(chat, `👥 <b>${n} users</b>\nNaye:\n` + recent.map((a) => `• <code>${a._id}</code> ${esc(a.name)}${a.tg ? " · tg" : ""}${a.banned ? " 🚫" : ""}`).join("\n")); }
    if (c === "search") { if (arg.length < 2) return B.send(chat, "/search naam ya email"); const rows = await store.allAccounts(/@/.test(arg) ? { email: arg.toLowerCase() } : { name: { $regex: arg.replace(/[^\p{L}\p{N} ]/gu, ""), $options: "i" } }, { limit: 10 }); return B.send(chat, rows.length ? rows.map((a) => `• <code>${a._id}</code> ${esc(a.name)} · ${esc(a.email)}`).join("\n") : "Kuch nahi mila"); }
    if (c === "user") { const a = await user(arg); if (!a) return B.send(chat, "User nahi mila"); const m = await acc.money(a); return B.send(chat, `👤 <b>${esc(a.name)}</b> <code>${a._id}</code>\n📧 ${esc(a.email)}\n🤖 tg: ${a.tg || "—"}\n📅 ${new Date(a.createdAt).toLocaleString("en-IN")}\n💰 available $${m.available} · earned $${m.earned} · withdrawn $${m.withdrawn}\n👁 visits ${m.linkVisits}\n${a.banned ? "🚫 BANNED" : "✅ active"}${a.refFlag ? "\n🚩 referral flag" : ""}`); }
    if (c === "ban" || c === "unban") { const id = arg.split(/\s+/)[0], note = arg.slice(id.length).trim(); const a = await user(id); if (!a) return B.send(chat, "User nahi mila");
      return confirm(B, chat, u.id, `${c === "ban" ? "Ban" : "Unban"} karein: ${esc(a.name)} (${a._id})?`, async () => { await store.updateAccount(a._id, { banned: c === "ban", banNote: note.slice(0, 120) }); log(c, { id: a._id, note }); if (a.tg) userMsg(a.tg, c === "ban" ? "🚫 Aapka ASB Links account band kiya gaya." : "✅ Aapka account wapas chalu.").catch(() => {}); return "✅ Ho gaya"; }); }
    if (c === "alinks") { const o = await store.publicStats(); return B.send(chat, `🔗 Kul links: ${o.links}\nKisi link ke liye: /link CODE`); }
    if (c === "link") { const p = await store.getPost(arg); if (!p || p.kind !== "short") return B.send(chat, "Link nahi mila"); return B.send(chat, `🔗 <code>${p._id}</code>\n➜ ${esc(p.link)}\n👤 ${p.acct || "bina login"}\n✅ ${p.views || 0} · 👆 ${p.clicks || 0} · 🚫 ${p.sus || 0} · 🚩 ${p.reports || 0}\n${p.hidden ? "🚫 admin ne band kiya" : p.off ? "⏸ user ne band kiya" : "🟢 chalu"}${p.flag ? "\n⚠️ flag (ajeeb domain)" : ""}`); }
    if (c === "disable" || c === "enable") { const p = await store.getPost(arg); if (!p) return B.send(chat, "Link nahi mila"); await store.setHidden(p._id, c === "disable"); short.dropLink(p._id); log(c, { code: p._id }); return B.send(chat, c === "disable" ? "🚫 Link band" : "🟢 Link chalu"); }
    if (c === "withdrawals") { const rows = await store.adminWithdrawals("pending"); if (!rows.length) return B.send(chat, "Koi pending withdraw nahi"); return B.send(chat, "💸 <b>Pending</b>\n\n" + rows.slice(0, 15).map((w) => `• <code>${w._id}</code> $${Number(w.usd).toFixed(2)} · ${esc(acc.METHODS[w.method] || w.method)} · ${esc(w.payId)}\n  ${esc(w.email)}`).join("\n") + "\n\n/approve ID · /paid ID · /reject ID wajah"); }
    if (c === "approve" || c === "paid" || c === "reject") { const id = arg.split(/\s+/)[0], note = arg.slice(id.length).trim(), st = c === "approve" ? "approved" : c === "paid" ? "complete" : "cancelled";
      if (c === "reject" && note.length < 3) return B.send(chat, "/reject ID wajah likho");
      return confirm(B, chat, u.id, `Withdraw ${esc(id)} → <b>${st}</b>?`, async () => { const ok = await acc.wdSet(id, st, note); log(c, { id, note }); return ok ? "✅ Ho gaya — user ko khabar gayi" : "❌ ID nahi mili"; }); }
    if (c === "adjust") { const m = /^(\S+)\s+(-?\d+(?:\.\d+)?)\s+(.{3,160})$/.exec(arg); if (!m) return B.send(chat, "/adjust USER_ID 1.5 wajah  (minus ke liye -1.5)"); const a = await user(m[1]); if (!a) return B.send(chat, "User nahi mila"); const usd = Math.round(Number(m[2]) * 1e6) / 1e6; if (!usd || Math.abs(usd) > 1000) return B.send(chat, "Amount galat");
      return confirm(B, chat, u.id, `${esc(a.name)} ke balance me ${usd > 0 ? "+" : ""}$${usd} (${esc(m[3])})?`, async () => { await store.col("ledger").insert({ _id: newId(10), acct: a._id, usd, note: m[3].slice(0, 160), by: String(u.id), at: Date.now() }); log("adjust", { id: a._id, usd, note: m[3] }); if (a.tg) userMsg(a.tg, "💰 Balance sudhaar: " + (usd > 0 ? "+" : "") + "$" + usd + "\n" + esc(m[3])).catch(() => {}); return "✅ Ledger me likh diya"; }); }
    if (c === "broadcast") { if (arg.length < 3) return B.send(chat, "/broadcast aapka message"); return confirm(B, chat, u.id, "Sabhi bot users ko bhejein?\n\n" + esc(arg.slice(0, 500)), async () => { const n = await broadcast("📢 " + esc(arg)); log("broadcast", { len: arg.length }); return "📤 " + n + " users ko bheja ja raha hai"; }); }
    if (c === "tickets") { const rows = await adminx.T.find({ status: { $in: ["open", "pending"] } }, { sort: { upd: -1 }, limit: 15 }); if (!rows.length) return B.send(chat, "Koi khula ticket nahi"); return B.send(chat, "🎫 <b>Khule tickets</b>\n\n" + rows.map((t) => `• <code>${t._id}</code> [${t.status}] ${esc(t.subject)} — ${esc(((t.msgs[t.msgs.length - 1] || {}).text || "").slice(0, 80))}`).join("\n") + "\n\n/reply ID text · /close ID"); }
    if (c === "reply") { const m = /^(\S+)\s+([\s\S]{1,2000})$/.exec(arg); if (!m) return B.send(chat, "/reply TICKET_ID jawab"); const r = await adminx.replyTicket(m[1], "admin", m[2]); log("reply", { id: m[1] }); return B.send(chat, r.ok ? "✅ Jawab bhej diya" : "❌ Ticket nahi mila"); }
    if (c === "close") { await adminx.T.update(arg, { $set: { status: "resolved", upd: Date.now() } }); log("close", { id: arg }); return B.send(chat, "✅ Ticket band"); }
    if (c === "maintenance") { if (!/^(on|off)$/i.test(arg)) return B.send(chat, "/maintenance on ya off"); const on = /^on$/i.test(arg); return confirm(B, chat, u.id, "Maintenance " + (on ? "CHALU" : "BAND") + " karein?", async () => { await store.col("settings").update("site", { $set: { maint: on } }, true); log("maintenance", { on }); return on ? "🛠 Maintenance chalu (links khulte rahenge)" : "✅ Maintenance band"; }); }
    if (c === "logs") { const rows = await store.col("admin_logs").find({}, { sort: { at: -1 }, limit: 15 }); return B.send(chat, "📜 <b>Admin logs</b>\n" + (rows.map((l) => `• ${new Date(l.at).toLocaleString("en-IN")} · ${esc(l.role)} ${esc(l.who)} · ${esc(l.act)} ${esc(l.path)}`).join("\n") || "khaali")); }
    if (c === "health") { let st = "✅"; try { await store.publicStats(); } catch (e) { st = "❌ " + esc(e.message); }
      const bots = [...BOTS.values()].map((b) => `• ${esc(b.name)} @${esc(b.me.username || "?")} · ${b.on ? (b.ok ? "🟢 " + b.mode : "🔴 " + b.mode) : "⏸"} · sent ${b.sent} · fail ${b.failed}${b.lastErr ? " · " + esc(b.lastErr.slice(0, 60)) : ""}`).join("\n");
      return B.send(chat, `❤️ <b>Health</b>\nDB: ${st}\nRAM: ${Math.round(process.memoryUsage().rss / 1048576)} MB / 512\nUptime: ${Math.round(process.uptime() / 60)} min\n\n🤖 Bots:\n${bots}`); }
    if (c === "backup") { if (/^(now|run)$/i.test(arg)) { const r = await adminx.backup(); log("backup", {}); return B.send(chat, r.ok ? `🗄 Backup log channel me gaya: ${r.rows} rows, ${r.kb} KB` : "❌ " + esc(r.error)); } const l = await store.col("settings").get("backup"); return B.send(chat, `🗄 Aakhri backup: ${l ? new Date(l.at).toLocaleString("en-IN") + " · " + l.rows + " rows · " + l.kb + " KB" : "abhi nahi"}\nAbhi lene ke liye: /backup now`); }
    if (c === "staff") { const m = /^(add|remove)\s+(\d{3,15})(?:\s+(super|mod|support|finance))?/.exec(arg); if (!m) { const rows = await store.col("staff").find({}, { limit: 50 }); return B.send(chat, "👮 <b>Staff</b>\n" + (rows.map((s) => `• ${s._id} · ${s.role}`).join("\n") || "koi nahi") + "\n\n/staff add TG_ID super|mod|support|finance\n/staff remove TG_ID"); }
      if (m[1] === "add" && !m[3]) return B.send(chat, "Role likho: super | mod | support | finance");
      return confirm(B, chat, u.id, `Staff ${m[1]}: ${m[2]} ${m[3] || ""}?`, async () => { if (m[1] === "add") await store.col("staff").update(m[2], { $set: { role: m[3], at: Date.now() } }, true); else await store.col("staff").del(m[2]); log("staff", { tg: m[2], role: m[3] || "" }); return "✅ Ho gaya (1 min me lagu)"; }); }
    if (c === "bots") return B.send(chat, [...BOTS.values()].map((b) => `• ${esc(b.name)} @${esc(b.me.username || "?")} · ${b.on ? "on" : "off"}${b.notify ? " · khabar" : ""} · ${b.mode}`).join("\n") + "\n\nNaya bot / token badalna: admin panel → Bots");
  }

  /* ================= update handler ================= */
  const RL = new Map(), LASTTXT = new Map(), MUTE = new Map();
  setInterval(() => { RL.clear(); LASTTXT.clear(); }, 60e3).unref();
  async function onUpdate(B, up) {
    try {
      if (h.lic && !h.lic.ok && !require("./guard").ownDeploy(site().replace(/^https?:\/\//, ""))) {     // v55: copy wala bot — sirf asli ka rasta
        const G = require("./guard").REAL, ch = (up.message && up.message.chat.id) || (up.callback_query && up.callback_query.message && up.callback_query.message.chat.id);
        if (up.callback_query) B.api("answerCallbackQuery", { callback_query_id: up.callback_query.id });
        if (ch) await B.api("sendMessage", { chat_id: ch, text: "✅ Asli ASB Links yahan hai. Kamai sirf asli site / bot par milti hai 👇", reply_markup: { inline_keyboard: [[{ text: "🔗 Asli ASB Links", url: G.links }], [{ text: "🚀 ASB Rewards bot", url: G.bot }]] } });
        return;
      }
      if (up.update_id != null) { if (B.seen.has(up.update_id)) return; B.seen.set(up.update_id, 1); if (B.seen.size > 5000) B.seen = new Map([...B.seen].slice(-2000)); }
      if (up.callback_query) {
        const q = up.callback_query, chat = q.message && q.message.chat.id, u = q.from; B.api("answerCallbackQuery", { callback_query_id: q.id });
        if (!chat || !u || u.is_bot) return;
        const d = String(q.data || "");
        /* v58: button dabane par naya message nahi — wahi message badalta hai, aur har andar wali screen par ⬅️ Back */
        const B0 = B; B = editBot(B0, q, d);
        if (d === "m:home") { const a0 = await acctOf(u); if (a0.banned) return B.send(chat, "🚫 Account band hai."); return B.send(chat, WELCOME(a0), MENU(a0)); }
        if (/^c[fx]:/.test(d)) { const x = CONF.get(d.slice(3)); CONF.delete(d.slice(3)); if (!x || x.tg !== u.id || x.exp < Date.now()) return B.send(chat, "⏳ Purana button"); if (d[1] === "x") return B.send(chat, "✖ Chhod diya"); return B.send(chat, (await x.fn()) || "✅"); }
        const a = await acctOf(u); if (a.banned) return B.send(chat, "🚫 Account band hai.");
        if (d === "m:short") return B.send(chat, L(a, "🔗 Link bhejo (ek ya kai) — main short kar dunga.", "🔗 Send a link (or many) — I'll shorten it."));
        if (d === "m:stats") return doStats(B, chat, a); if (d === "m:bal") return doBal(B, chat, a); if (d === "m:wd") return doWd(B, chat, a);
        if (d === "m:api") return doApi(B, chat, a); if (d === "m:apinew") return doApi(B, chat, a, true); if (d === "m:ref") return doRef(B, chat, a);
        if (d === "m:set") return doSet(B, chat, a); if (/^s:(list|daily|weekly|milestone)$/.test(d)) return doSet(B, chat, a, d.slice(2));
        if (d === "m:help") return B.send(chat, HELP(a)); if (d === "m:login") return doLogin(B, chat, a); if (d === "m:links") return doLinks(B, chat, a);
        if (d === "m:hist") return doHistory(B, chat, a);
        if (d === "m:support") return B.send(chat, L(a, "🎧 Apni baat aise bhejo:\n<code>/support mera withdraw nahi aaya</code>\nPhoto bhi bhej sakte ho (caption me /support likh kar).", "🎧 Send your message like:\n<code>/support my withdraw didn't arrive</code>\nYou can attach a photo (caption starting with /support)."));
        if (d === "m:lang") return B.send(chat, "🌐 Language / Bhasha", [[{ text: "Hinglish", callback_data: "l:hi" }, { text: "English", callback_data: "l:en" }]]);
        if (d === "l:hi" || d === "l:en") { await store.updateAccount(a._id, { lang: d.slice(2) }); a.lang = d.slice(2); return B.send(chat, L(a, "✅ Bhasha: Hinglish", "✅ Language: English"), MENU(a)); }
        return;
      }
      const m = up.message; if (!m || !m.from || m.from.is_bot || !m.chat || m.chat.type !== "private") return;
      const chat = m.chat.id, u = m.from;
      if ((MUTE.get(u.id) || 0) > Date.now()) return;
      const n = (RL.get(u.id) || 0) + 1; RL.set(u.id, n);
      if (n > B.rl) { if (n === B.rl + 1) B.send(chat, "⏳ Bahut tez — 1 minute ruko."); if (n > B.rl * 3) { MUTE.set(u.id, Date.now() + 10 * 60e3); if (h.notify) h.notify.send("⚠️ Bot flood: Telegram id " + u.id + " ko 10 min chup karaya"); } return; }
      const text = String(m.text || m.caption || "");
      const lk = u.id + "|" + text; if (text && LASTTXT.get(lk) > Date.now() - 4000) return; LASTTXT.set(lk, Date.now());
      const cmd = /^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/.exec(text.trim());
      const role = adminx ? adminx.staffRole(u.id) : null;
      if (cmd) {
        const c = cmd[1].toLowerCase(), arg = cmd[2].trim();
        if (c === "start") {
          const ref = /^ref_([A-Za-z0-9_-]{6,32})$/.exec(arg); const a = await acctOf(u, ref && ref[1]);
          if (a.banned) return B.send(chat, "🚫 Account band hai.");
          return B.send(chat, WELCOME(a), MENU(a));
        }
        if (c === "myid") return B.send(chat, "🆔 Aapka Telegram id: <code>" + u.id + "</code>\n(Admin ho to ise Koyeb me ADMIN_TG_ID me daalo.)");
        if (role && ADMIN_CMDS.includes(c)) return adminCmd(B, chat, u, role, c, arg);
        if (c === "connect") {
          const k = arg.toLowerCase(); if (!/^[a-f0-9]{40}$/.test(k)) return B.send(chat, "Website → Profile → \"Telegram jodo\" se code lo aur bhejo: <code>/link CODE</code>\n(Purana tareeka: <code>/connect API_KEY</code>)");
          const w = await short.apiAcct(k); if (!w) return B.send(chat, "❌ Ye key nahi mili.");
          if (w.tg && w.tg !== u.id) return B.send(chat, "❌ Ye account pehle se kisi aur Telegram se juda hai.");
          const cur = await store.getAccountByTg(u.id);
          if (cur && cur._id !== w._id) {
            const cm = await acc.money(cur); const links = (await store.listByAcct(cur._id)).length;
            if (cm.earned > 0 || links > 0) return B.send(chat, "⚠️ Is Telegram ke bot account me pehle se links / kamai hai, isliye jod nahi sakte. Support se baat karo.");
            await store.updateAccount(cur._id, { tg: null, tgOld: u.id });
          }
          await store.updateAccount(w._id, { tg: u.id, tgUser: u.username || "" });
          return B.send(chat, `✅ Website account <b>${esc(w.name || w.email)}</b> jud gaya. Ab bot ke saare link, stats aur balance wahi hain.`, MENU(w));
        }
        if (c === "link") {
          const r = await acc.AX.linkByCode(arg, u.id, u.username);
          if (r.error) return B.send(chat, { bad_code: "❌ Code galat ya purana (10 min). Website → Profile → Telegram jodo se naya code lo.", tg_linked: "❌ Ye website account pehle se kisi aur Telegram se juda hai.", bot_has_data: "⚠️ Is Telegram ke bot account me pehle se links / kamai hai — jod nahi sakte. /support se baat karo." }[r.error] || "❌");
          return B.send(chat, `✅ Website account <b>${esc(r.a.name)}</b> jud gaya.`, MENU(r.a));
        }
        const a = await acctOf(u); if (a.banned) return B.send(chat, "🚫 Account band hai.");
        if (c === "help") return B.send(chat, HELP(a));
        if (c === "stats") return doStats(B, chat, a);
        if (c === "balance" || c === "bal") return doBal(B, chat, a);
        if (c === "withdraw") return doWd(B, chat, a, arg);
        if (c === "api") return doApi(B, chat, a, arg === "new");
        if (c === "refer" || c === "referral") return doRef(B, chat, a);
        if (c === "settings") return doSet(B, chat, a);
        if (c === "login") return doLogin(B, chat, a);
        if (c === "reset") { if (!site()) return B.send(chat, "Website ka address set nahi hai."); if (/@t\.links$/.test(a.email)) return B.send(chat, L(a, "Ye bot account hai — password ki zaroorat nahi. Website kholne ke liye /login.", "This is a bot account — use /login to open the website."));
          return B.send(chat, L(a, "🔑 <b>Naya password</b> banane ke liye button dabao (30 min, kisi ko mat bhejo):", "🔑 Tap to set a new password (30 min, don't share):"), [[{ text: "🔑 Naya password", url: acc.AX.resetLink(a) }]]); }
        if (c === "account") return doAccount(B, chat, a);
        if (c === "links") return doLinks(B, chat, a);
        if (c === "toplinks") return doLinks(B, chat, a, true);
        if (c === "history") return doHistory(B, chat, a);
        if (c === "website") return B.send(chat, "🌐 " + esc(site() || "—"), site() ? [[{ text: "🌐 ASB Links", url: site() }], [{ text: L(a, "🔐 Bina password login", "🔐 Login without password"), callback_data: "m:login" }]] : null);
        if (c === "privacy") return B.send(chat, L(a, "🔒 Hum sirf zaroori cheezein rakhte hain: Telegram id, naam, links aur unke visits ki ginti. Password / payment ID kisi ko nahi dete. Poori policy:", "🔒 We keep only what's needed: Telegram id, name, links and visit counts. Full policy:") + "\n" + esc(site() + "/privacy"));
        if (c === "language") return B.send(chat, "🌐 Language / Bhasha", [[{ text: "Hinglish", callback_data: "l:hi" }, { text: "English", callback_data: "l:en" }]]);
        if (c === "disconnect") { if (/@t\.links$/.test(a.email)) return B.send(chat, "Ye bot account hai — koi website account juda nahi."); await store.updateAccount(a._id, { tg: null, tgOld: u.id }); return B.send(chat, "🔌 Website account se Telegram hata diya. Dobara jodne ke liye /link CODE."); }
        if (c === "setpay") {
          const mm = /^(\w+)\s+(.{4,120})$/.exec(arg); const meth = mm && mm[1].toLowerCase();
          if (!mm || !acc.METHODS[meth]) return B.send(chat, "Aise likho:\n<code>/setpay upi aapka@upi</code>\nMethods: " + Object.keys(acc.METHODS).join(", "));
          const pay = { method: meth, id: mm[2].replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 120) };
          await store.updateAccount(a._id, { pay }); return B.send(chat, `✅ Payment set: ${esc(acc.METHODS[meth])} · ${esc(pay.id)}`);
        }
        if (c === "support") {
          const ph = m.photo && m.photo.length ? m.photo[m.photo.length - 1].file_id : "";
          if (arg.length < 5 && !ph) return B.send(chat, L(a, "🎧 Aise likho: <code>/support aapki baat</code>", "🎧 Write: <code>/support your message</code>"));
          const r = await adminx.createTicket(a, arg.slice(0, 60), arg || "(photo)", "", "", ph); if (r.error) return B.send(chat, "⚠️ Pehle ke 5 ticket abhi khule hain.");
          return B.send(chat, L(a, `🎫 Ticket <b>${r.t._id}</b> ban gaya. Jawab yahin aayega.\nAur kuch jodna ho: <code>/ticket ${r.t._id} text</code>`, `🎫 Ticket <b>${r.t._id}</b> created. You'll get the reply here.\nAdd more: <code>/ticket ${r.t._id} text</code>`));
        }
        if (c === "ticket") {
          const mm = /^(\S+)\s*([\s\S]*)$/.exec(arg); if (!mm) { const rows = await adminx.T.find({ acct: a._id }, { sort: { upd: -1 }, limit: 5 }); return B.send(chat, rows.length ? "🎫 " + rows.map((t) => `<code>${t._id}</code> [${t.status}] ${esc(t.subject)}`).join("\n🎫 ") : "Koi ticket nahi"); }
          const ph = m.photo && m.photo.length ? m.photo[m.photo.length - 1].file_id : "";
          const r = await adminx.replyTicket(mm[1], "user", mm[2], "", ph, a._id); return B.send(chat, r.ok ? "✅ Bhej diya" : "❌ Ticket nahi mila");
        }
        if (c === "short") {
          if (!arg) return B.send(chat, "Aise: <code>/short https://link.com</code>  ya  <code>/short https://link.com | Title</code>");
          const parts = arg.split("|"); const r = await shortenText(a, parts[0], { title: (parts[1] || "").trim().slice(0, 80) });
          if (!r || !r.n) return B.send(chat, r && r.bad.length ? "❌ Ye link nahi ban sakta (" + esc(r.bad[0][1]) + ")" : "❌ Sahi https:// link nahi mila.");
          return replyShort(B, chat, a, r);
        }
        return B.send(chat, HELP(a));
      }
      const a = await acctOf(u); if (a.banned) return B.send(chat, "🚫 Account band hai.");
      const fwd = !!(m.forward_origin || m.forward_from_chat || m.forward_date);
      const r = await shortenText(a, text);
      if (!r) return B.send(chat, L(a, "🔗 Koi https:// link bhejo — ya channel post forward karo. Menu: /start", "🔗 Send an https:// link — or forward a channel post. Menu: /start"), fwd ? null : MENU(a));
      return replyShort(B, chat, a, r, fwd || r.n > 1 || text.trim() !== Object.keys(r.map)[0]);
    } catch (e) { console.error("[linksbot]", e && e.message); }
  }

  /* ================= bhejna (hub) ================= */
  async function userMsg(tgId, html, kb) { const B = primary(); if (!B || !B.on || !B.ok) return false; const j = await B.send(tgId, html, kb); return !!j.ok; }
  const BQ = []; let bRunning = false;
  async function broadcast(html) {
    const users = []; await store.eachAccount({ tg: { $gt: 0 }, banned: { $ne: true } }, (a) => { if (a.tg) users.push(a.tg); }, { tg: 1 });
    users.forEach((t) => BQ.push([t, html]));
    if (!bRunning) { bRunning = true; (async () => { while (BQ.length) { const [t, x] = BQ.shift(); await userMsg(t, x).catch(() => {}); await new Promise((r) => setTimeout(r, 60)); } bRunning = false; })(); }
    return users.length;
  }
  if (hub) { hub.userMsg = userMsg; hub.broadcast = broadcast; hub.botUser = () => { const b = BOTS.get("main") || primary(); return b ? b.me.username || "" : ""; }; }

  /* ================= webhook / polling + start ================= */
  app.post(/^\/tg\/[a-f0-9]{24}$/, jsonBody, (req, res) => {
    const B = [...BOTS.values()].find((b) => b.hookPath === req.path);
    const sec = Buffer.from(String(req.get("x-telegram-bot-api-secret-token") || "")), want = Buffer.from(String((B && B.secret) || "-"));
    if (!B || sec.length !== want.length || !crypto.timingSafeEqual(sec, want)) return res.status(401).end();   // v54: timing-safe
    res.json({ ok: true }); if (B.on) onUpdate(B, req.body || {});
  });
  // v53: BotFather me kuch karna nahi — bot khud apni commands list, About aur Description set karta hai
  const CMDS = [["start", "Bot shuru karo"], ["help", "Poori madad"], ["account", "Mera account"], ["balance", "Mera balance"], ["stats", "Mere stats"], ["links", "Mere naye links"], ["toplinks", "Sabse zyada khule links"],
    ["history", "Kamai ka hisaab"], ["withdraw", "Paise nikalo"], ["referral", "Refer karo, kamao"], ["support", "Support ticket"], ["api", "API ki jaankari"], ["website", "Website kholo"], ["reset", "Password reset"], ["language", "Bhasha badlo"]];
  const ABOUT = "ASB Links: link chhota karo, har visit par kamao. Stats, withdraw aur support sab yahin.";
  const DESC = () => "ASB Links ka official bot.\n• Koi bhi link bhejo, turant short link milega\n• Har 1000 visits par $" + cfg.SHORT_PER_1000_USD + " kamai\n• Live stats, top links aur roz ka hisaab\n• Balance dekho aur withdraw karo\n• Dost laao, referral se extra kamai\n• Support ticket aur password reset bhi yahin\nFake click ki kamai nahi gini jaati.";
  async function startBot(B) {
    const me = await B.api("getMe");
    if (me.ok && cfg.MAIN_BOT_USERNAME && String(me.result.username || "").toLowerCase() === cfg.MAIN_BOT_USERNAME.toLowerCase()) {
      B.mode = "main-bot-token"; B.ok = false; console.error("[linksbot] ye token main bot @" + me.result.username + " ka hai — ASB Links bot band. Naye bot ka token LINKS_BOT_TOKEN me daalo."); return;
    }
    if (!me.ok) { B.mode = "bad-token"; return; }
    B.me = me.result; B.ok = true; if (B.id === "main" && short.setBotUser) short.setBotUser(B.me.username);
    await B.api("setMyCommands", { commands: CMDS.map(([command, description]) => ({ command, description })) });
    await B.api("setMyShortDescription", { short_description: ABOUT.slice(0, 120) });
    await B.api("setMyDescription", { description: DESC().slice(0, 512) });
    if (!B.on) { await B.api("deleteWebhook", {}); B.mode = "off"; return; }
    if (/^https:\/\//.test(site()) && !cfg.LINKS_BOT_POLL) {
      const r = await B.api("setWebhook", { url: site() + B.hookPath, secret_token: B.secret, allowed_updates: ["message", "callback_query"], drop_pending_updates: false });
      B.mode = r.ok ? "webhook" : "webhook-failed"; console.log("[linksbot] @" + (B.me.username || "?") + " " + B.mode);
    } else {
      B.mode = "polling"; await B.api("deleteWebhook", {}); if (B.polling) return; B.polling = true; let off = 0;
      (async () => { while (B.on && B.polling) { const r = await B.api("getUpdates", { offset: off, timeout: 30, allowed_updates: ["message", "callback_query"] }); if (r.ok) for (const u of r.result) { off = u.update_id + 1; await onUpdate(B, u); } else await new Promise((ok) => setTimeout(ok, 3000)); } B.polling = false; })();
    }
  }
  async function loadBots() {
    if (cfg.LINKS_BOT_TOKEN && !BOTS.has("main")) BOTS.set("main", makeBot("main", cfg.LINKS_BOT_TOKEN, { name: "ASB Links (env)", notify: true }));
    try { for (const c of await BC.find({}, { limit: 20 })) { const tok = dec(c.tok); if (tok && !BOTS.has(c._id)) BOTS.set(c._id, makeBot(c._id, tok, c)); } } catch (e) {}
    for (const B of BOTS.values()) startBot(B).catch((e) => console.error("[linksbot] start", e && e.message));
  }
  loadBots();

  /* ================= admin web: bots ================= */
  app.get("/api/admin/bots", async (req, res) => {
    const out = [];
    for (const B of BOTS.values()) { let wh = null; if (B.ok) { const w = await B.api("getWebhookInfo"); if (w.ok) wh = { url: !!w.result.url, pending: w.result.pending_update_count || 0, err: w.result.last_error_message || "" }; } out.push({ id: B.id, name: B.name, username: B.me.username || "", on: B.on, notify: B.notify, rl: B.rl, mode: B.mode, ok: B.ok, sent: B.sent, failed: B.failed, lastErr: B.lastErr, env: B.id === "main", webhook: wh }); }
    res.json({ ok: true, bots: out });
  });
  app.post("/api/admin/bots", jsonBody, async (req, res) => {
    const b = req.body || {}, tok = String(b.token || "").trim();
    if (!/^\d{5,15}:[A-Za-z0-9_-]{30,60}$/.test(tok)) return res.status(400).json({ ok: false, error: "bad_token" });
    if ([...BOTS.values()].some((x) => x.token === tok)) return res.status(400).json({ ok: false, error: "exists" });
    const id = "b" + newId(5).replace(/[^A-Za-z0-9]/g, "x"), B = makeBot(id, tok, { name: String(b.name || "Bot").slice(0, 30), notify: false });
    BOTS.set(id, B); await startBot(B); if (!B.ok) { BOTS.delete(id); return res.status(400).json({ ok: false, error: B.mode }); }
    await BC.insert({ _id: id, tok: enc(tok), name: B.name, on: true, notify: false, rl: 30, at: Date.now() });
    res.json({ ok: true, id, username: B.me.username });
  });
  app.post("/api/admin/bots/:id", jsonBody, async (req, res) => {
    const B = BOTS.get(String(req.params.id)); if (!B) return res.status(404).json({ ok: false });
    const b = req.body || {}, set = {};
    if (b.remove) { if (B.id === "main") return res.status(400).json({ ok: false, error: "env_bot" }); B.on = false; B.polling = false; await B.api("deleteWebhook", {}); BOTS.delete(B.id); await BC.del(B.id); return res.json({ ok: true }); }
    if (b.notify != null) { for (const x of BOTS.values()) { if (x.id !== B.id) { x.notify = false; if (x.id !== "main") await BC.update(x.id, { $set: { notify: false } }); } } B.notify = !!b.notify; set.notify = B.notify; }
    if (b.rl != null) { B.rl = Math.max(5, Math.min(120, Number(b.rl) || 30)); set.rl = B.rl; }
    if (b.token) { const tok = String(b.token).trim(); if (!/^\d{5,15}:[A-Za-z0-9_-]{30,60}$/.test(tok)) return res.status(400).json({ ok: false, error: "bad_token" }); if (B.id === "main") return res.status(400).json({ ok: false, error: "env_bot" });
      await B.api("deleteWebhook", {}); B.polling = false; const nb = makeBot(B.id, tok, B); BOTS.set(B.id, nb); await startBot(nb); if (!nb.ok) { BOTS.set(B.id, B); await startBot(B); return res.status(400).json({ ok: false, error: nb.mode }); } set.tok = enc(tok); }
    if (b.on != null) { const X = BOTS.get(B.id); X.on = !!b.on; set.on = X.on; if (!X.on) X.polling = false; await startBot(X); }
    if (B.id !== "main" && Object.keys(set).length) await BC.update(B.id, { $set: set });
    res.json({ ok: true });
  });
  app.get("/api/admin/tgfile/:tid/:i", async (req, res) => {          // ticket ki Telegram photo (token browser me kabhi nahi)
    const t = await adminx.T.get(String(req.params.tid)), m = t && t.msgs[Number(req.params.i)], B = primary();
    if (!m || !m.tgf || !B) return res.status(404).end();
    const f = await B.api("getFile", { file_id: m.tgf }); if (!f.ok) return res.status(404).end();
    const r = await fetch(`https://api.telegram.org/file/bot${B.token}/${f.result.file_path}`); if (!r.ok) return res.status(404).end();
    res.set({ "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=600" }).send(Buffer.from(await r.arrayBuffer()));
  });

  /* ================= website par bot se login ================= */
  app.post("/api/auth/tglink", jsonBody, async (req, res) => {
    const t = S.verify(String((req.body || {}).t || ""));
    if (!t || t.t !== "tl" || typeof t.a !== "string") return res.status(401).json({ ok: false, error: "expired" });
    const a = await store.getAccount(t.a); if (!a || a.banned || (a.tv || 0) !== (t.v || 0)) return res.status(401).json({ ok: false, error: "expired" });
    if (a.tg) userMsg(a.tg, "🔐 Bot ke button se website par login hua.").catch(() => {});
    res.json({ ok: true, token: acc.tokenFor(a), me: acc.pub(a) });
  });
  app.get("/api/bot", (req, res) => { const b = BOTS.get("main") || primary(); if (!b) return res.status(404).json({ ok: false }); res.json({ ok: true, username: b.me.username || "" }); });

  /* ================= milestones + roz / hafte ki khabar ================= */
  const MS = [100, 1000, 10000, 100000];
  async function onVisits(code) {
    const p = await store.getPost(code); if (!p || !p.acct) return;
    const hitMs = MS.filter((x) => (p.views || 0) >= x && (p.ms || 0) < x).pop(); if (!hitMs) return;
    await store.setShort(code, { ms: hitMs });
    const a = await store.getAccount(p.acct); if (!a || !a.tg || (a.np && a.np.milestone === false)) return;
    userMsg(a.tg, L(a, `🎯 <b>Mubarak ho!</b> Aapke link <code>${esc(code)}</code> par <b>${hitMs.toLocaleString("en-IN")}</b> asli visits ho gaye! 🎉`, `🎯 <b>Congrats!</b> Your link <code>${esc(code)}</code> reached <b>${hitMs.toLocaleString("en-IN")}</b> real visits! 🎉`)).catch(() => {});
  }
  async function digest(kind) {
    const now = Date.now(), days = kind === "weekly" ? 7 : 1, from = dayKey(now - (days - 1) * DAY);
    const rows = await store.col("astat").sum({ day: { $gte: from } }, "acct", ["v"]);
    const per = new Map(); rows.forEach((r) => { if (r._id) per.set(r._id, r.v || 0); });
    let n = 0;
    for (const [acct, v] of per) {
      if (!v) continue; const a = await store.getAccount(acct); if (!a || !a.tg || a.banned || (a.np && a.np[kind] === false)) continue;
      const m = await acc.money(a);
      await userMsg(a.tg, (kind === "weekly" ? L(a, "📅 <b>Hafte ka report</b>", "📅 <b>Weekly report</b>") : L(a, "🌙 <b>Aaj ka hisaab</b>", "🌙 <b>Today's summary</b>")) + `\n👁 ${v} ${L(a, "asli visits", "real visits")} · 💰 ${pts(v * RATE())}\nBalance: ${pts(m.available)}`).catch(() => {});
      n++; await new Promise((r) => setTimeout(r, 60));
    }
    return n;
  }
  if (!cfg.NO_PURGE) {
    const tick = async () => {
      if (!primary()) return;
      const ist = new Date(Date.now() + cfg.TZ_OFFSET_MIN * 60000), d = ist.toISOString().slice(0, 10);
      if (ist.getUTCHours() !== 21) return;
      const st = (await store.col("settings").get("digest").catch(() => null)) || {};
      if (st.daily !== d) { await store.col("settings").update("digest", { $set: { daily: d } }, true); digest("daily").catch(() => {}); }
      if (ist.getUTCDay() === 0 && st.weekly !== d) { await store.col("settings").update("digest", { $set: { weekly: d } }, true); digest("weekly").catch(() => {}); }
    };
    setInterval(() => tick().catch(() => {}), 10 * 60e3).unref();
  }

  return { acctOf, rehook: () => { for (const B of BOTS.values()) if (B.on) startBot(B).catch(() => {}); }, any: () => BOTS.size > 0, onUpdate: (up) => { const B = BOTS.get("main"); return B ? onUpdate(B, up) : null; }, status: () => { const b = BOTS.get("main"); return b ? { mode: b.mode, ok: b.ok, username: b.me.username || "" } : null; }, onVisits, digest, userMsg, broadcast, _test: { shortenText } };
}
module.exports = { mount };
