"use strict";
/* Copyright by - @asbhaibsr
   v51 · Developer API v1 (purana /api?api=KEY GPLinks format bhi chalta rahega)
   Auth: "Authorization: Bearer KEY" ya "X-API-Key: KEY". Scopes: shorten (link banana), read (links / stats / balance padhna).
   Idempotency-Key header: same key dobara bhejo to wahi jawab (24 ghante). Har key par 60 call / minute. Roz ka istemal (calls, errors) dashboard me.
   CORS: API_CORS_ORIGINS (comma) — khaali = sab (*). Body max 8 KB. */
const express = require("express");
const { limiter } = require("./security");

function mount(app, store, cfg, h) {
  const { short, lx, money } = h;
  const U = store.col("api_usage");
  const dayKey = (ms) => new Date(ms + cfg.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
  if (store.db) U.c.createIndex({ acct: 1, day: -1 }).catch(() => {});
  const body = express.json({ limit: "8kb" });
  const allow = String(cfg.API_CORS_ORIGINS || "").split(",").map((x) => x.trim()).filter(Boolean);
  let BUF = new Map();
  function use(acct, ok) { const k = acct + "|" + dayKey(Date.now()); const x = BUF.get(k) || { acct, day: dayKey(Date.now()), calls: 0, err: 0 }; x.calls++; if (!ok) x.err++; BUF.set(k, x); }
  async function flush() { if (!BUF.size) return; const b = BUF; BUF = new Map(); for (const [id, x] of b) await U.update(id, { $inc: { calls: x.calls, err: x.err }, $set: { acct: x.acct, day: x.day, at: Date.now() } }, true).catch(() => {}); }
  const t = setInterval(() => flush().catch(() => {}), 20e3); if (t.unref) t.unref();
  if (store.db) U.c.createIndex({ at: 1 }, { expireAfterSeconds: 120 * 86400 }).catch(() => {});

  app.use("/api/v1", (req, res, next) => {
    const o = req.get("origin");
    if (!allow.length) res.set("Access-Control-Allow-Origin", "*"); else if (o && allow.includes(o)) { res.set("Access-Control-Allow-Origin", o); res.set("Vary", "Origin"); }
    res.set({ "Access-Control-Allow-Headers": "Authorization, X-API-Key, Content-Type, Idempotency-Key", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Cache-Control": "no-store" });
    if (req.method === "OPTIONS") return res.status(204).end();
    next();
  });
  const keyOf = (req) => { const m = /^Bearer\s+([a-f0-9]{40})$/.exec(String(req.get("authorization") || "")); return m ? m[1] : String(req.get("x-api-key") || "").trim(); };
  const rl = limiter({ windowMs: 60e3, max: Number(process.env.API_V1_RATE || 300), key: (r) => "v1|" + short.keyH(keyOf(r) || "x") });   // v73: bot ki ek key se bahut users — 300/min
  async function auth(req, res, scope) {
    const a = await short.apiAcct(keyOf(req));
    if (!a) { res.status(401).json({ ok: false, error: "invalid_api_key" }); return null; }
    if (a.banned) { res.status(403).json({ ok: false, error: "banned" }); return null; }
    const c = a.apiCfg || {};
    if (c.on === false) { use(a._id, false); res.status(403).json({ ok: false, error: "api_disabled" }); return null; }
    if (scope === "read" && c.read === false) { use(a._id, false); res.status(403).json({ ok: false, error: "scope_read_disabled" }); return null; }
    return a;
  }
  const IDEM = new Map();
  app.post("/api/v1/shorten", rl, body, async (req, res) => {
    const a = await auth(req, res, "shorten"); if (!a) return;
    const ik = String(req.get("idempotency-key") || "").slice(0, 80), ck = ik && a._id + "|" + ik;
    if (ck && IDEM.has(ck)) { const v = IDEM.get(ck); if (v.exp > Date.now()) return res.status(v.st).json(v.body); IDEM.delete(ck); }
    const b = req.body || {};
    const r = await short.createLink(a._id, { url: b.url, alias: b.alias, title: b.title, list: b.list == null ? !!(a.apiCfg || {}).list : !!b.list, api: true, via: "api" }, req);
    const st = r.error ? (r.error === "storage_full" ? 503 : r.error === "daily_limit" ? 429 : 400) : 200;
    /* v0 (Asad: "API de di, link kyu nahi ban rahi"): PUBLIC_URL khaali + apna domain na chuna ho to short "/abc" (adhoora) jaata tha — bot use link hi nahi maanta. Ab hamesha poora pata */
    const out = r.error ? { ok: false, error: r.error } : { ok: true, code: r.code, short: (short.baseFor(a) || short.baseOf(req)) + "/" + r.code, existing: !!r.old };
    use(a._id, !r.error);
    if (ck) { if (IDEM.size > 20000) IDEM.clear(); IDEM.set(ck, { st, body: out, exp: Date.now() + 24 * 3600e3 }); }
    res.status(st).json(out);
  });
  app.get("/api/v1/links", rl, async (req, res) => {
    const a = await auth(req, res, "read"); if (!a) return; use(a._id, true);
    const lim = Math.min(100, Math.max(1, Number(req.query.limit) || 50)), base = short.baseFor(a) || short.baseOf(req);
    const rows = (await store.listByAcct(a._id)).filter((p) => p.kind === "short").sort((x, y) => y.createdAt - x.createdAt).slice(0, lim);
    res.json({ ok: true, links: rows.map((p) => ({ code: p._id, short: base + "/" + p._id, url: p.link, title: p.title || "", clicks: p.clicks || 0, visits: p.views || 0, created: p.createdAt, disabled: !!p.off })) });
  });
  app.get("/api/v1/links/:code/stats", rl, async (req, res) => {
    const a = await auth(req, res, "read"); if (!a) return;
    const p = await store.getPost(String(req.params.code)); if (!p || p.acct !== a._id) { use(a._id, false); return res.status(404).json({ ok: false, error: "not_found" }); }
    use(a._id, true); await lx.flush();
    const rows = await lx.C.find({ code: p._id, day: { $gte: lx.sinceDay(Number(req.query.days) || 30) } }, { limit: 200 });
    res.json({ ok: true, code: p._id, stats: lx.merge(rows) });
  });
  app.get("/api/v1/me", rl, async (req, res) => {
    const a = await auth(req, res, "read"); if (!a) return; use(a._id, true);
    const m = await money(a); res.json({ ok: true, name: a.name, balance_usd: m.available, earned_usd: m.earned, link_visits: m.linkVisits, rate_per_1000_usd: cfg.SHORT_PER_1000_USD });
  });
  app.get("/api/v1", (req, res) => res.json({ ok: true, version: 1, endpoints: ["POST /api/v1/shorten", "GET /api/v1/links", "GET /api/v1/links/:code/stats", "GET /api/v1/me"] }));
  return { flush, use };
}
module.exports = { mount };
