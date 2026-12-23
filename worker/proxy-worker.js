/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   ────────────────────────────────────────────────────────────── */
// OPTIONAL: Koyeb free tier par custom domain nahi lagta. Is Cloudflare Worker se apna domain
// (jaise upload.yourdomain.com) free me Koyeb ke *.koyeb.app address par forward kar sakte ho.
// Worker settings -> Variables: ORIGIN = https://YOUR-APP-YOURORG.koyeb.app
// v54+: TRUST_PROXY ki zaroorat nahi. v55: Worker me secret EDGE_SECRET aur Koyeb me wahi EDGE_SECRET. /api/admin/ip se check karo.
export default {
  async fetch(request, env) {
    const src = new URL(request.url);
    const dst = new URL(env.ORIGIN);
    dst.pathname = src.pathname; dst.search = src.search;
    const req = new Request(dst.toString(), request);
    const ip = request.headers.get("cf-connecting-ip");
    if (ip) req.headers.set("x-forwarded-for", ip);       // asli visitor IP aage bhejo
    req.headers.delete("x-asb-edge"); if (env.EDGE_SECRET) req.headers.set("x-asb-edge", env.EDGE_SECRET);   // v55: Koyeb me bhi wahi EDGE_SECRET
    return fetch(req);
  },
};
