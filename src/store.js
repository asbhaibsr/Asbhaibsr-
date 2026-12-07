"use strict";
/* Two stores with the same async API:
   - MongoStore  (production, MONGODB_URI set)
   - MemoryStore (local dev / tests; data is lost on restart)
   posts:    { _id, ownerHash, title, text, image:{mime,data}|null, createdAt, views, hidden, creatorIpHash, reports }
   sessions: { _id:"<viewId>:<vid>", viewId, vid, ipHash, startedAt, lastBeat, active, verifiedAt, counted, countedAt }          */

const DAY = 86400000;

class MemoryStore {
  constructor() { this.posts = new Map(); this.sessions = new Map(); this.reports = new Map(); this.kind = "memory"; }
  async init() {}
  async createPost(p) { this.posts.set(p._id, { ...p }); }
  async getPost(id, withImage = false) {
    const p = this.posts.get(id); if (!p) return null;
    const c = { ...p }; if (!withImage) delete c.image; return c;
  }
  async listByOwner(h) {
    return [...this.posts.values()].filter((p) => p.ownerHash === h).sort((a, b) => b.createdAt - a.createdAt)
      .map((p) => { const c = { ...p }; delete c.image; c.hasImage = !!p.image; return c; });
  }
  async deleteOwned(id, h) { const p = this.posts.get(id); if (!p || p.ownerHash !== h) return false; this.posts.delete(id); return true; }
  async setHidden(id, hidden) { const p = this.posts.get(id); if (!p) return false; p.hidden = !!hidden; return true; }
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
  async countIpSince(ipHash, since) { let n = 0; for (const s of this.sessions.values()) if (s.counted && s.ipHash === ipHash && s.countedAt >= since) n++; return n; }
  async ipCountedForPost(ipHash, viewId, since) { for (const s of this.sessions.values()) if (s.counted && s.viewId === viewId && s.ipHash === ipHash && s.countedAt >= since) return true; return false; }
  async addReport(viewId, ipHash, reason) {
    const k = viewId; const m = this.reports.get(k) || new Map(); m.set(ipHash, String(reason || "").slice(0, 200)); this.reports.set(k, m); return m.size;
  }
}

class MongoStore {
  constructor(uri, dbName) { this.uri = uri; this.dbName = dbName; this.kind = "mongo"; }
  async init() {
    const { MongoClient } = require("mongodb");
    this.client = new MongoClient(this.uri, { serverSelectionTimeoutMS: 15000, maxPoolSize: 10 });
    await this.client.connect();
    const db = this.client.db(this.dbName);
    this.posts = db.collection("posts"); this.sessions = db.collection("sessions"); this.reports = db.collection("reports");
    await this.posts.createIndex({ ownerHash: 1, createdAt: -1 });
    await this.sessions.createIndex({ ipHash: 1, countedAt: 1 });
    await this.sessions.createIndex({ viewId: 1, ipHash: 1 });
    await this.sessions.createIndex({ startedAtDate: 1 }, { expireAfterSeconds: 45 * 86400 });
    await this.reports.createIndex({ viewId: 1, ipHash: 1 }, { unique: true });
  }
  async createPost(p) { await this.posts.insertOne(p); }
  async getPost(id, withImage = false) { return this.posts.findOne({ _id: id }, withImage ? {} : { projection: { image: 0 } }); }
  async listByOwner(h) {
    const rows = await this.posts.find({ ownerHash: h }, { projection: { image: 0, text: 0 } }).sort({ createdAt: -1 }).limit(200).toArray();
    return rows;
  }
  async deleteOwned(id, h) { const r = await this.posts.deleteOne({ _id: id, ownerHash: h }); return r.deletedCount === 1; }
  async setHidden(id, hidden) { const r = await this.posts.updateOne({ _id: id }, { $set: { hidden: !!hidden } }); return r.matchedCount === 1; }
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
  async countIpSince(ipHash, since) { return this.sessions.countDocuments({ ipHash, counted: true, countedAt: { $gte: since } }); }
  async ipCountedForPost(ipHash, viewId, since) { return !!(await this.sessions.findOne({ viewId, ipHash, counted: true, countedAt: { $gte: since } }, { projection: { _id: 1 } })); }
  async addReport(viewId, ipHash, reason) {
    try { await this.reports.insertOne({ viewId, ipHash, reason: String(reason || "").slice(0, 200), at: new Date() }); } catch (e) { /* duplicate report from same IP */ }
    return this.reports.countDocuments({ viewId });
  }
}

function createStore(cfg) {
  return cfg.MONGODB_URI ? new MongoStore(cfg.MONGODB_URI, cfg.MONGODB_DB) : new MemoryStore();
}
module.exports = { createStore, MemoryStore, MongoStore, DAY };
