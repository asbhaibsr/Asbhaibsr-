"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
/* v50.1 · 📦 MongoDB bharne se pehle purane short links Telegram log channel me (file) — DB kabhi full na ho.
   - Har 30 min DB ka size dekho. ARCHIVE_AT_MB (400 MB) se upar: sabse kam khule (purane) links ki .jsonl.gz file
     Telegram channel me bhejo -> file pahunch gayi to hi DB se hatao. Kamai account me pehle se (account.sv) — kuch nahi kat-ta.
   - Har file ke saath chhota "bloom filter" DB me: koi purana link khole to pata chal jata hai kis file me hai ->
     file Telegram se wapas laao -> link DB me wapas -> visitor ka link khul jata hai (pehli baar 1-3 sec zyada).
   - Paise ka data (accounts, withdrawals, unlocks, daily) KABHI archive nahi hota. */
const crypto = require("crypto");
const zlib = require("zlib");
const { newId } = require("./security");

const MB = 1048576;
function bloomNew(n) { const m = Math.max(4096, Math.ceil(-(n * Math.log(0.01)) / (Math.LN2 * Math.LN2))); return { m, k: 7, b: Buffer.alloc(Math.ceil(m / 8)) }; }
function bIdx(code, m, k) { const h = crypto.createHash("sha256").update(String(code)).digest(); const a = h.readUInt32BE(0), b = (h.readUInt32BE(4) | 1) >>> 0; const o = []; for (let i = 0; i < k; i++) o.push((a + i * b) % m); return o; }
function bloomAdd(bl, code) { for (const i of bIdx(code, bl.m, bl.k)) bl.b[i >> 3] |= 1 << (i & 7); }
function bloomHas(bl, code) { for (const i of bIdx(code, bl.m, bl.k)) if (!(bl.b[i >> 3] & (1 << (i & 7)))) return false; return true; }
const KEEP = ["_id", "kind", "acct", "title", "link", "lh", "createdAt", "views", "clicks", "sus", "lastHit", "via", "list", "hidden", "reports", "creatorIpHash"];

