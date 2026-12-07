"use strict";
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

const newId = (bytes = 8) => crypto.randomBytes(bytes).toString("base64url");

// tiny in-memory limiter: max N hits per window per key
function limiter({ windowMs, max, key }) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset <= now) hits.delete(k); }, 60000).unref();
  return (req, res, next) => {
    const k = key(req), now = Date.now();
    let h = hits.get(k);
    if (!h || h.reset <= now) { h = { n: 0, reset: now + windowMs }; hits.set(k, h); }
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

module.exports = { makeSigner, newId, limiter, sniffImage };
