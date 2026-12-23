"use strict";
/* ──────────────────────────────────────────────────────────────
   Copyright by - @asbhaibsr · All rights reserved.
   Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
   Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
   Ref: 0x6173
   ────────────────────────────────────────────────────────────── */
const cfg = require("./src/config").load();
const { createStore } = require("./src/store");
const { createApp } = require("./src/app");

(async () => {
  const store = createStore(cfg);
  await store.init();
  if (cfg.SECRET_IS_RANDOM) console.warn("[warn] APP_SECRET not set - random secret used. Unlock/session tokens will break on every restart. Set APP_SECRET in Koyeb.");
  if (!cfg.MAIN_APP_URL) console.warn("[warn] MAIN_APP_URL not set - links will point to this site, not your main app.");
  if (store.kind === "memory") console.warn("[warn] MONGODB_URI not set - using in-memory store (data is lost on restart).");
  const app = createApp(store, cfg);
  const srv = app.listen(cfg.PORT, "0.0.0.0", () => console.log(`ASB upload site on :${cfg.PORT} (store=${store.kind})`));
  srv.keepAliveTimeout = 65000; srv.headersTimeout = 66000;            // v50: proxy ke peeche connections dobara use hon (1000 log)
  // v50: band hone se pehle short link ki ginti DB me likh do
  const bye = () => { Promise.resolve(app.locals.shortFlush && app.locals.shortFlush()).catch(() => {}).finally(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); };
  process.on("SIGTERM", bye); process.on("SIGINT", bye);
})().catch((e) => { console.error("fatal", e); process.exit(1); });
