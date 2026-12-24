"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
/* Two stores with the same async API:
   - MongoStore  (production, MONGODB_URI set)
   - MemoryStore (local dev / tests; data is lost on restart)
   posts:       { _id, ownerHash, acct, title, text, link, photo, image:{mime,data}|null, createdAt, views, hidden, creatorIpHash, reports, ownerSeen }
   sessions:    { _id:"<viewId>:<vid>", viewId, vid, ipHash, startedAt, lastBeat, active, verifiedAt, counted, countedAt }
   accounts:    { _id, email, name, pw:{s,h}, createdAt, refBy, pay:{method,id}, banned }
   daily:       { _id:"<acct>:<YYYY-MM-DD>", acct, day, views }
   withdrawals: { _id, acct, email, usd, method, payId, status: pending|approved|complete|cancelled|returned, at, doneAt, note }   */

const DAY = 86400000;
const PAID = ["pending", "approved", "complete"];      // ye balance se kat chuke hain


/* v51: chhota generic collection (naye features: tickets, logs, settings, stats…) — memory aur Mongo dono me ek jaisa.
   filter: sirf barabar wale field, {$in:[..]}, {$gte/$lte/$lt/$gt}, {$ne}. update: $set, $inc, $push(+$slice), $unset. */
function matchOne(d, f) {
  for (const k of Object.keys(f || {})) {
    const v = f[k], x = k.split(".").reduce((o, p) => (o == null ? undefined : o[p]), d);
    if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date)) {
      if ("$in" in v && !v.$in.some((y) => y === x)) return false;
      if ("$ne" in v && x === v.$ne) return false;
      if ("$gte" in v && !(x >= v.$gte)) return false; if ("$gt" in v && !(x > v.$gt)) return false;
      if ("$lte" in v && !(x <= v.$lte)) return false; if ("$lt" in v && !(x < v.$lt)) return false;
      if ("$exists" in v && (x !== undefined) !== !!v.$exists) return false;
      if ("$regex" in v && !(new RegExp(v.$regex, v.$options || "")).test(String(x || ""))) return false;
    } else if (x !== v) return false;
  }
  return true;
}
function applyUpd(d, u) {
  for (const [k, v] of Object.entries(u.$set || {})) setPath(d, k, v);
  for (const [k, v] of Object.entries(u.$inc || {})) setPath(d, k, (getPath(d, k) || 0) + v);
  for (const k of Object.keys(u.$unset || {})) { const ps = k.split("."), last = ps.pop(); const o = ps.reduce((a, p) => (a ? a[p] : a), d); if (o) delete o[last]; }
  for (const [k, v] of Object.entries(u.$push || {})) { const arr = getPath(d, k) || []; if (v && v.$each) { arr.push(...v.$each); if (v.$slice) arr.splice(0, Math.max(0, arr.length + v.$slice)); } else arr.push(v); setPath(d, k, arr); }
}
const getPath = (d, k) => k.split(".").reduce((o, p) => (o == null ? undefined : o[p]), d);
function setPath(d, k, v) { const ps = k.split("."), last = ps.pop(); let o = d; for (const p of ps) { if (o[p] == null || typeof o[p] !== "object") o[p] = {}; o = o[p]; } o[last] = v; }
class MemCol {
  constructor() { this.m = new Map(); }
  async insert(d) { if (this.m.has(d._id)) { const e = new Error("dup"); e.code = 11000; throw e; } this.m.set(d._id, structuredClone(d)); return d; }
  async get(id) { const d = this.m.get(id); return d ? structuredClone(d) : null; }
  async findOne(f) { for (const d of this.m.values()) if (matchOne(d, f)) return structuredClone(d); return null; }
  async find(f, o = {}) {
    let r = [...this.m.values()].filter((d) => matchOne(d, f));
    if (o.sort) { const [k, dir] = Object.entries(o.sort)[0]; r.sort((a, b) => ((getPath(a, k) > getPath(b, k) ? 1 : getPath(a, k) < getPath(b, k) ? -1 : 0) * dir)); }
    if (o.skip) r = r.slice(o.skip); if (o.limit) r = r.slice(0, o.limit);
    return r.map((d) => structuredClone(d));
  }
  async count(f) { let n = 0; for (const d of this.m.values()) if (matchOne(d, f)) n++; return n; }
  // v52: jod (aggregation) — by = field ya null; fields = jodne wale number
  async sum(f, by, fields, o = {}) {
    const g = new Map();
    for (const d of this.m.values()) if (matchOne(d, f)) { const k = by ? getPath(d, by) : null; let x = g.get(k); if (!x) { x = { _id: k }; fields.forEach((fl) => { x[fl] = 0; }); g.set(k, x); } fields.forEach((fl) => { x[fl] += Number(getPath(d, fl) || 0); }); }
    let r = [...g.values()]; if (o.sort) { const [k, dir] = Object.entries(o.sort)[0]; r.sort((a, b) => (a[k] - b[k]) * dir); } if (o.limit) r = r.slice(0, o.limit); return r;
  }
  async update(id, u, upsert) { let d = this.m.get(id); if (!d) { if (!upsert) return false; d = { _id: id }; this.m.set(id, d); } applyUpd(d, u); return true; }
  async updateWhere(f, u) { let n = 0; for (const d of this.m.values()) if (matchOne(d, f)) { applyUpd(d, u); n++; } return n; }
  async del(id) { return this.m.delete(id); }
  async delWhere(f) { let n = 0; for (const [k, d] of [...this.m]) if (matchOne(d, f)) { this.m.delete(k); n++; } return n; }
}
class MongoCol {
  constructor(c) { this.c = c; }
  async insert(d) { await this.c.insertOne(d); return d; }
  async get(id) { return this.c.findOne({ _id: id }); }
  async findOne(f) { return this.c.findOne(f); }
  async find(f, o = {}) { let q = this.c.find(f); if (o.sort) q = q.sort(o.sort); if (o.skip) q = q.skip(o.skip); q = q.limit(Math.min(o.limit || 500, 5000)); return q.toArray(); }
  async count(f) { return this.c.countDocuments(f); }
  async sum(f, by, fields, o = {}) {
    const grp = { _id: by ? "$" + by : null }; fields.forEach((fl) => { grp[fl.replace(/\./g, "_")] = { $sum: "$" + fl }; });
    const p = [{ $match: f }, { $group: grp }]; if (o.sort) p.push({ $sort: o.sort }); if (o.limit) p.push({ $limit: o.limit });
    const r = await this.c.aggregate(p, { allowDiskUse: false }).toArray();
    return r.map((x) => { const y = { _id: x._id }; fields.forEach((fl) => { y[fl] = x[fl.replace(/\./g, "_")] || 0; }); return y; });
  }
  async update(id, u, upsert) { const r = await this.c.updateOne({ _id: id }, u, { upsert: !!upsert }); return r.matchedCount === 1 || !!r.upsertedCount; }
  async updateWhere(f, u) { const r = await this.c.updateMany(f, u); return r.modifiedCount; }
  async del(id) { const r = await this.c.deleteOne({ _id: id }); return r.deletedCount === 1; }
  async delWhere(f) { const r = await this.c.deleteMany(f); return r.deletedCount; }
}

