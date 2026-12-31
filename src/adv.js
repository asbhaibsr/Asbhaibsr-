"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
/* v50.4 · 📢 Advertiser — ASB Links ka koi bhi user apna ad visitor page par chala sakta hai.
   Paisa apne ASB Links balance se (ADV_CPM_USD per 1000 views). Har ad pehle admin approve karta hai (scam / 18+ na chale).
   Admin bina paise wala ad bhi bana sakta hai (jisne aapko seedha UPI diya ho). Views/clicks memory me jodkar har 10 sec DB me. */
const { newId, limiter } = require("./security");

function mount(app, store, cfg, h) {
  const { jsonBody, need, isAdmin, money, ipOf, S, okUrl } = h;
  const MIN = cfg.ADV_MIN_USD;     // v77: CPM ab cfg.ADV_CPM_USD seedha (admin panel se live badalta hai)
  const r6 = (x) => Math.round(x * 1e6) / 1e6;
  const clean = (v, n) => String(v || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
  const okImg = (u) => { u = String(u || "").trim(); return /^https:\/\/[A-Za-z0-9.-]+\.[A-Za-z]{2,}\/\S{1,400}$/.test(u) ? u : ""; };
  const pubAd = (d) => ({ id: d._id, title: d.title, text: d.text, url: d.url, img: d.img || "", budget: d.budget, spent: r6(d.spent || 0), views: d.views || 0, clicks: d.clicks || 0, status: d.status, at: d.at, note: d.note || "" });

  /* ---------- user: apne ads ---------- */
  const rlMk = limiter({ windowMs: 60e3, max: 10, key: (r) => "adv|" + ipOf(r) });
  app.get("/api/me/ads", async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const m = await money(a);
    res.json({ ok: true, on: cfg.ADV_ON, cpm: cfg.ADV_CPM_USD, min: MIN, available: m.available, ads: (await store.listAdsByAcct(a._id)).map(pubAd) });
  });
  app.post("/api/me/ads", rlMk, jsonBody, async (req, res) => {
    try {
      const a = await need(req, res); if (!a) return;
      if (!cfg.ADV_ON) return res.status(403).json({ ok: false, error: "ads_off" });
      const b = req.body || {}; if (b.agree !== true) return res.status(400).json({ ok: false, error: "agree_required" });
      const title = clean(b.title, 50), text = clean(b.text, 140), url = okUrl(String(b.url || "")), img = okImg(b.img), budget = r6(Number(b.budget || 0));
      if (title.length < 3) return res.status(400).json({ ok: false, error: "ad_title" });
      if (!url) return res.status(400).json({ ok: false, error: "bad_url" });
      if (!(budget >= MIN)) return res.status(400).json({ ok: false, error: "ad_min", min: MIN });
      const open = (await store.listAdsByAcct(a._id)).filter((d) => d.status === "pending" || d.status === "active").length;
      if (open >= 5) return res.status(400).json({ ok: false, error: "ad_many" });
      const m = await money(a); if (budget > m.available + 1e-9) return res.status(400).json({ ok: false, error: "low_balance", available: m.available });
      const d = { _id: newId(8), acct: a._id, title, text, url, img, budget, spent: 0, views: 0, clicks: 0, status: "pending", paid: true, at: Date.now(), note: "" };
      await store.createAd(d);
      res.json({ ok: true, ad: pubAd(d) });
    } catch (e) { console.error("ad create", e); res.status(500).json({ ok: false, error: "server" }); }
  });
  app.post("/api/me/ads/:id/stop", rlMk, async (req, res) => {
    const a = await need(req, res); if (!a) return;
    const d = await store.getAd(String(req.params.id)); if (!d || d.acct !== a._id) return res.status(404).json({ ok: false, error: "not_found" });
    if (d.status === "pending" || d.status === "active") { await flush(); await store.updateAd(d._id, { status: "stopped", stoppedAt: Date.now() }); ACT.at = 0; }
    res.json({ ok: true });
  });

  /* ---------- admin ---------- */
  app.get("/api/admin/uads", async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const rows = await store.listAds(String(req.query.status || "") || null);
    const names = typeof store.accountNames === "function" ? await store.accountNames([...new Set(rows.map((d) => d.acct).filter((x) => x && x !== "admin"))]) : {};
    res.json({ ok: true, cpm: cfg.ADV_CPM_USD, ads: rows.map((d) => ({ ...pubAd(d), acct: d.acct, name: d.acct === "admin" ? "Admin (free)" : names[d.acct] || "", paid: d.paid !== false })) });
  });
  app.post("/api/admin/uads/:id", jsonBody, async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const d = await store.getAd(String(req.params.id)); if (!d) return res.status(404).json({ ok: false });
    const act = String((req.body || {}).action || ""), note = clean((req.body || {}).note, 120);
    const set = act === "approve" ? { status: "active", approvedAt: Date.now() } : act === "reject" ? { status: "rejected", note } : act === "stop" ? { status: "stopped", note } : null;
    if (!set) return res.status(400).json({ ok: false });
    await flush(); await store.updateAd(d._id, set); ACT.at = 0; res.json({ ok: true });
  });
  app.post("/api/admin/uads", jsonBody, async (req, res) => {          // admin ka free ad (jisne seedha paise diye)
    if (!isAdmin(req)) return res.status(403).json({ ok: false });
    const b = req.body || {}, title = clean(b.title, 50), url = okUrl(String(b.url || "")), budget = r6(Number(b.budget || 0));
    if (title.length < 3 || !url || !(budget > 0)) return res.status(400).json({ ok: false, error: "bad" });
    const d = { _id: newId(8), acct: "admin", title, text: clean(b.text, 140), url, img: okImg(b.img), budget, spent: 0, views: 0, clicks: 0, status: "active", paid: false, at: Date.now(), note: "" };
    await store.createAd(d); ACT.at = 0; res.json({ ok: true, ad: pubAd(d) });
  });

  /* ---------- visitor page: ek ad dikhao, click ginno ---------- */
  const ACT = { at: 0, list: [] };
  async function active() {
    if (Date.now() - ACT.at < 60e3) return ACT.list;
    ACT.at = Date.now();
    try { ACT.list = (await store.activeAds()).filter((d) => (d.spent || 0) < d.budget); } catch (e) { console.error("ads list", e); }
    return ACT.list;
  }
  const BUF = new Map(), SEEN = new Map();
  const seen = (k, ttl) => { const now = Date.now(); if ((SEEN.get(k) || 0) > now) return true; if (SEEN.size > 200000) SEEN.clear(); SEEN.set(k, now + ttl); return false; };
  const rlAd = limiter({ windowMs: 60e3, max: 60, key: (r) => "ad|" + ipOf(r) });
  app.get("/api/go/ad", rlAd, async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (!cfg.ADV_ON) return res.json({ ok: true, ad: null });
    const list = await active(); if (!list.length) return res.json({ ok: true, ad: null });
    let tot = 0; const w = list.map((d) => { const x = Math.max(0.0001, d.budget - (d.spent || 0) - ((BUF.get(d._id) || {}).v || 0) * cfg.ADV_CPM_USD / 1000); tot += x; return x; });
    let r = Math.random() * tot, i = 0; while (i < w.length - 1 && (r -= w[i]) > 0) i++;
    const d = list[i], ip = S.hash(ipOf(req));
    if (!seen("v|" + d._id + "|" + ip, 3600e3)) { const b = BUF.get(d._id) || { v: 0, c: 0 }; b.v++; BUF.set(d._id, b); }
    res.json({ ok: true, ad: { id: d._id, title: d.title, text: d.text, img: d.img || "", host: (() => { try { return new URL(d.url).hostname.replace(/^www\./, ""); } catch (e) { return ""; } })() } });
  });
  app.get("/ad/:id", rlAd, async (req, res) => {
    const id = String(req.params.id); if (!/^[A-Za-z0-9_-]{6,16}$/.test(id)) return res.status(404).end();
    let d = (await active()).find((x) => x._id === id) || await store.getAd(id);
    if (!d || !okUrl(d.url)) return res.status(404).type("text/plain").send("Ad nahi mila");
    if (d.status === "active" && !seen("c|" + id + "|" + S.hash(ipOf(req)), 3600e3)) { const b = BUF.get(id) || { v: 0, c: 0 }; b.c++; BUF.set(id, b); }
    res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }).redirect(302, d.url);
  });

  async function flush() {
    if (!BUF.size) return;
    const rows = [...BUF.entries()]; BUF.clear();
    for (const [id, b] of rows) {
      try {
        const d = await store.incAd(id, b.v, b.c, r6(b.v * cfg.ADV_CPM_USD / 1000));
        if (d && d.status === "active" && (d.spent || 0) >= d.budget - 1e-9) { await store.updateAd(id, { status: "done", doneAt: Date.now() }); ACT.at = 0; }
      } catch (e) { console.error("ad flush", e); }
    }
  }
  const t = setInterval(() => { flush().catch(() => {}); }, 10e3); if (t.unref) t.unref();
  return { flush };
}
module.exports = { mount };
