"use strict";
/* Copyright by - @asbhaibsr · v55: copy wali jagah redirect, apni jagah normal, EDGE_SECRET, parivaar footer, domain fallback */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), os = require("os"), path = require("path");
const { load } = require("../src/config");
const { MemoryStore } = require("../src/store");
const { createApp } = require("../src/app");
const G = require("../src/guard");
const { pickIp } = require("../src/security");
async function boot(over = {}, patch) {
  const cfg = load({ APP_SECRET: "t", PUBLIC_URL: "https://up.example.com", NO_PURGE: "1", ...over }); cfg.NO_PURGE = true; if (patch) patch(cfg);
  const app = createApp(new MemoryStore(), cfg); const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const port = server.address().port;
  const call = (m, p, headers = {}) => new Promise((ok, no) => { const rq = require("http").request({ host: "127.0.0.1", port, path: p, method: m, headers }, (r) => { let tx = ""; r.on("data", (c) => (tx += c)); r.on("end", () => { let j = null; try { j = JSON.parse(tx); } catch (e) {} ok({ status: r.statusCode, json: j, text: tx }); }); }); rq.on("error", no); rq.end(); });
  return { server, call, cfg };
}

test("license: asli files = ok; naam badla = nahi; ASB_LICENSE_CODE se ok", () => {
  assert.equal(G.licenseOk(), true);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "asb")); const R = path.join(__dirname, "..");
  for (const f of ["server.js", "src/app.js", "src/config.js", "src/security.js", "public/index.html"]) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), fs.readFileSync(path.join(R, f), "utf8").split("asbhaibsr").join("koibhai")); }
  assert.equal(G.licenseOk(d), false, "dhoondho-badlo se pakda");
  assert.ok(G.REAL.links.startsWith("https://up.") && G.REAL.bot.endsWith("/ASBFreeCodesBot"), "asli address badle nahi");
  process.env.ASB_LICENSE_CODE = "asbhaibsr"; try { assert.equal(G.licenseOk(d), true); } finally { delete process.env.ASB_LICENSE_CODE; }
});

test("copy wali jagah: page + API asli par bhejte hain; Asad ki jagah (host) par normal", async () => {
  const { server, call } = await boot({}, (c) => { c.FORCE_COPY = true; });
  try {
    const p = await call("GET", "/", { host: "evil-copy.example" }); assert.match(p.text, /Asli ASB Links/); assert.match(p.text, /up\.asbrewards\.online/);
    const a = await call("GET", "/api/stats", { host: "evil-copy.example" }); assert.equal(a.status, 451); assert.equal(a.json.error, "copy");
    const own = await call("GET", "/api/stats", { host: "up.asbrewards.online" }); assert.equal(own.status, 200, "apni jagah kabhi redirect nahi");
    assert.equal(G.ownDeploy("weak-marabel-arsadsaifi784-aea37dfa.cloud.mistral.run"), true); assert.equal(G.ownDeploy("x.koyeb.app"), false);
  } finally { server.close(); }
});

test("EDGE_SECRET: sirf apna Worker visitor IP bata sakta hai", () => {
  assert.equal(pickIp("49.36.1.2, 172.70.1.1", "", true), "49.36.1.2");
  assert.equal(pickIp("6.6.6.6, 172.70.1.1", "", false), "172.70.1.1", "galat / bina secret = Cloudflare wala IP hi (naqli nahi)");
});

test("parivaar API (sirf data) + whoami, apni site par footer nahi", async () => {
  const { server, call } = await boot({ MAIN_APP_URL: "https://main.example.com" });
  try {
    const f = await call("GET", "/api/family"); assert.equal(f.json.main, "https://main.example.com"); assert.equal(f.json.links, "https://up.example.com"); assert.match(f.json.app, /^https:\/\/t\.me\//);
    const w = await call("GET", "/api/whoami"); assert.equal(w.json.asb, "links"); assert.match(w.json.k, /^[a-f0-9]{16}$/);
    const idx = await call("GET", "/"); assert.doesNotMatch(idx.text, /fam\.js/, "v57: apni site par parivaar footer nahi");
  } finally { server.close(); }
});

test("domain band: 3 baar fail + Koyeb address sahi = switch; wapas aaye to wapas", async () => {
  const http = require("http"); let up = false;
  const mk = (kind, alive) => new Promise((r) => { const s = http.createServer((q, res) => { if (!alive()) { res.statusCode = 502; return res.end(); } res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ asb: kind, k: "abc" })); }); s.listen(0, "127.0.0.1", () => r(s)); });
  const dom = await mk("links", () => up), kb = await mk("links", () => true);
  const cfg = { PUBLIC_URL0: `http://127.0.0.1:${dom.address().port}`, PUBLIC_URL: `http://127.0.0.1:${dom.address().port}`, KOYEB_URL: `http://127.0.0.1:${kb.address().port}`, MAIN_APP_URL0: "", MAIN_APP_FALLBACK: "" };
  const said = []; let re = 0;
  const D = require("../src/domain").start(cfg, { key: "abc", rehook: () => re++, say: (t) => said.push(t) });
  try {
    await D.tick(); await D.tick(); assert.equal(cfg.PUBLIC_URL, cfg.PUBLIC_URL0, "2 baar fail = abhi nahi");
    await D.tick(); assert.equal(cfg.PUBLIC_URL, cfg.KOYEB_URL); assert.equal(re, 1); assert.match(said[0], /Domain nahi khul raha/);
    up = true; await D.tick(); await D.tick(); assert.equal(cfg.PUBLIC_URL, cfg.PUBLIC_URL0, "domain wapas"); assert.match(said[1], /wapas chalu/);
  } finally { dom.close(); kb.close(); }
});
