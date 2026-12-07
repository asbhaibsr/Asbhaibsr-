// OPTIONAL: Koyeb free tier par custom domain nahi lagta. Is Cloudflare Worker se apna domain
// (jaise upload.yourdomain.com) free me Koyeb ke *.koyeb.app address par forward kar sakte ho.
// Worker settings -> Variables: ORIGIN = https://YOUR-APP-YOURORG.koyeb.app
// IMPORTANT: Koyeb me TRUST_PROXY=2 rakho (warna sab visitors ek hi IP dikhenge). /api/admin/ip se check karo.
export default {
  async fetch(request, env) {
    const src = new URL(request.url);
    const dst = new URL(env.ORIGIN);
    dst.pathname = src.pathname; dst.search = src.search;
    const req = new Request(dst.toString(), request);
    const ip = request.headers.get("cf-connecting-ip");
    if (ip) req.headers.set("x-forwarded-for", ip);       // asli visitor IP aage bhejo
    return fetch(req);
  },
};