function create(store, cfg) {
  const TG = cfg.TG_BOT_TOKEN && cfg.TG_LOG_CHANNEL ? { token: cfg.TG_BOT_TOKEN, chat: cfg.TG_LOG_CHANNEL } : null;
  const send = cfg.TG_SEND || (TG && (async (buf, name, caption) => {        // Telegram sendDocument (test me cfg.TG_SEND badal deta hai)
    const fd = new FormData(); fd.append("chat_id", TG.chat); fd.append("caption", caption.slice(0, 1000));
    fd.append("document", new Blob([buf], { type: "application/gzip" }), name);
    const r = await fetch(`https://api.telegram.org/bot${TG.token}/sendDocument`, { method: "POST", body: fd });
    const j = await r.json().catch(() => ({}));
    if (!j.ok || !j.result || !j.result.document) throw new Error("telegram: " + (j.description || r.status));
    return { file_id: j.result.document.file_id, msg_id: j.result.message_id };
  }));
  const fetchFile = cfg.TG_FETCH || (TG && (async (fileId) => {
    const r = await fetch(`https://api.telegram.org/bot${TG.token}/getFile?file_id=${encodeURIComponent(fileId)}`); const j = await r.json();
    if (!j.ok) throw new Error("getFile: " + (j.description || ""));
    const f = await fetch(`https://api.telegram.org/file/bot${TG.token}/${j.result.file_path}`); return Buffer.from(await f.arrayBuffer());
  }));
  const st = { sizes: [], at: 0, last: null, busy: false, err: "" };

  async function sizes() { try { st.sizes = await store.dbSizes(); st.at = Date.now(); } catch (e) { st.err = String(e.message || e); } return st.sizes; }
  // naye link ke liye jagah nahi (har DB HARD se upar) — tab bhi purane link chalte rehte hain
  const full = () => st.sizes.length > 0 && st.sizes.every((x) => x.mb >= cfg.ARCHIVE_HARD_MB);

  async function runOnce() {
    if (st.busy || typeof store.dbSizes !== "function") return st;
    st.busy = true;
    try {
      for (const x of await sizes()) {
        let mb = x.mb, rounds = 0;
        while (mb >= cfg.ARCHIVE_AT_MB && rounds++ < 6) {
          if (!send) { st.err = "DB " + (x.i + 1) + " " + Math.round(mb) + " MB — TG_BOT_TOKEN / TG_LOG_CHANNEL nahi, archive band"; console.warn("[archive] " + st.err); break; }
          const docs = await store.archiveCandidates(x.i, cfg.ARCHIVE_BATCH, Date.now() - cfg.ARCHIVE_IDLE_DAYS * 86400000);
          if (!docs.length) { st.err = "DB " + (x.i + 1) + " bhara hai par purane (" + cfg.ARCHIVE_IDLE_DAYS + " din se band) link nahi"; break; }
          const lines = docs.map((d) => { const o = {}; KEEP.forEach((k) => { if (d[k] !== undefined && d[k] !== null) o[k] = d[k]; }); return JSON.stringify(o); }).join("\n");
          const gz = zlib.gzipSync(lines, { level: 9 });
          const bl = bloomNew(docs.length); docs.forEach((d) => bloomAdd(bl, d._id));
          const id = newId(8), d0 = new Date(docs[0].createdAt || Date.now()).toISOString().slice(0, 10);
          const name = `asb-links-${new Date().toISOString().slice(0, 10)}-${id}.jsonl.gz`;
          const cap = `📦 ASB Links archive\n${docs.length} links (DB ${x.i + 1}, ${Math.round(mb)} MB tha)\nCode: ${id}\nIn links ko koi kholega to ye apne aap wapas aa jayenge.`;
          const sent = await send(gz, name, cap);                    // pahle Telegram — fail hua to kuch delete nahi
          await store.saveArchive({ _id: id, at: Date.now(), kind: "short", db: x.i, n: docs.length, from: d0, name, bytes: gz.length, file_id: sent.file_id, msg_id: sent.msg_id || 0, m: bl.m, k: bl.k, bloom: bl.b });
          await store.deleteArchived(x.i, docs.map((d) => d._id));
          st.last = { at: Date.now(), id, n: docs.length, db: x.i }; console.log(`[archive] ${docs.length} links -> Telegram (${id})`);
          const again = (await store.dbSizes()).find((y) => y.i === x.i); mb = again ? again.mb : 0;
        }
      }
      await sizes();
    } catch (e) { st.err = String(e && e.message || e); console.error("[archive]", st.err); }
    finally { st.busy = false; }
    return st;
  }

  /* purana link wapas (bloom se file dhoondo, Telegram se laao) */
  let AL = { at: 0, v: [] }; const FILES = new Map(), WAIT = new Map();
  async function archList() { if (Date.now() - AL.at > 10 * 60e3) { try { AL = { at: Date.now(), v: await store.listArchives() }; } catch (e) { /* purana hi rakho */ } } return AL.v; }
  async function fileDocs(a) {
    if (FILES.has(a._id)) return FILES.get(a._id);
    const buf = await fetchFile(a.file_id); const docs = new Map();
    zlib.gunzipSync(buf).toString("utf8").split("\n").forEach((l) => { if (!l) return; try { const d = JSON.parse(l); docs.set(d._id, d); } catch (e) {} });
    if (FILES.size >= 2) FILES.delete(FILES.keys().next().value); FILES.set(a._id, docs); return docs;
  }
  async function find(code) {
    if (!fetchFile) return null;
    for (const a of await archList()) {
      const bl = { m: a.m, k: a.k, b: Buffer.isBuffer(a.bloom) ? a.bloom : Buffer.from(a.bloom.buffer || a.bloom) };
      if (!bloomHas(bl, code)) continue;
      const d = (await fileDocs(a)).get(code); if (d) return { doc: d, arch: a._id };
    }
    return null;
  }
  function restore(code) {
    if (WAIT.has(code)) return WAIT.get(code);
    const p = (async () => {
      const f = await find(code); if (!f) return null;
      const doc = { ...f.doc, views: 0, oldViews: f.doc.views || 0, restoredAt: Date.now(), fromArch: f.arch };   // kamai pehle hi account me — dobara nahi
      await store.restoreShort(doc); return doc;
    })().catch((e) => { console.error("[archive] restore", e && e.message); return null; }).finally(() => setTimeout(() => WAIT.delete(code), 30e3));
    WAIT.set(code, p); return p;
  }

  if (!cfg.NO_PURGE && typeof store.dbSizes === "function") {
    const t1 = setTimeout(runOnce, 60e3), t2 = setInterval(runOnce, 30 * 60e3); if (t1.unref) t1.unref(); if (t2.unref) t2.unref();
  }
  return { runOnce, restore, find, full, sizes, status: () => ({ sizes: st.sizes, at: st.at, last: st.last, err: st.err, telegram: !!send, atMb: cfg.ARCHIVE_AT_MB, hardMb: cfg.ARCHIVE_HARD_MB }), archList };
}
module.exports = { create, bloomNew, bloomAdd, bloomHas };
