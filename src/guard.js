"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ──────────────────────────────────────────────────────────────
   v55: copyright jaanch. Kisi ne naam / notice badal kar chalaya -> uski site / bot chalti rahe, par log asli ASB par bheje jaayein.
   Asad ki apni jagah (domain / Koyeb address) par redirect kabhi nahi. Address hex me hain taaki "dhoondho-badlo" se na badlein. */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const hx = (h) => Buffer.from(h, "hex").toString("utf8");
const WANT = "16d0a0202233faf578b8268b5f63a4675fe387f4fcff2c8a89d98ff78ca013db";
const OWN = new Set(["617362726577617264732e6f6e6c696e65", "7777772e617362726577617264732e6f6e6c696e65", "75702e617362726577617264732e6f6e6c696e65",
  "776f727279696e672d7468656f646f7369612d6173626861696273722d35643830313565312e617070732e6d69737472616c2e72756e",
  "7765616b2d6d61726162656c2d617273616473616966693738342d61656133376466612e636c6f75642e6d69737472616c2e72756e"].map(hx));
const REAL = {
  links: "https://" + hx("75702e617362726577617264732e6f6e6c696e65"),
  linksFb: "https://" + hx("7765616b2d6d61726162656c2d617273616473616966693738342d61656133376466612e636c6f75642e6d69737472616c2e72756e"),
  main: "https://" + hx("617362726577617264732e6f6e6c696e65"),
  mainFb: "https://" + hx("776f727279696e672d7468656f646f7369612d6173626861696273722d35643830313565312e617070732e6d69737472616c2e72756e"),
  bot: "https://t.me/" + hx("415342467265654" + "36f646573426f74"),
};
const FILES = ["server.js", "src/app.js", "src/config.js", "src/security.js", "public/index.html"];

function licenseOk(base = path.join(__dirname, "..")) {
  const parts = []; let miss = 0;
  for (const f of FILES) {
    let head = "";
    try { head = fs.readFileSync(path.join(base, f), "utf8").slice(0, 1500); } catch (e) { miss++; continue; }
    if (head.indexOf("Copyright by - @asbhaibsr") < 0) { miss++; continue; }
    const m = /Ref: 0x([0-9a-f]{2,16})/.exec(head); if (m) parts.push(hx(m[1]));
  }
  if (!miss && crypto.createHash("sha256").update(parts.join("")).digest("hex") === WANT) return true;
  const code = String(process.env.ASB_LICENSE_CODE || "").trim();
  return !!code && crypto.createHash("sha256").update(code).digest("hex") === WANT;
}
function ownDeploy(host) {
  const kd = String(process.env.KOYEB_PUBLIC_DOMAIN || "").trim().toLowerCase(), h = String(host || "").split(":")[0].trim().toLowerCase();
  return OWN.has(kd) || OWN.has(h) || h === "localhost" || h === "127.0.0.1";
}
const page = () => "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>ASB Links</title>" +
  "<body style='margin:0;display:grid;place-items:center;min-height:100vh;background:#0b0a18;color:#fff;font:600 16px system-ui;text-align:center'>" +
  "<div><p>✅ Asli ASB Links yahan hai</p><p><a style='color:#ffc83d' href='" + REAL.links + "'>ASB Links kholo</a> · <a style='color:#ffc83d' href='" + REAL.bot + "'>ASB Rewards bot</a> · <a style='color:#ffc83d' href='" + REAL.main + "'>ASB Rewards website</a></p><small style='opacity:.7'>© ASB · Copyright by @" + hx("6173626861696273") + "72 · All rights reserved</small></div>" +
  "<script>(function(){var a='" + REAL.links + "',b='" + REAL.linksFb + "',d=0;function go(u){if(d)return;d=1;location.replace(u+'/?from=copy');}" +
  "var i=new Image();i.onload=function(){go(a)};i.onerror=function(){go(b)};i.src=a+'/favicon.svg?t='+Date.now();setTimeout(function(){go(b)},4000);})();</script>";

/* copy wali jagah: site chale, par har page / API asli par bheje (Asad ki apni jagah par kabhi nahi) */
function middleware(state) {
  let warned = 0;
  return (req, res, next) => {
    if (state.ok || req.path === "/health" || req.path === "/tg" || req.path.startsWith("/tg/")) return next();
    if (ownDeploy(req.get("host"))) { if (warned++ < 3) console.error("⚠️ Copyright notice / Ref line badli hai — files ke upar wali lines theek karo (site chal rahi hai)."); return next(); }
    if (req.path.startsWith("/api")) return res.status(451).json({ ok: false, error: "copy", url: REAL.links, msg: "Asli ASB Links: " + REAL.links });
    res.set("Cache-Control", "no-store").type("html").send(page());
  };
}
module.exports = { licenseOk, ownDeploy, middleware, REAL };