class MemoryStore {
  constructor() {
    this.posts = new Map(); this.sessions = new Map(); this.reports = new Map(); this.kind = "memory";
    this.uads = new Map();   // v50.4: users ke apne ads (advertiser)
    this.accounts = new Map(); this.daily = new Map(); this.wd = new Map();
  }
  async init() {}
  col(name) { this._cols = this._cols || {}; return this._cols[name] || (this._cols[name] = new MemCol()); }
  async allAccounts(f, o) { return [...this.accounts.values()].filter((a) => matchOne(a, f)).slice(o && o.skip || 0, (o && o.skip || 0) + (o && o.limit || 100000)).map((a) => ({ ...a })); }
  async countAccounts(f) { let n = 0; for (const a of this.accounts.values()) if (matchOne(a, f)) n++; return n; }
  async eachAccount(f, fn) { for (const a of [...this.accounts.values()]) if (matchOne(a, f)) await fn({ ...a }); }
  async recentAccounts(n) { return [...this.accounts.values()].sort((x, y) => y.createdAt - x.createdAt).slice(0, n).map((a) => ({ ...a })); }
  async countLinks(a) { let n = 0; for (const p of this.posts.values()) if (p.acct === a && p.kind === "short") n++; return n; }
  async createPost(p) { this.posts.set(p._id, { ...p }); }
  async getPost(id, withImage = false) {
    const p = this.posts.get(id); if (!p) return null;
    const c = { ...p }; if (!withImage) delete c.image; return c;
  }
  async listByOwner(h) {
    return [...this.posts.values()].filter((p) => p.ownerHash === h).sort((a, b) => b.createdAt - a.createdAt)
      .map((p) => { const c = { ...p }; delete c.image; c.hasImage = !!p.image; return c; });
  }
  async listByAcct(a) {
    return [...this.posts.values()].filter((p) => p.acct === a).sort((x, y) => y.createdAt - x.createdAt)
      .map((p) => { const c = { ...p }; delete c.image; c.hasImage = !!p.image; return c; });
  }
  async claimOwner(h, a) { let n = 0; for (const p of this.posts.values()) if (p.ownerHash === h && !p.acct) { p.acct = a; n++; } return n; }
  async deleteOwned(id, h) { const p = this.posts.get(id); if (!p || p.ownerHash !== h) return false; this.posts.delete(id); return true; }
  async deleteByAcct(id, a) { const p = this.posts.get(id); if (!p || p.acct !== a) return false; const x = this.accounts.get(a); if (x && p.views && p.kind !== "short") x.archViews = (x.archViews || 0) + p.views; this.posts.delete(id); return true; }
  async setHidden(id, hidden) { const p = this.posts.get(id); if (!p) return false; p.hidden = !!hidden; return true; }
  async setShort(id, set, unset) { const p = this.posts.get(id); if (!p) return false; Object.assign(p, set || {}); (unset || []).forEach((k) => delete p[k]); return true; }   // v51
  async delShort(id) { return this.posts.delete(id); }
  async incViews(id) { const p = this.posts.get(id); if (p) p.views = (p.views || 0) + 1; }
  async getSession(key) { const s = this.sessions.get(key); return s ? { ...s } : null; }
  async createSession(doc) {
    if (!this.sessions.has(doc._id)) this.sessions.set(doc._id, { ...doc });
    return { ...this.sessions.get(doc._id) };
  }
  async creditActive(key, expectLast, add, now) {
    const s = this.sessions.get(key); if (!s || s.lastBeat !== expectLast) return false;
    s.active += add; s.lastBeat = now; return true;
  }
  async touchBeat(key, now) { const s = this.sessions.get(key); if (s) s.lastBeat = now; }
  async markVerified(key, now) { const s = this.sessions.get(key); if (!s || s.verifiedAt) return false; s.verifiedAt = now; return true; }
  async markCounted(key, now) { const s = this.sessions.get(key); if (!s || s.counted) return false; s.counted = true; s.countedAt = now; return true; }
  async markUserView(viewId, uid, now) { this.uviews = this.uviews || new Map(); const k = viewId + ":" + uid; if (this.uviews.has(k)) return false; this.uviews.set(k, { viewId, uid, at: now }); return true; }
  async countUserSince(uid, since) { let n = 0; for (const v of (this.uviews || new Map()).values()) if (v.uid === uid && v.at >= since) n++; return n; }
  async countIpSince(ipHash, since) { let n = 0; for (const s of this.sessions.values()) if (s.counted && s.ipHash === ipHash && s.countedAt >= since) n++; return n; }
  async ipCountedForPost(ipHash, viewId, since) { for (const s of this.sessions.values()) if (s.counted && s.viewId === viewId && s.ipHash === ipHash && s.countedAt >= since) return true; return false; }
  async addReport(viewId, ipHash, reason) {
    const k = viewId; const m = this.reports.get(k) || new Map(); m.set(ipHash, String(reason || "").slice(0, 200)); this.reports.set(k, m); return m.size;
  }
  // ---- accounts
  async createAccount(doc) {
    for (const a of this.accounts.values()) if (a.email === doc.email) { const e = new Error("dup"); e.code = 11000; throw e; }
    this.accounts.set(doc._id, { ...doc }); return { ...doc };
  }
  async getAccount(id) { const a = this.accounts.get(id); return a ? { ...a } : null; }
  async getAccountByEmail(email) { for (const a of this.accounts.values()) if (a.email === email) return { ...a }; return null; }
  async updateAccount(id, set) { const a = this.accounts.get(id); if (!a) return false; Object.assign(a, set); return true; }
  async incDaily(acct, day) { const k = acct + ":" + day; const d = this.daily.get(k) || { _id: k, acct, day, views: 0 }; d.views++; this.daily.set(k, d); }
  async dailyRange(acct, from, to) { return [...this.daily.values()].filter((d) => d.acct === acct && d.day >= from && d.day <= to).sort((a, b) => (a.day < b.day ? -1 : 1)); }
  async viewsByAcct(acct) { let n = (this.accounts.get(acct) || {}).archViews || 0; for (const p of this.posts.values()) if (p.acct === acct && p.kind !== "short") n += p.views || 0; return n; }
  // v50: shortener — link visits (alag rate). v50.1: account par seedha ginti (sv) — link delete / archive ho to bhi kamai wahi
  async sviewsByAcct(acct) { const a = this.accounts.get(acct) || {}; return (a.sv || 0) + (a.archSViews || 0); }
  async findShortByUrl(acct, url, lh) { for (const p of this.posts.values()) if (p.kind === "short" && p.acct === acct && (lh ? p.lh === lh : p.link === url)) return { ...p }; return null; }
  async countShortSince(acct, since) { let n = 0; for (const p of this.posts.values()) if (p.kind === "short" && p.acct === acct && p.createdAt >= since) n++; return n; }
  async flushShort(hits, daily) {
    for (const [id, x] of hits) {
      const p = this.posts.get(id); if (p) { p.views = (p.views || 0) + x.views; p.clicks = (p.clicks || 0) + x.clicks; p.sus = (p.sus || 0) + (x.sus || 0); if (x.last) p.lastHit = Math.max(p.lastHit || 0, x.last); }
      const a = x.acct && this.accounts.get(x.acct); if (a && x.views) a.sv = (a.sv || 0) + x.views;
    }
    for (const [k, n] of daily) { const i = k.indexOf(":"), acct = k.slice(0, i), day = k.slice(i + 1); const d = this.daily.get(k) || { _id: k, acct, day, views: 0 }; d.sv = (d.sv || 0) + n; this.daily.set(k, d); }
  }
  async feedLinks(before, limit) {
    return [...this.posts.values()].filter((p) => p.kind === "short" && p.list && !p.hidden && p.createdAt < before).sort((a, b) => b.createdAt - a.createdAt).slice(0, limit).map((p) => ({ ...p }));
  }
  async setReports(id, n) { const p = this.posts.get(id); if (p) p.reports = n; }
  async getAccountByApiKey(h, raw) { for (const a of this.accounts.values()) if ((h && a.apiKeyH === h) || (raw && a.apiKey === raw)) return { ...a }; return null; }
  async getAccountByTg(id) { for (const a of this.accounts.values()) if (a.tg === id) return { ...a }; return null; }
  async getAccountByMain(id) { for (const a of this.accounts.values()) if (a.mainUid === id) return { ...a }; return null; }   // v53: ASB Rewards app (Google / email) user
  async adminReported() { return [...this.posts.values()].filter((p) => (p.reports || 0) > 0).sort((a, b) => (b.reports || 0) - (a.reports || 0)).slice(0, 200).map((p) => { const c = { ...p }; delete c.image; return c; }); }
  async purgeIdleShort(cutoff) { let n = 0; for (const p of [...this.posts.values()]) if (p.kind === "short" && (p.lastHit || p.createdAt || 0) < cutoff) { this.posts.delete(p._id); n++; } return n; }
  // v50.1: archive (Telegram) — memory store me sirf test ke liye
  async dbSizes() { return this._fakeSize ? [{ i: 0, mb: this._fakeSize }] : []; }
  async archiveCandidates(i, limit, idleBefore) { return [...this.posts.values()].filter((p) => p.kind === "short" && (p.lastHit || p.createdAt || 0) < idleBefore).sort((a, b) => (a.lastHit || a.createdAt) - (b.lastHit || b.createdAt)).slice(0, limit).map((p) => ({ ...p })); }
  async deleteArchived(i, ids) { ids.forEach((id) => this.posts.delete(id)); }
  async saveArchive(rec) { this.arch = this.arch || new Map(); this.arch.set(rec._id, { ...rec }); }
  async listArchives() { return [...(this.arch || new Map()).values()].sort((a, b) => b.at - a.at); }
  async restoreShort(doc) { if (this.posts.has(doc._id)) return false; this.posts.set(doc._id, { ...doc }); return true; }
  // v15: 21 din purane (na khule) accounts ke link hatao — views account me "archViews" ban kar bache rehte hain
  // v15.1: Mini App "Reels" — naye posts pehle (locked, sirf title / naam / views)
  async feed(before, limit) {
    return [...this.posts.values()].filter((p) => !p.hidden && p.createdAt < before).sort((a, b) => b.createdAt - a.createdAt).slice(0, limit)
      .map((p) => { const c = { ...p }; delete c.image; delete c.text; return c; });
  }
  async accountNames(ids) { const o = {}; for (const id of ids) { const a = this.accounts.get(id); if (a) o[id] = a.name || ""; } return o; }
  async touchAcct(a, now) { const x = this.accounts.get(a); if (x) x.lastSeen = now; }
  async touchOwner(h, now) { for (const p of this.posts.values()) if (p.ownerHash === h && !p.acct) p.ownerSeen = now; }
  async purgeInactive(cutoff) {
    let n = 0; const dead = new Set();
    for (const a of this.accounts.values()) if ((a.lastSeen || a.createdAt || 0) < cutoff) dead.add(a._id);
    for (const p of [...this.posts.values()]) {
      const old = p.acct ? dead.has(p.acct) : ((p.ownerSeen || p.createdAt || 0) < cutoff);
      if (!old || p.kind === "short") continue;          // v50.3: short link apne hisaab se (SHORT_IDLE_DAYS, aakhri visit se) hat-te hain
      if (p.acct) { const a = this.accounts.get(p.acct); if (a) a.archViews = (a.archViews || 0) + (p.views || 0); }
      this.posts.delete(p._id); n++;
      for (const k of [...this.sessions.keys()]) if (k.startsWith(p._id + ":")) this.sessions.delete(k);
      this.reports.delete(p._id);
      if (this.uviews) for (const k of [...this.uviews.keys()]) if (k.startsWith(p._id + ":")) this.uviews.delete(k);
    }
    return { posts: n };
  }
  async refInfo(acct) {
    const kids = [...this.accounts.values()].filter((a) => a.refBy === acct);
    let views = 0, sviews = 0; for (const k of kids) { views += await this.viewsByAcct(k._id); sviews += await this.sviewsByAcct(k._id); }
    return { count: kids.length, views, sviews, list: kids.slice(0, 50).map((k) => ({ name: k.name || "Creator", at: k.createdAt })) };
  }
  async createWithdrawal(doc) { this.wd.set(doc._id, { ...doc }); return { ...doc }; }
  async listWithdrawals(acct) { return [...this.wd.values()].filter((w) => w.acct === acct).sort((a, b) => b.at - a.at); }
  // v50.4: advertiser — users ke apne ads (visitor page par)
  async createAd(d) { this.uads.set(d._id, { ...d }); return d; }
  async getAd(id) { const d = this.uads.get(id); return d ? { ...d } : null; }
  async listAdsByAcct(acct) { return [...this.uads.values()].filter((d) => d.acct === acct).sort((a, b) => b.at - a.at).slice(0, 100).map((d) => ({ ...d })); }
  async listAds(status) { return [...this.uads.values()].filter((d) => !status || d.status === status).sort((a, b) => b.at - a.at).slice(0, 200).map((d) => ({ ...d })); }
  async updateAd(id, set) { const d = this.uads.get(id); if (!d) return false; Object.assign(d, set); return true; }
  async activeAds() { return [...this.uads.values()].filter((d) => d.status === "active").map((d) => ({ ...d })); }
  async incAd(id, v, c, usd) { const d = this.uads.get(id); if (!d) return null; d.views = (d.views || 0) + v; d.clicks = (d.clicks || 0) + c; d.spent = Math.round(((d.spent || 0) + usd) * 1e6) / 1e6; return { ...d }; }
  async adHeld(acct) { let n = 0; for (const d of this.uads.values()) if (d.acct === acct && d.paid !== false) n += d.status === "rejected" ? 0 : (d.status === "stopped" || d.status === "done") ? (d.spent || 0) : (d.budget || 0); return n; }
  async sumWithdrawals(acct) {
    const out = { paid: 0, pending: 0, done: 0 };
    for (const w of this.wd.values()) if (w.acct === acct) { if (PAID.includes(w.status)) out.paid += w.usd; if (w.status === "pending" || w.status === "approved") out.pending += w.usd; if (w.status === "complete") out.done += w.usd; }
    return out;
  }
  async adminWithdrawals(status) { return [...this.wd.values()].filter((w) => !status || w.status === status).sort((a, b) => b.at - a.at).slice(0, 200); }
  async setWithdrawal(id, set) { const w = this.wd.get(id); if (!w) return false; Object.assign(w, set); return true; }
  // v49: ek phone (device id) = ek free withdraw; doosre account ka ₹40 unlock
  async addDev(acct, dev) { const a = this.accounts.get(acct); if (!a) return; a.devs = a.devs || []; if (!a.devs.includes(dev)) a.devs.push(dev); }
  async acctsWithDevs(devs, not) { return [...this.accounts.values()].filter((a) => a._id !== not && (a.devs || []).some((d) => devs.includes(d))).map((a) => a._id); }
  async firstWithdrawal(accts) { return [...this.wd.values()].filter((w) => accts.includes(w.acct) && PAID.includes(w.status)).sort((a, b) => a.at - b.at)[0] || null; }
  async createUnlock(doc) { this.ul = this.ul || new Map(); for (const u of this.ul.values()) if (u.utr === doc.utr) { const e = new Error("dup"); e.code = 11000; throw e; } this.ul.set(doc._id, { ...doc }); return doc; }
  async lastUnlock(acct) { return [...(this.ul || new Map()).values()].filter((u) => u.acct === acct).sort((a, b) => b.at - a.at)[0] || null; }
  async countUnlocksSince(acct, since) { return [...(this.ul || new Map()).values()].filter((u) => u.acct === acct && u.at >= since).length; }
  async adminUnlocks(status) { return [...(this.ul || new Map()).values()].filter((u) => !status || u.status === status).sort((a, b) => b.at - a.at).slice(0, 200); }
  async setUnlock(id, from, set) { const u = (this.ul || new Map()).get(id); if (!u || u.status !== from) return null; const old = { ...u }; Object.assign(u, set); return old; }
  async publicStats() {
    let views = 0, links = 0; for (const p of this.posts.values()) { views += p.views || 0; if (p.kind === "short") links++; }
    return { views, posts: this.posts.size, links, creators: this.accounts.size };
  }
}

