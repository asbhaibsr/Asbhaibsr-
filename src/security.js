"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
const crypto = require("crypto");

const b64u = (buf) => Buffer.from(buf).toString("base64url");

function makeSigner(secret) {
  const mac = (s) => crypto.createHmac("sha256", secret).update(s).digest("base64url");
  return {
    sign(payload) {
      const body = b64u(JSON.stringify(payload));
      return body + "." + mac(body);
    },
    verify(token) {
      if (typeof token !== "string" || token.length > 600) return null;
      const i = token.indexOf(".");
      if (i < 1) return null;
      const body = token.slice(0, i), sig = token.slice(i + 1);
      const a = Buffer.from(sig), b = Buffer.from(mac(body));
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
      try {
        const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
        if (!p || (p.exp && Date.now() > p.exp)) return null;
        return p;
      } catch (e) { return null; }
    },
    hash(s) { return crypto.createHmac("sha256", secret).update("h|" + String(s)).digest("hex").slice(0, 24); },
  };
}

const net = require("net");
// v54: asli IP — Koyeb X-Forwarded-For ke AAKHIR me jodne wala IP hi pakka maanta hai (pehle wale koi bhi likh sakta hai).
// Domain par Cloudflare Worker hai: wo visitor ka IP likhta hai, Koyeb uske baad Cloudflare ka IP jodta hai -> Cloudflare ho to ek pehle wala.
const CF = new net.BlockList(), PRIV = new net.BlockList();
["173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20",
  "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22"].forEach((c) => { const [a, b] = c.split("/"); CF.addSubnet(a, +b, "ipv4"); });
["2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32"].forEach((c) => { const [a, b] = c.split("/"); CF.addSubnet(a, +b, "ipv6"); });
["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "127.0.0.0/8", "169.254.0.0/16", "100.64.0.0/10", "0.0.0.0/8"].forEach((c) => { const [a, b] = c.split("/"); PRIV.addSubnet(a, +b, "ipv4"); });
["::1/128", "fc00::/7", "fe80::/10"].forEach((c) => { const [a, b] = c.split("/"); PRIV.addSubnet(a, +b, "ipv6"); });
const fam = (ip) => (net.isIPv4(ip) ? "ipv4" : "ipv6");
function pickIp(xff, remote, edgeOk = true) {
  const ips = String(xff || "").split(",").slice(0, 30).map((x) => x.trim().replace(/^\[|\]$/g, "")).filter((x) => net.isIP(x));
  while (ips.length > 1 && PRIV.check(ips[ips.length - 1], fam(ips[ips.length - 1]))) ips.pop();
  if (!ips.length) return String(remote || "0").replace(/^::ffff:/, "");
  const last = ips[ips.length - 1];
  if (edgeOk && ips.length > 1 && CF.check(last, fam(last))) return ips[ips.length - 2];   // v55: sirf apne Worker (EDGE_SECRET) wala
  return last;
}

const newId = (bytes = 8) => crypto.randomBytes(bytes).toString("base64url");

// tiny in-memory limiter: max N hits per window per key
function limiter({ windowMs, max, key }) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset <= now) hits.delete(k); }, 60000).unref();
  return (req, res, next) => {
    const k = key(req), now = Date.now();
    let h = hits.get(k);
    if (!h || h.reset <= now) { if (hits.size > 200000) hits.clear(); h = { n: 0, reset: now + windowMs }; hits.set(k, h); }
    if (++h.n > max) {
      res.set("Retry-After", String(Math.ceil((h.reset - now) / 1000)));
      return res.status(429).json({ ok: false, error: "too_many_requests" });
    }
    next();
  };
}

function sniffImage(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 12 && buf.slice(0, 4).toString("latin1") === "RIFF" && buf.slice(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return "";
}

module.exports = { makeSigner, newId, limiter, sniffImage, pickIp };