class MongoStore {
  col(name) { this._cols = this._cols || {}; return this._cols[name] || (this._cols[name] = new MongoCol(this.db.collection(name))); }
  async allAccounts(f, o) { return this.accounts.find(f || {}, { projection: { pw: 0 } }).skip(o && o.skip || 0).limit(Math.min(o && o.limit || 100, 1000)).toArray(); }
  async countAccounts(f) { return this.accounts.countDocuments(f || {}); }
  // v52: 1 lakh users — ek-ek karke padho (sab memory me ek saath nahi)
  async eachAccount(f, fn, fields) { const cur = this.accounts.find(f || {}, { projection: fields || { pw: 0 } }).batchSize(500); for await (const a of cur) await fn(a); }
  async recentAccounts(n) { return this.accounts.find({}, { projection: { pw: 0 } }).sort({ createdAt: -1 }).limit(Math.min(n, 100)).toArray(); }
  async countLinks(a) { let n = 0; for (const c of this.PS) n += await c.countDocuments({ acct: a, kind: "short" }); return n; }
  constructor(uri, dbName, uri2) { this.uri = uri; this.dbName = dbName; this.uri2 = uri2 || ""; this.kind = "mongo"; }
  async init() {
    const { MongoClient } = require("mongodb");
    this.client = new MongoClient(this.uri, { serverSelectionTimeoutMS: 15000, maxPoolSize: 20, minPoolSize: 4 });   // v65: 4 connection hamesha khule (naya connection banne me der lagti thi)
    await this.client.connect();
    const db = this.client.db(this.dbName);
    this.db = db;
    this.posts = db.collection("posts"); this.sessions = db.collection("sessions"); this.reports = db.collection("reports"); this.uads = db.collection("user_ads");
    this.accounts = db.collection("accounts"); this.daily = db.collection("daily"); this.wd = db.collection("withdrawals");
    await this.posts.createIndex({ ownerHash: 1, createdAt: -1 });
    await this.posts.createIndex({ acct: 1, createdAt: -1 });
    await this.posts.createIndex({ createdAt: -1 });
    await this.sessions.createIndex({ ipHash: 1, countedAt: 1 });
    await this.sessions.createIndex({ viewId: 1, ipHash: 1 });
    await this.sessions.createIndex({ startedAtDate: 1 }, { expireAfterSeconds: 45 * 86400 });
    await this.reports.createIndex({ viewId: 1, ipHash: 1 }, { unique: true });
    await this.accounts.createIndex({ email: 1 }, { unique: true });
    await this.accounts.createIndex({ refBy: 1 });
    await this.accounts.createIndex({ createdAt: -1 });                 // v52: naye users (admin)
    await this.daily.createIndex({ acct: 1, day: 1 });
    await this.wd.createIndex({ acct: 1, at: -1 });
    await this.wd.createIndex({ status: 1, at: -1 });
    this.ul = db.collection("unlocks");                   // v49: ₹40 withdraw unlock (UTR) requests
    await this.accounts.createIndex({ devs: 1 });
    await this.ul.createIndex({ utr: 1 }, { unique: true });
    await this.ul.createIndex({ acct: 1, at: -1 });
    await this.ul.createIndex({ status: 1, at: -1 });
    // v50: shortener · v50.1: doosra free MongoDB (MONGODB_URI_2) ho to naye short links wahan (paise ka data pehle wale me hi)
    this.archives = db.collection("archives");
    await this.archives.createIndex({ at: -1 });
    this.dbs = [db]; this.PS = [this.posts];
    if (this.uri2) {
      this.client2 = new MongoClient(this.uri2, { serverSelectionTimeoutMS: 15000, maxPoolSize: 20, minPoolSize: 2 });
      await this.client2.connect(); const db2 = this.client2.db(this.dbName); this.dbs.push(db2); this.PS.push(db2.collection("posts"));
      await this.PS[1].createIndex({ acct: 1, createdAt: -1 });
    }
    await this.posts.createIndex({ acct: 1, kind: 1 });
    this.posts.dropIndex("acct_1_link_1").catch(() => {});
    for (const c of this.PS) {
      await c.createIndex({ acct: 1, lh: 1 }, { partialFilterExpression: { kind: "short" } });     // url ka chhota hash (lamba url index me nahi)
      await c.createIndex({ kind: 1, list: 1, createdAt: -1 });
      await c.createIndex({ kind: 1, lastHit: 1 });
      await c.createIndex({ expAt: 1 }, { expireAfterSeconds: 0 });          // v50.4: bina login link apne aap hat-ta hai
      await c.createIndex({ reports: -1 }, { partialFilterExpression: { reports: { $gt: 0 } } });
    }
    await this.accounts.createIndex({ apiKey: 1 }, { unique: true, partialFilterExpression: { apiKey: { $type: "string" } } });
    await this.accounts.createIndex({ apiKeyH: 1 }, { unique: true, partialFilterExpression: { apiKeyH: { $type: "string" } } });   // v51: hashed API key
    await this.accounts.createIndex({ tg: 1 }, { unique: true, partialFilterExpression: { tg: { $type: "number" } } });   // v50.3: ASB Links bot
    await this.accounts.createIndex({ mainUid: 1 }, { unique: true, partialFilterExpression: { mainUid: { $type: "number" } } });   // v53: Mini App / main website user
    await this.uads.createIndex({ acct: 1, at: -1 }); await this.uads.createIndex({ status: 1, at: -1 });   // v50.4: advertiser
    this.uviews = db.collection("user_views");
    await this.uviews.createIndex({ uid: 1, at: -1 });
    await this.uviews.createIndex({ viewId: 1 });
    // v15: purane accounts / links ko pehli baar poore 21 din milte hain (lastSeen pehle nahi tha)
    const now = Date.now();
    await this.accounts.updateMany({ lastSeen: { $exists: false } }, { $set: { lastSeen: now } });
    await this.posts.updateMany({ acct: { $in: [null, ""] }, ownerSeen: { $exists: false } }, { $set: { ownerSeen: now } });
  }
  async createPost(p) { await (p.kind === "short" ? this.PS[this.PS.length - 1] : this.posts).insertOne(p); }
  async getPost(id, withImage = false) {
    // v65: dono database ek saath poochho (pehle ek ke baad ek)
    const r = await Promise.all(this.PS.map((c) => c.findOne({ _id: id }, withImage ? {} : { projection: { image: 0 } })));
    for (let i = 0; i < r.length; i++) { const d = r[i]; if (d) { if (i) Object.defineProperty(d, "_db", { value: i }); return d; } }
    return null;
  }
  async _all(fn) { const out = []; for (const c of this.PS) out.push(...await fn(c)); return out; }
  async listByOwner(h) {
    return this.posts.find({ ownerHash: h }, { projection: { image: 0, text: 0 } }).sort({ createdAt: -1 }).limit(200).toArray();
  }
  async listByAcct(a) {
    return (await this._all((c) => c.find({ acct: a }, { projection: { image: 0, text: 0 } }).sort({ createdAt: -1 }).limit(300).toArray())).sort((x, y) => y.createdAt - x.createdAt).slice(0, 300);
  }
  async claimOwner(h, a) { const r = await this.posts.updateMany({ ownerHash: h, acct: { $in: [null, ""] } }, { $set: { acct: a } }); return r.modifiedCount; }
  async deleteOwned(id, h) { const r = await this.posts.deleteOne({ _id: id, ownerHash: h }); return r.deletedCount === 1; }
  async deleteByAcct(id, a) {      // v50: delete karne par bhi kamai account me bachi rahe
    for (const c of this.PS) {
      const p = await c.findOneAndDelete({ _id: id, acct: a }, { projection: { views: 1, kind: 1 } }); const d = p && p.value !== undefined ? p.value : p;
      if (!d) continue; if (d.views && d.kind !== "short") await this.accounts.updateOne({ _id: a }, { $inc: { archViews: d.views } }); return true;   // short ki kamai account.sv me pehle se
    }
    return false;
  }
  async setShort(id, set, unset) { const u = {}; if (set && Object.keys(set).length) u.$set = set; if (unset && unset.length) u.$unset = Object.fromEntries(unset.map((k) => [k, ""])); if (!u.$set && !u.$unset) return true; for (const c of this.PS) { const r = await c.updateOne({ _id: id }, u); if (r.matchedCount === 1) return true; } return false; }
  async delShort(id) { for (const c of this.PS) { const r = await c.deleteOne({ _id: id, kind: "short" }); if (r.deletedCount) return true; } return false; }
  async setHidden(id, hidden) { for (const c of this.PS) { const r = await c.updateOne({ _id: id }, { $set: { hidden: !!hidden } }); if (r.matchedCount === 1) return true; } return false; }
  async incViews(id) { await this.posts.updateOne({ _id: id }, { $inc: { views: 1 } }); }
  async getSession(key) { return this.sessions.findOne({ _id: key }); }
  async createSession(doc) {
    await this.sessions.updateOne({ _id: doc._id }, { $setOnInsert: { ...doc, startedAtDate: new Date(doc.startedAt) } }, { upsert: true });
    return this.sessions.findOne({ _id: doc._id });
  }
  async creditActive(key, expectLast, add, now) {
    const r = await this.sessions.updateOne({ _id: key, lastBeat: expectLast }, { $inc: { active: add }, $set: { lastBeat: now } });
    return r.modifiedCount === 1;
  }
  async touchBeat(key, now) { await this.sessions.updateOne({ _id: key }, { $set: { lastBeat: now } }); }
  async markVerified(key, now) { const r = await this.sessions.updateOne({ _id: key, verifiedAt: null }, { $set: { verifiedAt: now } }); return r.modifiedCount === 1; }
  async markCounted(key, now) { const r = await this.sessions.updateOne({ _id: key, counted: false }, { $set: { counted: true, countedAt: now } }); return r.modifiedCount === 1; }
  async markUserView(viewId, uid, now) { try { await this.uviews.insertOne({ _id: viewId + ":" + uid, viewId, uid, at: now }); return true; } catch (e) { if (e && e.code === 11000) return false; throw e; } }
  async countUserSince(uid, since) { return this.uviews.countDocuments({ uid, at: { $gte: since } }); }
  async countIpSince(ipHash, since) { return this.sessions.countDocuments({ ipHash, counted: true, countedAt: { $gte: since } }); }
  async ipCountedForPost(ipHash, viewId, since) { return !!(await this.sessions.findOne({ viewId, ipHash, counted: true, countedAt: { $gte: since } }, { projection: { _id: 1 } })); }
  async addReport(viewId, ipHash, reason) {
    try { await this.reports.insertOne({ viewId, ipHash, reason: String(reason || "").slice(0, 200), at: new Date() }); } catch (e) { /* duplicate report from same IP */ }
    return this.reports.countDocuments({ viewId });
  }
  // ---- accounts
  async createAccount(doc) { await this.accounts.insertOne(doc); return doc; }
  async getAccount(id) { return this.accounts.findOne({ _id: id }); }
  async getAccountByEmail(email) { return this.accounts.findOne({ email }); }
  async updateAccount(id, set) { const r = await this.accounts.updateOne({ _id: id }, { $set: set }); return r.matchedCount === 1; }
  async incDaily(acct, day) { await this.daily.updateOne({ _id: acct + ":" + day }, { $inc: { views: 1 }, $setOnInsert: { acct, day } }, { upsert: true }); }
  async dailyRange(acct, from, to) { return this.daily.find({ acct, day: { $gte: from, $lte: to } }).sort({ day: 1 }).toArray(); }
  async viewsByAcct(acct) {      // sirf purani posts (kind nahi) — short links ki ginti account.sv me
    const r = await this.posts.aggregate([{ $match: { acct, kind: null } }, { $group: { _id: null, v: { $sum: "$views" } } }]).toArray();
    const a = await this.accounts.findOne({ _id: acct }, { projection: { archViews: 1 } });
    return (r.length ? r[0].v || 0 : 0) + ((a && a.archViews) || 0);
  }
  async sviewsByAcct(acct) { const a = await this.accounts.findOne({ _id: acct }, { projection: { sv: 1, archSViews: 1 } }); return ((a && a.sv) || 0) + ((a && a.archSViews) || 0); }
  async findShortByUrl(acct, url, lh) { const r = await Promise.all(this.PS.map((c) => c.findOne({ acct, lh, kind: "short" }, { projection: { image: 0, text: 0 } }))); for (const d of r) if (d && d.link === url) return d; return null; }
  async countShortSince(acct, since) { const r = await Promise.all(this.PS.map((c) => c.countDocuments({ acct, kind: "short", createdAt: { $gte: since } }))); return r.reduce((x, y) => x + y, 0); }
  async flushShort(hits, daily) {
    const ops = this.PS.map(() => []), acc = {};
    for (const [id, x] of hits) {
      ops[Math.min(x.db || 0, this.PS.length - 1)].push({ updateOne: { filter: { _id: id }, update: { $inc: { views: x.views, clicks: x.clicks, sus: x.sus || 0 }, ...(x.last ? { $max: { lastHit: x.last } } : {}) } } });
      if (x.acct && x.views) acc[x.acct] = (acc[x.acct] || 0) + x.views;
    }
    for (let i = 0; i < ops.length; i++) if (ops[i].length) await this.PS[i].bulkWrite(ops[i], { ordered: false });
    const aops = Object.keys(acc).map((a) => ({ updateOne: { filter: { _id: a }, update: { $inc: { sv: acc[a] } } } }));
    if (aops.length) await this.accounts.bulkWrite(aops, { ordered: false });
    const dops = []; for (const [k, n] of daily) { const i = k.indexOf(":"); dops.push({ updateOne: { filter: { _id: k }, update: { $inc: { sv: n }, $setOnInsert: { acct: k.slice(0, i), day: k.slice(i + 1) } }, upsert: true } }); }
    if (dops.length) await this.daily.bulkWrite(dops, { ordered: false });
  }
  async feedLinks(before, limit) {
    return (await this._all((c) => c.find({ kind: "short", list: true, hidden: { $ne: true }, createdAt: { $lt: before } }, { projection: { _id: 1, title: 1, acct: 1, clicks: 1, views: 1, createdAt: 1 } })
      .sort({ createdAt: -1 }).limit(limit).toArray())).sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  }
  async getAccountByApiKey(h, raw) { return (h && await this.accounts.findOne({ apiKeyH: h })) || (raw ? this.accounts.findOne({ apiKey: raw }) : null); }
  async getAccountByTg(id) { return this.accounts.findOne({ tg: id }); }
  async getAccountByMain(id) { return this.accounts.findOne({ mainUid: id }); }
  async setReports(id, n) { for (const c of this.PS) { const r = await c.updateOne({ _id: id }, { $set: { reports: n } }); if (r.matchedCount) return; } }
  async adminReported() { return (await this._all((c) => c.find({ reports: { $gt: 0 } }, { projection: { image: 0 } }).sort({ reports: -1 }).limit(200).toArray())).sort((a, b) => b.reports - a.reports).slice(0, 200); }
  async purgeIdleShort(cutoff, limit = 5000) {      // jo link SHORT_IDLE_DAYS tak kisi ne nahi khola (kamai account.sv me bachi)
    let n = 0;
    for (const c of this.PS) {
      const rows = await c.find({ kind: "short", $or: [{ lastHit: { $lt: cutoff } }, { lastHit: { $exists: false }, createdAt: { $lt: cutoff } }] }, { projection: { _id: 1 } }).limit(limit).toArray();
      if (!rows.length) continue; const ids = rows.map((p) => p._id); await c.deleteMany({ _id: { $in: ids } }); await this._wipe(ids); n += ids.length;
    }
    return n;
  }
  // ---- v50.1: DB ka size + Telegram archive
  async dbSizes() {
    const out = [];
    for (let i = 0; i < this.dbs.length; i++) { try { const st = await this.dbs[i].command({ dbStats: 1, scale: 1 }); out.push({ i, mb: ((st.dataSize || 0) + (st.indexSize || 0)) / 1048576 }); } catch (e) { out.push({ i, mb: -1, err: String(e && e.message || e) }); } }
    return out;
  }
  async archiveCandidates(i, limit, idleBefore) {
    return this.PS[i].find({ kind: "short", $or: [{ lastHit: { $lt: idleBefore } }, { lastHit: { $exists: false }, createdAt: { $lt: idleBefore } }] }, { projection: { image: 0 } })
      .sort({ lastHit: 1, createdAt: 1 }).limit(limit).toArray();
  }
  async deleteArchived(i, ids) { for (let k = 0; k < ids.length; k += 1000) { const part = ids.slice(k, k + 1000); await this.PS[i].deleteMany({ _id: { $in: part }, kind: "short" }); await this._wipe(part); } }
  async saveArchive(rec) { await this.archives.insertOne(rec); }
  async listArchives() { return this.archives.find({}).sort({ at: -1 }).limit(500).toArray(); }
  async restoreShort(doc) { try { await this.PS[this.PS.length - 1].insertOne(doc); return true; } catch (e) { if (e && e.code === 11000) return false; throw e; } }
  async feed(before, limit) {
    return this.posts.find({ hidden: { $ne: true }, createdAt: { $lt: before } }, { projection: { image: 0, text: 0, ownerHash: 0, creatorIpHash: 0 } })
      .sort({ createdAt: -1 }).limit(limit).toArray();
  }
  async accountNames(ids) {
    if (!ids.length) return {};
    const rows = await this.accounts.find({ _id: { $in: ids } }, { projection: { name: 1 } }).toArray(); const o = {};
    for (const a of rows) o[a._id] = a.name || ""; return o;
  }
  async touchAcct(a, now) { await this.accounts.updateOne({ _id: a }, { $set: { lastSeen: now } }); }
  async touchOwner(h, now) { await this.posts.updateMany({ ownerHash: h, acct: { $in: [null, ""] } }, { $set: { ownerSeen: now } }); }
  async _wipe(ids) {
    if (!ids.length) return;
    await this.sessions.deleteMany({ viewId: { $in: ids } }); await this.reports.deleteMany({ viewId: { $in: ids } }); await this.uviews.deleteMany({ viewId: { $in: ids } });
  }
  async purgeInactive(cutoff, limit = 300) {
    let n = 0;
    const withPosts = await this.posts.distinct("acct", { acct: { $nin: [null, ""] }, kind: { $ne: "short" } });
    const old = { $or: [{ lastSeen: { $lt: cutoff } }, { lastSeen: { $exists: false }, createdAt: { $lt: cutoff } }] };
    const accts = withPosts.length ? await this.accounts.find({ _id: { $in: withPosts }, ...old }, { projection: { _id: 1 } }).limit(limit).toArray() : [];
    for (const a of accts) {
      for (const c of this.PS) {
        const ps = await c.find({ acct: a._id, kind: { $ne: "short" } }, { projection: { _id: 1, views: 1, kind: 1 } }).limit(20000).toArray();
        if (!ps.length) continue;
        const ids = ps.map((p) => p._id), v = ps.reduce((x, p) => x + (p.kind === "short" ? 0 : p.views || 0), 0);
        if (v) await this.accounts.updateOne({ _id: a._id }, { $inc: { archViews: v } });
        await c.deleteMany({ _id: { $in: ids }, acct: a._id, kind: { $ne: "short" } }); await this._wipe(ids); n += ids.length;
      }
    }
    const anon = await this.posts.find({ acct: { $in: [null, ""] }, $or: [{ ownerSeen: { $lt: cutoff } }, { ownerSeen: { $exists: false }, createdAt: { $lt: cutoff } }] },
      { projection: { _id: 1 } }).limit(2000).toArray();
    if (anon.length) { const ids = anon.map((p) => p._id); await this.posts.deleteMany({ _id: { $in: ids } }); await this._wipe(ids); n += ids.length; }
    return { posts: n };
  }
  async refInfo(acct) {
    const kids = await this.accounts.find({ refBy: acct }, { projection: { name: 1, createdAt: 1, archViews: 1, archSViews: 1, sv: 1 } }).sort({ createdAt: -1 }).limit(500).toArray();
    let views = kids.reduce((x, k) => x + (k.archViews || 0), 0), sviews = kids.reduce((x, k) => x + (k.archSViews || 0) + (k.sv || 0), 0);
    if (kids.length) {
      const r = await this.posts.aggregate([{ $match: { acct: { $in: kids.map((k) => k._id) }, kind: null } }, { $group: { _id: null, v: { $sum: "$views" } } }]).toArray();
      views += r.length ? r[0].v || 0 : 0;
    }
    return { count: kids.length, views, sviews, list: kids.slice(0, 50).map((k) => ({ name: k.name || "Creator", at: k.createdAt })) };
  }
  async createWithdrawal(doc) { await this.wd.insertOne(doc); return doc; }
  async listWithdrawals(acct) { return this.wd.find({ acct }).sort({ at: -1 }).limit(100).toArray(); }
  async createAd(d) { await this.uads.insertOne(d); return d; }
  async getAd(id) { return this.uads.findOne({ _id: id }); }
  async listAdsByAcct(acct) { return this.uads.find({ acct }).sort({ at: -1 }).limit(100).toArray(); }
  async listAds(status) { return this.uads.find(status ? { status } : {}).sort({ at: -1 }).limit(200).toArray(); }
  async updateAd(id, set) { const r = await this.uads.updateOne({ _id: id }, { $set: set }); return r.matchedCount === 1; }
  async activeAds() { return this.uads.find({ status: "active" }).limit(500).toArray(); }
  async incAd(id, v, c, usd) { return this.uads.findOneAndUpdate({ _id: id }, { $inc: { views: v, clicks: c, spent: usd } }, { returnDocument: "after" }); }
  async adHeld(acct) {
    const rows = await this.uads.find({ acct, paid: { $ne: false } }, { projection: { status: 1, spent: 1, budget: 1 } }).toArray();
    return rows.reduce((n, d) => n + (d.status === "rejected" ? 0 : (d.status === "stopped" || d.status === "done") ? (d.spent || 0) : (d.budget || 0)), 0);
  }
  async sumWithdrawals(acct) {
    const rows = await this.wd.aggregate([{ $match: { acct } }, { $group: { _id: "$status", u: { $sum: "$usd" } } }]).toArray();
    const out = { paid: 0, pending: 0, done: 0 };
    for (const r of rows) { if (PAID.includes(r._id)) out.paid += r.u; if (r._id === "pending" || r._id === "approved") out.pending += r.u; if (r._id === "complete") out.done += r.u; }
    return out;
  }
  async adminWithdrawals(status) { return this.wd.find(status ? { status } : {}).sort({ at: -1 }).limit(200).toArray(); }
  async setWithdrawal(id, set) { const r = await this.wd.updateOne({ _id: id }, { $set: set }); return r.matchedCount === 1; }
  async addDev(acct, dev) { await this.accounts.updateOne({ _id: acct }, { $addToSet: { devs: dev } }); }
  async acctsWithDevs(devs, not) { return (await this.accounts.find({ devs: { $in: devs }, _id: { $ne: not } }, { projection: { _id: 1 } }).limit(50).toArray()).map((a) => a._id); }
  async firstWithdrawal(accts) { return this.wd.find({ acct: { $in: accts }, status: { $in: PAID } }).sort({ at: 1 }).limit(1).next(); }
  async createUnlock(doc) { await this.ul.insertOne(doc); return doc; }
  async lastUnlock(acct) { return this.ul.find({ acct }).sort({ at: -1 }).limit(1).next(); }
  async countUnlocksSince(acct, since) { return this.ul.countDocuments({ acct, at: { $gte: since } }); }
  async adminUnlocks(status) { return this.ul.find(status ? { status } : {}).sort({ at: -1 }).limit(200).toArray(); }
  async setUnlock(id, from, set) { const r = await this.ul.findOneAndUpdate({ _id: id, status: from }, { $set: set }); return r && r.value !== undefined ? r.value : r; }
  async publicStats() {                          // v52: 2 minute cache (landing har visit par DB na chhede)
    if (this._ps && Date.now() - this._ps.at < 120e3) return this._ps.v;
    const v = await this._publicStats(); this._ps = { at: Date.now(), v }; return v;
  }
  async _publicStats() {
    // v50.1: poore DB ka scan nahi (1 lakh+ links par bhaari) — accounts ki ginti se
    const r = await this.accounts.aggregate([{ $group: { _id: null, s: { $sum: { $add: [{ $ifNull: ["$sv", 0] }, { $ifNull: ["$archViews", 0] }] } }, n: { $sum: 1 } } }]).toArray();
    let links = 0; for (const c of this.PS) links += await c.estimatedDocumentCount();
    return { views: r.length ? r[0].s || 0 : 0, posts: links, links, creators: r.length ? r[0].n || 0 : 0 };
  }
}

function createStore(cfg) {
  return cfg.MONGODB_URI ? new MongoStore(cfg.MONGODB_URI, cfg.MONGODB_DB, cfg.MONGODB_URI_2) : new MemoryStore();
}
module.exports = { createStore, MemoryStore, MongoStore, DAY, PAID, matchOne };
