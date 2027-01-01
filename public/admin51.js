/* Copyright by - @asbhaibsr
   ASB Links v51 admin modules: overview, users, links, tickets, domains, site editor + maintenance, announcements,
   staff (roles), audit log, bots, backup, health, staff login (Telegram id). Har badlav server par audit log me jaata hai. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function ses() { try { return sessionStorage.getItem("asb_adm_s") || ""; } catch (e) { return ""; } }
  function call(m, p, b) {
    return fetch(p, { method: m, headers: { "Content-Type": "application/json", "x-admin-session": ses() }, body: b ? JSON.stringify(b) : undefined })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (j) { j._st = r.status; if (j.error === "no_permission") msg("⛔ Aapke role (" + (j.role || "") + ") ko ye kaam nahi"); else if (r.status === 403) { try { sessionStorage.removeItem("asb_adm_s"); } catch (e) {} location.reload(); } return j; }); })
      .catch(function () { return { ok: false, error: "network" }; });
  }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function btn(txt, cls, fn) { var b = el("button", "btn sm " + (cls || ""), txt); b.type = "button"; b.addEventListener("click", function () { fn(b); }); return b; }
  function inp(ph, v, type) { var i = el("input", "inp"); i.placeholder = ph || ""; if (v != null) i.value = v; if (type) i.type = type; return i; }
  function card(title) { var c = el("div", "card a51"); if (title) c.appendChild(el("h3", null, title)); return c; }
  function row() { var r = el("div", "acts"); [].slice.call(arguments).forEach(function (x) { if (x) r.appendChild(x); }); return r; }
  function msg(t) { $("e").textContent = t; }
  function list() { var L = $("list"); L.textContent = ""; msg(""); return L; }
  function dt(ms) { return ms ? new Date(ms).toLocaleString("en-IN") : "—"; }
  function money(v) { return "$" + Number(v || 0).toFixed(3); }

  /* ---------- staff login (Telegram id) ---------- */
  var lg = $("lg");
  if (lg) {
    var sw = el("details", "stf"), su = el("summary", null, "👮 Staff ho? Telegram ID se login"), tg = inp("Aapka Telegram id (bot me /myid)"), cd = inp("Telegram par aaya 6 ank ka code"), go = btn("📲 Code bhejo", "", null), PID = "";
    tg.inputMode = "numeric"; cd.inputMode = "numeric"; cd.hidden = true; go.className = "btn full";
    go.addEventListener("click", function () {
      go.disabled = true;
      (PID ? call("POST", "/api/admin/otp", { pid: PID, code: cd.value.trim() }) : call("POST", "/api/admin/staff-login", { tg: tg.value.trim() })).then(function (r) {
        go.disabled = false;
        if (r && r.token) { if (window.ASBADM_DONE) window.ASBADM_DONE(r.token); msg("✅ Login: " + r.role); return; }
        if (r && r.otp) { PID = r.pid; cd.hidden = false; cd.focus(); go.textContent = "🔐 Login"; msg("📲 Code aapke Telegram par bheja"); return; }
        msg(r && r.error === "locked" ? "⛔ Bahut galat koshish — thodi der baad" : r && r.error === "tg_fail" ? "Telegram par code nahi gaya — pehle ASB Links bot me /start bhejo" : "❌ Ye Telegram id staff me nahi / code galat");
      });
    });
    sw.appendChild(su); sw.appendChild(el("p", "mu sm", "Owner (ADMIN_TG_ID) ne aapko staff me joda ho tab. Role ke hisaab se hi kaam dikhenge.")); sw.appendChild(tg); sw.appendChild(cd); sw.appendChild(go);
    lg.appendChild(sw);
  }

  /* ---------- modules ---------- */
  /* v77 (Asad: "admin panel samajh nahi aata"): har kaam ek bada dabba — naam + ek line me kya hota hai. Sabse upar 💰 Rate. */
  function old(id) { return function () { var b = $(id); if (b) b.click(); }; }
  function showS(on) { [].forEach.call(document.querySelectorAll("#s,label[for=s]"), function (x) { x.hidden = !on; x.style.display = on ? "" : "none"; }); }   /* label par CSS display hai — hidden kaafi nahi */
  var sSel = $("s"); if (sSel) sSel.addEventListener("change", function () { $("go").click(); });      /* status badla = turant list */
  function wd() { list(); showS(true); var lb = document.querySelector("label[for=s]"); if (lb) lb.textContent = "💸 Withdraw — kaunse dikhaun? (paise bhejne ke baad 💸 Paid dabao)"; $("go").click(); }
  var MODS = [
    ["💰", "Rate / kamai", "1000 visits par kitna, withdraw kitne se — yahan badlo", rates, "pay"],
    ["💸", "Withdraw", "Users ke paise: approve / paid / cancel", wd, "pay"],
    ["📱", "₹40 unlock (UTR)", "Doosre account ka withdraw kholne ki request", old("gu"), "pay"],
    ["👥", "Users", "User dhoondo, ban karo, balance theek karo", users, "ppl"],
    ["🎫", "Support tickets", "Users ke sawal ka jawab", tickets, "ppl"],
    ["👮", "Staff", "Madadgaar jodo (Telegram id)", staff, "ppl"],
    ["🔗", "Link dhoondho", "Koi short link dhoondo / band / hatao", links, "lnk"],
    ["🚩", "Report hue links", "Logon ne jin links ki shikayat ki", old("gr"), "lnk"],
    ["📢", "User ke ads", "Users ke apne ads — check karke chalu", old("ga"), "lnk"],
    ["🚫", "Domains", "Kaun si site ke link mana / allowed", domains, "lnk"],
    ["🎨", "Site editor", "Naam, rang, banner, maintenance", siteEd, "site"],
    ["📣", "Announcement", "Site par khabar + bot users ko message", ann, "site"],
    ["📊", "Overview", "Aaj kitne log, clicks, pending paise", overview, "haal"],
    ["❤️", "Health", "Server theek chal raha hai?", health, "haal"],
    ["💾", "Database size", "DB kitna bhara, Telegram archive", old("gs"), "haal"],
    ["📜", "Audit log", "Kisne kab kya badla", logs, "haal"],
    ["🤖", "Bots", "Bots chalu / band, token", bots, "sys"],
    ["🗄", "Backup", "Roz apne aap · abhi bhi le sakte ho", backup, "sys"],
  ];
  /* v0 (1 Jan 2027, Asad: "button ke andar button, aasan"): pehle 6 group, andar us group ke kaam */
  var GROUPS = [["pay", "💰", "Paisa", "Rate, withdraw, unlock"], ["ppl", "👥", "Log", "Users, tickets, staff"], ["lnk", "🔗", "Links", "Dhoondo, report, ads, domains"],
    ["site", "🎨", "Site", "Editor, announcement"], ["haal", "📊", "Haal", "Overview, health, DB, log"], ["sys", "⚙️", "System", "Bots, backup"]];
  var nav = el("div", "a51nav a77"), crumb = el("div", "a0cr");
  function tile(ic, name, sub, fn, cls) { var b = el("button", "a77t" + (cls ? " " + cls : "")); b.type = "button"; b.appendChild(el("i", null, ic)); b.appendChild(el("b", null, name)); b.appendChild(el("small", null, sub)); b.addEventListener("click", fn); return b; }
  function groups() { nav.textContent = ""; crumb.hidden = true; showS(false);
    GROUPS.forEach(function (g) { nav.appendChild(tile(g[1], g[2], g[3], function () { inside(g); })); }); }
  function inside(g) { nav.textContent = ""; crumb.hidden = false; crumb.textContent = ""; crumb.appendChild(btn("‹ Sab group", "ghost", function () { groups(); list(); }));
    crumb.appendChild(el("b", null, g[1] + " " + g[2]));
    MODS.filter(function (m) { return m[4] === g[0]; }).forEach(function (m) {
      var b = tile(m[0], m[1], m[2], function () { [].forEach.call(nav.children, function (x) { x.classList.toggle("on", x === b); }); showS(false); m[3](); var L = $("list"); if (L && L.scrollIntoView) setTimeout(function () { L.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); });
      nav.appendChild(b); }); }
  groups();
  var lo = btn("🚪 Sab admin session band", "ghost", function () { if (!confirm("Saare admin / staff session band karein (aap bhi logout)?")) return; call("POST", "/api/admin/logout-all").then(function () { try { sessionStorage.removeItem("asb_adm_s"); } catch (e) {} location.reload(); }); });
  var anchor = $("list"); anchor.parentNode.insertBefore(crumb, anchor); anchor.parentNode.insertBefore(nav, anchor); anchor.parentNode.insertBefore(lo, anchor);
  function vis() { var on = !!ses(); nav.hidden = !on; lo.hidden = !on; if (!on) crumb.hidden = true;
    if (on) { [].forEach.call(document.querySelectorAll("#go,#gu,#gr,#gs,#ga"), function (x) { x.hidden = true; }); showS(false); } }   /* purane button ab dabbon ke andar */
  vis(); window.ASBADM_ON = vis;

  /* ---------- 💰 Rate / kamai ---------- */
  function rates() {
    var L = list(), c = card("💰 Rate / kamai"); L.appendChild(c);
    c.appendChild(el("p", "mu sm", "− / + dabao ya number likho, phir 💾 Save. Turant lag jata hai — Koyeb chhedne ki zaroorat nahi. ₹ sirf samajhne ke liye hai (paisa $ me chalta hai)."));
    var box = el("div", "a77r"); c.appendChild(box);
    call("GET", "/api/admin/rates").then(function (r) {
      if (!r || !r.ok) return msg("Load nahi hua (sirf owner / super)");
      var V = {}, NOW = r.now; Object.keys(NOW).forEach(function (k) { V[k] = NOW[k]; });
      var INR = function () { return V.INR_PER_USD || 85; };
      var IT = [
        { k: "SHORT_PER_1000_USD", t: "🔗 Link ki kamai", d: "Link banane wale ko 1000 asli visits par", f: 1, st: 1 },
        { k: "PAYOUT_PER_VIEW_USD", t: "📝 Post ki kamai", d: "Post wale ko 1000 views par", f: 1000, st: 1 },
        { k: "MIN_WITHDRAW_USD", t: "💸 Kam se kam withdraw", d: "Isse kam balance par withdraw nahi hota", f: 1, st: 10 },
        { k: "ADV_CPM_USD", t: "📢 Ad ka rate", d: "User apna ad chalaye to 1000 views ka itna katta hai", f: 1, st: 1 },
        { k: "REF_PCT", t: "👥 Refer %", d: "Dost ki kamai ka itna % refer karne wale ko (dost ka kuch nahi katta)", pct: 1, st: 1 },
        { k: "INR_PER_USD", t: "💱 1 $ = kitne ₹", d: "Sirf yahan ₹ dikhane ke liye", inr: 1, st: 1 }];
      var rows = [];
      function shown(x) { var u = V[x.k]; return x.pct || x.inr ? u : Math.round(u * x.f * INR() * 100) / 100; }
      function fromShown(x, v) { return x.pct || x.inr ? v : v / x.f / INR(); }
      function usd(x) { return "$" + (Math.round(V[x.k] * x.f * 1000) / 1000); }
      function ex(x) { var u = V[x.k] * x.f;
        if (x.k === "SHORT_PER_1000_USD" || x.k === "PAYOUT_PER_VIEW_USD") return "Matlab: 1 visit ≈ ₹" + (u * INR() / 1000).toFixed(3) + " · 5000 visits ≈ ₹" + Math.round(u * INR() * 5) + " (" + usd(x) + " / 1000)";
        if (x.k === "MIN_WITHDRAW_USD") return "= " + usd(x) + " · user ke paas itna ho tabhi withdraw";
        if (x.k === "ADV_CPM_USD") return "= " + usd(x) + " har 1000 ad views";
        if (x.k === "REF_PCT") return "Dost ne ₹100 kamaye → refer wale ko ₹" + V[x.k];
        return "₹ ke hisaab yahi number lagta hai"; }
      function paintAll() { rows.forEach(function (o) { o.inp.value = shown(o.x); o.ex.textContent = ex(o.x); o.box.classList.toggle("chg", Math.abs(V[o.x.k] - NOW[o.x.k]) > 1e-9); }); }
      IT.forEach(function (x) {
        var d = el("div", "a77i"), h = el("div", "a77h"); h.appendChild(el("b", null, x.t)); h.appendChild(el("small", "mu", x.d)); d.appendChild(h);
        var ctl = el("div", "a77c"), mi = btn("−", "ghost", function () { step(-1); }), pl = btn("+", "ghost", function () { step(1); }), inp = el("input", "inp"); inp.type = "number"; inp.step = "any"; inp.inputMode = "decimal";
        var un = el("span", "a77u", x.pct ? "%" : x.inr ? "₹ = $1" : "₹"); ctl.appendChild(mi); ctl.appendChild(inp); ctl.appendChild(un); ctl.appendChild(pl); d.appendChild(ctl);
        var e = el("p", "mu sm a77e"); d.appendChild(e); box.appendChild(d);
        var rg = r.range[x.k];
        function setV(v) { var u = fromShown(x, v); if (!isFinite(u)) return; u = Math.max(rg[0], Math.min(rg[1], u)); V[x.k] = Math.round(u * 1e6) / 1e6; paintAll(); }
        function step(s) { setV(Number(shown(x)) + s * x.st); }
        inp.addEventListener("change", function () { setV(Number(inp.value)); });
        rows.push({ x: x, inp: inp, ex: e, box: d });
      });
      paintAll();
      c.appendChild(row(btn("💾 Save karo", "", function (b) {
        var ch = rows.filter(function (o) { return Math.abs(V[o.x.k] - NOW[o.x.k]) > 1e-9; });
        if (!ch.length) return msg("Kuch nahi badla");
        var txt = ch.map(function (o) { var was = V[o.x.k]; V[o.x.k] = NOW[o.x.k]; var a = shown(o.x); V[o.x.k] = was; return o.x.t + ": " + a + " → " + shown(o.x) + (o.x.pct ? "%" : o.x.inr ? "" : " ₹"); }).join("\n");
        if (!confirm("Ye badlega:\n\n" + txt + "\n\nPakka?")) return;
        var body = {}; ch.forEach(function (o) { body[o.x.k] = V[o.x.k]; }); b.disabled = true;
        call("POST", "/api/admin/rates", body).then(function (o) { b.disabled = false; if (o && o.ok) { rates(); msg("✅ Save ho gaya — ab se naya rate"); } else msg("❌ Nahi hua" + (o && o.error === "range" ? " (number had se bahar)" : "")); });
      }), btn("↩ Koyeb wala purana rate", "ghost", function () { if (!confirm("Sab rate wapas Koyeb (env) wale par?")) return; call("POST", "/api/admin/rates", { reset: true }).then(function (o) { rates(); msg(o && o.ok ? "✅ Purana rate wapas" : "❌ Nahi hua"); }); })));
    });
  }
  function overview() {
    var L = list(); call("GET", "/api/admin/overview").then(function (r) {
      if (!r.ok) return msg("Load nahi hua");
      var c = card("📊 Overview (" + r.role + ")"), g = el("div", "a51g");
      [["👥 Users", r.users], ["🔗 Links", r.links], ["👁 Kul visits", r.views], ["📅 Aaj visitors", r.today.v], ["👆 Aaj clicks", r.today.c], ["💸 Pending withdraw", r.pendingWd + " ($" + r.pendingUsd + ")"], ["🎫 Khule tickets", r.openTickets], ["🧠 RAM", r.mem + " MB"], ["⏱ Uptime", Math.round(r.up / 60) + " min"]]
        .forEach(function (x) { var d = el("div", "a51s"); d.appendChild(el("small", "mu", x[0])); d.appendChild(el("b", null, String(x[1]))); g.appendChild(d); });
      c.appendChild(g); L.appendChild(c);
    });
  }
  function users() {
    var L = list(), q = inp("Naam / email / user id / Telegram id"), res = el("div");
    var c = card("👥 Users"); c.appendChild(q); c.appendChild(row(btn("🔍 Dhoondho", "", go))); c.appendChild(res); L.appendChild(c);
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    function go() { res.textContent = "⏳"; call("GET", "/api/admin/users?q=" + encodeURIComponent(q.value.trim())).then(function (r) {
      res.textContent = ""; if (!r.ok) return; res.appendChild(el("p", "mu sm", r.total + " users"));
      r.rows.forEach(function (u) { var d = el("div", "a51r"); d.appendChild(el("b", null, (u.banned ? "🚫 " : "") + u.name + " · " + u.email)); d.appendChild(el("small", "mu", u.id + (u.tg ? " · tg " + u.tg : "") + " · " + dt(u.at) + (u.twofa ? " · 🔐2FA" : "") + (u.ev ? " · 📧✓" : "") + (u.refFlag ? " · 🚩 referral flag" : "")));
        d.appendChild(row(btn("👁 Dekho", "ghost", function () { view(u.id); }))); res.appendChild(d); });
    }); }
    go();
  }
  function view(id) {
    var L = list(); call("GET", "/api/admin/users/" + encodeURIComponent(id)).then(function (r) {
      if (!r.ok) return msg("User nahi mila");
      var u = r.user, m = r.money, c = card("👤 " + u.name + " (" + u.id + ")");
      [["Email", u.email], ["Telegram", u.tg ? u.tg + (u.tgUser ? " @" + u.tgUser : "") : "—"], ["Bana", dt(u.at)], ["Payment", u.pay || "—"], ["Available", money(m.available)], ["Kamai", money(m.earned)], ["Referral", money(m.refEarned)], ["Withdrawn", money(m.withdrawn)], ["Pending", money(m.pending)], ["Adjust", money(m.adjust)], ["Paid visits", m.linkVisits]]
        .forEach(function (x) { c.appendChild(el("p", "sm", x[0] + ": " + x[1])); });
      c.appendChild(row(
        btn(u.banned ? "✅ Unban" : "🚫 Ban", u.banned ? "green" : "ghost", function (b) { var note = prompt(u.banned ? "Unban ki wajah" : "Ban ki wajah (log me rahegi)", "") ; if (note === null) return; b.disabled = true; call("POST", "/api/admin/ban", { id: u.id, ban: !u.banned, note: note }).then(function () { view(id); }); }),
        btn("💰 Balance sudhaar", "ghost", function () { var v = prompt("Kitna $ (minus ke liye -1.5)", ""); if (!v) return; var n = prompt("Wajah (user ko dikhegi)", ""); if (!n || n.length < 3) return alert("Wajah likho");
          if (!confirm(u.name + " ke balance me " + v + " $ (" + n + ")?")) return; call("POST", "/api/admin/adjust", { id: u.id, usd: Number(v), note: n }).then(function (o) { if (!o.ok) alert("Nahi hua"); view(id); }); }),
        btn("← Users", "ghost", users)));
      var lk = card("🔗 Links (" + r.links.length + ")"); r.links.forEach(function (l) { lk.appendChild(el("p", "sm", (l.hidden ? "🚫 " : l.off ? "⏸ " : "🟢 ") + l.code + " · ✅" + l.views + " 👆" + l.clicks + " · " + l.link)); });
      var ld = card("🧾 Ledger"); r.ledger.forEach(function (x) { ld.appendChild(el("p", "sm", dt(x.at) + " · " + x.usd + "$ · " + x.note + " · by " + x.by)); }); if (!r.ledger.length) ld.appendChild(el("p", "mu sm", "Khaali"));
      var lg2 = card("🖥 Logins"); r.logins.forEach(function (x) { lg2.appendChild(el("p", "sm", dt(x.at) + " · " + x.ua + " · " + (x.c || ""))); });
      var wd = card("💸 Withdraw"); r.wd.forEach(function (x) { wd.appendChild(el("p", "sm", dt(x.at) + " · $" + x.usd + " · " + x.status)); });
      [c, lk, ld, wd, lg2].forEach(function (x) { L.appendChild(x); });
    });
  }
  function links() {
    var L = list(), q = inp("Short code (jaise abc123xy)"), res = el("div"), c = card("🔗 Link dhoondho");
    c.appendChild(q); c.appendChild(row(btn("🔍 Dhoondho", "", go))); c.appendChild(res); L.appendChild(c);
    function go() { call("GET", "/api/admin/links?q=" + encodeURIComponent(q.value.trim())).then(function (r) {
      res.textContent = ""; if (!r.ok || !r.rows.length) { res.appendChild(el("p", "mu", "Nahi mila")); return; }
      r.rows.forEach(function (p) { var d = el("div", "a51r"); d.appendChild(el("b", null, (p.hidden ? "🚫 " : "🟢 ") + p.code + (p.flag ? " ⚠️" : ""))); d.appendChild(el("p", "sm", "➜ " + p.link));
        d.appendChild(el("small", "mu", "user " + (p.acct || "bina login") + " · ✅ " + p.views + " · 👆 " + p.clicks + " · 🚫 " + p.sus + " · 🚩 " + p.reports + " · " + dt(p.at)));
        d.appendChild(row(btn(p.hidden ? "✅ Kholo" : "🚫 Band karo", "ghost", function () { call("POST", "/api/admin/links/" + p.code + "/hide", { hidden: !p.hidden }).then(go); }),
          btn("🗑 Delete", "ghost", function () { if (confirm("Link " + p.code + " hamesha ke liye delete karein?")) call("POST", "/api/admin/links/" + p.code + "/delete").then(go); }),
          p.acct ? btn("👤 User", "ghost", function () { view(p.acct); }) : null)); res.appendChild(d); });
    }); }
  }
  function tickets() {
    var L = list(), st = el("select", "inp"); [["", "Sab"], ["open", "Khule (user ka jawab)"], ["pending", "Humne jawab diya"], ["resolved", "Hal"]].forEach(function (x) { var o = el("option", null, x[1]); o.value = x[0]; st.appendChild(o); });
    var res = el("div"), c = card("🎫 Support tickets"); c.appendChild(st); c.appendChild(res); L.appendChild(c); st.value = "open";
    st.addEventListener("change", go);
    function go() { call("GET", "/api/admin/tickets?status=" + st.value).then(function (r) {
      res.textContent = ""; if (!r.ok) return; if (!r.rows.length) res.appendChild(el("p", "mu", "Koi ticket nahi"));
      r.rows.forEach(function (tk) {
        var d = el("div", "a51r"); d.appendChild(el("b", null, tk.id + " · " + tk.subject + " · " + tk.status)); d.appendChild(el("small", "mu", (tk.name || "") + (tk.acct ? " · " + tk.acct : "") + (tk.tg ? " · tg " + tk.tg : "") + (tk.link ? " · " + tk.link : "") + " · " + dt(tk.upd)));
        tk.msgs.forEach(function (m, i) {
          var p = el("div", "a51m " + (m.from === "admin" ? "adm" : "")); p.appendChild(el("small", "mu", (m.from === "admin" ? "🛠 Team" : "👤 User") + " · " + dt(m.at))); p.appendChild(el("p", null, m.text || ""));
          if (m.img) { var a = el("a", null, "🖼 Screenshot link"); a.href = m.img; a.target = "_blank"; a.rel = "noopener noreferrer"; p.appendChild(a); }
          if (m.tgImg) p.appendChild(btn("🖼 Telegram photo dekho", "ghost", function (b) { b.disabled = true; fetch("/api/admin/tgfile/" + tk.id + "/" + i, { headers: { "x-admin-session": ses() } }).then(function (x) { return x.ok ? x.blob() : null; }).then(function (bl) { if (!bl) { b.textContent = "Photo nahi mili"; return; } var im = new Image(); im.className = "a51img"; im.src = URL.createObjectURL(bl); p.appendChild(im); b.remove(); }); }));
          d.appendChild(p);
        });
        var ta = el("textarea", "inp"); ta.placeholder = "Jawab (user ko Telegram par bhi jayega)"; d.appendChild(ta);
        d.appendChild(row(btn("📨 Jawab bhejo", "", function (b) { if (ta.value.trim().length < 1) return; b.disabled = true; call("POST", "/api/admin/tickets/" + tk.id, { text: ta.value }).then(go); }),
          btn("✅ Hal (band)", "ghost", function () { call("POST", "/api/admin/tickets/" + tk.id, { status: "resolved" }).then(go); }), tk.acct ? btn("👤 User", "ghost", function () { view(tk.acct); }) : null));
        res.appendChild(d);
      });
    }); }
    go();
  }
  function domains() {
    var L = list(), c = card("🚫 Domains"); L.appendChild(c);
    function go() { call("GET", "/api/admin/domains").then(function (r) {
      c.textContent = ""; c.appendChild(el("h3", null, "🚫 Blocked / ✅ allowed domains")); if (!r.ok) return;
      c.appendChild(el("p", "mu sm", "Blocked domain ke naye link nahi bante aur purane bhi khulna band. \"Sirf allowed\" chalu ho to sirf list wale domain ke link bante hain."));
      var d = inp("jaise: bad-site.com"); c.appendChild(d);
      c.appendChild(row(btn("🚫 Block", "", function () { call("POST", "/api/admin/domains", { domain: d.value, list: "block" }).then(go); }), btn("✅ Allow list me", "ghost", function () { call("POST", "/api/admin/domains", { domain: d.value, list: "allow" }).then(go); }),
        btn(r.allowOnly ? "🔓 Sirf-allowed band karo" : "🔒 Sirf allowed domains chalu", "ghost", function () { if (!r.allowOnly && !confirm("Sirf allowed list wale domain ke link banenge — pakka?")) return; call("POST", "/api/admin/domains", { allowOnly: !r.allowOnly }).then(go); })));
      c.appendChild(el("h3", null, "Blocked (" + r.blocked.length + ")")); r.blocked.forEach(function (x) { c.appendChild(row(el("span", null, x), btn("hatao", "ghost", function () { call("POST", "/api/admin/domains", { domain: x, list: "block", remove: true }).then(go); }))); });
      c.appendChild(el("h3", null, "Allowed (" + r.allowed.length + ")" + (r.allowOnly ? " — SIRF YE CHALTE HAIN" : ""))); r.allowed.forEach(function (x) { c.appendChild(row(el("span", null, x), btn("hatao", "ghost", function () { call("POST", "/api/admin/domains", { domain: x, list: "allow", remove: true }).then(go); }))); });
    }); }
    go();
  }
  function siteEd() {
    var L = list(), c = card("🎨 Site editor (bina code badle)"); L.appendChild(c);
    call("GET", "/api/admin/settings").then(function (r) {
      if (!r.ok) return; var s = r.site || {}, F = {};
      [["brand", "Brand naam (logo ke paas)", "ASB Links"], ["heroTitle", "Home ka bada heading", ""], ["heroSub", "Home ki chhoti line", ""], ["c1", "Main rang (#642BDB)", ""], ["c2", "Doosra rang (#E94CA8)", ""], ["logo", "Logo photo link (https)", ""],
        ["banner", "Banner text (sabse upar)", ""], ["bannerLink", "Banner link (https)", ""], ["announce", "Announcement (dashboard + home par)", ""], ["footer", "Footer ki line", ""], ["tgSupport", "Telegram support link (https://t.me/…)", ""], ["maintMsg", "Maintenance ka message", ""]]
        .forEach(function (x) { c.appendChild(el("label", "f", x[1])); F[x[0]] = inp(x[2], s[x[0]] || ""); c.appendChild(F[x[0]]); });
      var mt = el("label", "chk"), mi = el("input"); mi.type = "checkbox"; mi.checked = !!s.maint; mt.appendChild(mi); mt.appendChild(document.createTextNode(" 🛠 Maintenance mode (links khulte rahenge; naya account / naya link / withdraw band)")); c.appendChild(mt);
      c.appendChild(row(btn("💾 Save", "", function (b) {
        var body = {}; Object.keys(F).forEach(function (k) { body[k] = F[k].value.trim(); }); body.maint = mi.checked;
        if (mi.checked !== !!s.maint && !confirm(mi.checked ? "Maintenance CHALU karein?" : "Maintenance band karein?")) return;
        b.disabled = true; call("POST", "/api/admin/settings", body).then(function (o) { b.disabled = false; msg(o.ok ? "✅ Save — 30 sec me site par dikhega" : "Nahi hua"); if (o.ok) s = o.site; });
      })));
    });
  }
  function ann() {
    var L = list(), c = card("📢 Announcement"), ti = inp("Title"), tx = el("textarea", "inp"), bc = el("label", "chk"), bi = el("input"), res = el("div");
    tx.placeholder = "Kya naya hai…"; bi.type = "checkbox"; bc.appendChild(bi); bc.appendChild(document.createTextNode(" Telegram bot ke sabhi users ko bhi bhejo (broadcast)"));
    [ti, tx, bc].forEach(function (x) { c.appendChild(x); });
    c.appendChild(row(btn("📢 Daalo", "", function (b) { if (ti.value.trim().length < 3) return alert("Title likho"); if (bi.checked && !confirm("Sabhi bot users ko Telegram message jayega. Pakka?")) return; b.disabled = true;
      call("POST", "/api/admin/announce", { title: ti.value, text: tx.value, broadcast: bi.checked }).then(function (o) { b.disabled = false; msg(o.ok ? "✅ Ho gaya" + (bi.checked ? " · " + o.queued + " users ko bheja ja raha hai" : "") : "Nahi hua"); ti.value = tx.value = ""; bi.checked = false; go(); }); })));
    c.appendChild(res); L.appendChild(c);
    function go() { fetch("/api/announcements", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (r) { res.textContent = ""; (r.rows || []).forEach(function (a) { res.appendChild(row(el("span", null, dt(a.at) + " · " + a.title), btn("🗑", "ghost", function () { call("POST", "/api/admin/announce/" + a.id + "/delete").then(go); }))); }); }); }
    go();
  }
  function staff() {
    var L = list(), c = card("👮 Staff (Telegram id se login)"); L.appendChild(c);
    function go() { call("GET", "/api/admin/staff").then(function (r) {
      c.textContent = ""; c.appendChild(el("h3", null, "👮 Staff & roles")); if (!r.ok) return;
      c.appendChild(el("p", "mu sm", "Owner = aap (ADMIN_TG_ID / ADMIN_KEY). super = sab kuch (staff nahi), mod = links / ads / domains / ban, support = tickets + users dekhna, finance = withdraw + balance sudhaar."));
      var tg = inp("Telegram id"), nm = inp("Naam (optional)"), ro = el("select", "inp"); r.roles.forEach(function (x) { var o = el("option", null, x); o.value = x; ro.appendChild(o); });
      [tg, nm, ro].forEach(function (x) { c.appendChild(x); });
      c.appendChild(row(btn("➕ Jodo / role badlo", "", function () { if (!confirm("Telegram " + tg.value + " ko role " + ro.value + " dein?")) return; call("POST", "/api/admin/staff", { tg: tg.value.trim(), role: ro.value, name: nm.value }).then(function (o) { msg(o.ok ? "✅ Ho gaya" : "Nahi hua (id / role check karo)"); go(); }); })));
      r.rows.forEach(function (s) { c.appendChild(row(el("span", null, s._id + " · " + s.role + (s.name ? " · " + s.name : "")), btn("hatao", "ghost", function () { if (confirm("Staff hatao?")) call("POST", "/api/admin/staff", { tg: s._id, remove: true }).then(go); }))); });
    }); }
    go();
  }
  function logs() {
    var L = list(), c = card("📜 Audit log (pichhle 100)"); L.appendChild(c);
    call("GET", "/api/admin/logs").then(function (r) { if (!r.ok) return; if (!r.rows.length) c.appendChild(el("p", "mu", "Khaali"));
      r.rows.forEach(function (l) { c.appendChild(el("p", "sm", dt(l.at) + " · " + l.role + " " + l.who + " · " + l.act + " " + l.path + (l.body && Object.keys(l.body).length ? " · " + JSON.stringify(l.body).slice(0, 140) : ""))); }); });
  }
  function bots() {
    var L = list(), c = card("🤖 Bots"); L.appendChild(c);
    function go() { call("GET", "/api/admin/bots").then(function (r) {
      c.textContent = ""; c.appendChild(el("h3", null, "🤖 Bots")); if (!r.ok) return;
      c.appendChild(el("p", "mu sm", "Main bot Koyeb ke LINKS_BOT_TOKEN / TG_BOT_TOKEN se. Aur bot yahan jodo — token server par band (encrypted) rehta hai, kabhi wapas nahi dikhta. \"Khabar\" wala bot user ko alert bhejta hai."));
      r.bots.forEach(function (b) {
        var d = el("div", "a51r"); d.appendChild(el("b", null, (b.on ? (b.ok ? "🟢 " : "🔴 ") : "⏸ ") + b.name + " @" + (b.username || "?") + (b.notify ? " · 📣 khabar" : "") + (b.env ? " · env" : "")));
        d.appendChild(el("small", "mu", b.mode + " · bheje " + b.sent + " · fail " + b.failed + " · rate " + b.rl + "/min" + (b.webhook ? " · pending " + b.webhook.pending + (b.webhook.err ? " · " + b.webhook.err : "") : "") + (b.lastErr ? " · " + b.lastErr : "")));
        d.appendChild(row(btn(b.on ? "⏸ Band" : "▶ Chalu", "ghost", function () { call("POST", "/api/admin/bots/" + b.id, { on: !b.on }).then(go); }), b.notify ? null : btn("📣 Khabar isse bhejo", "ghost", function () { call("POST", "/api/admin/bots/" + b.id, { notify: true }).then(go); }),
          btn("⏱ Rate limit", "ghost", function () { var v = prompt("Ek user ke kitne message / minute (5–120)", b.rl); if (v) call("POST", "/api/admin/bots/" + b.id, { rl: Number(v) }).then(go); }),
          b.env ? null : btn("🔁 Token badlo", "ghost", function () { var t = prompt("Naya token (BotFather se)"); if (t) call("POST", "/api/admin/bots/" + b.id, { token: t }).then(function (o) { msg(o.ok ? "✅ Token badla" : "❌ " + (o.error || "")); go(); }); }),
          b.env ? null : btn("🗑 Hatao", "ghost", function () { if (confirm("Bot hatao?")) call("POST", "/api/admin/bots/" + b.id, { remove: true }).then(go); })));
        c.appendChild(d);
      });
      var nm = inp("Naam (jaise: Links Bot 2)"), tk = inp("Bot token (BotFather se)", "", "password");
      c.appendChild(el("h3", null, "➕ Naya bot")); c.appendChild(nm); c.appendChild(tk);
      c.appendChild(row(btn("➕ Jodo", "", function (b) { b.disabled = true; call("POST", "/api/admin/bots", { name: nm.value, token: tk.value.trim() }).then(function (o) { b.disabled = false; tk.value = ""; msg(o.ok ? "✅ @" + o.username + " jud gaya" : "❌ " + ({ bad_token: "Token galat format", exists: "Ye bot pehle se hai", "bad-token": "Telegram ne token nahi maana", "main-bot-token": "Ye main ASB bot ka token hai — naya bot banao" }[o.error] || o.error)); go(); }); })));
    }); }
    go();
  }
  function backup() {
    var L = list(), c = card("🗄 Backup"); L.appendChild(c);
    call("GET", "/api/admin/backup").then(function (r) {
      c.appendChild(el("p", null, "Aakhri backup: " + (r.last ? dt(r.last.at) + " · " + r.last.rows + " rows · " + r.last.kb + " KB" : "abhi nahi")));
      c.appendChild(el("p", "mu sm", "Roz ek baar apne aap Telegram log channel me .jsonl.gz file jaati hai (accounts bina password / 2FA secret, withdraw, ledger, tickets, settings, staff). Wapas daalna (restore) haath se hota hai — zaroorat ho to Claude se kaho."));
      c.appendChild(row(btn("🗄 Abhi backup lo", "", function (b) { b.disabled = true; call("POST", "/api/admin/backup").then(function (o) { b.disabled = false; msg(o.ok ? "✅ " + o.rows + " rows, " + o.kb + " KB log channel me" : "❌ " + (o.error === "no_telegram" ? "TG_BOT_TOKEN + TG_LOG_CHANNEL chahiye" : o.error)); }); })));
    });
  }
  function health() {
    var L = list(), c = card("❤️ Health"); L.appendChild(c);
    Promise.all([fetch("/health").then(function (r) { return r.json(); }).catch(function () { return null; }), call("GET", "/api/admin/me"), call("GET", "/api/admin/overview")]).then(function (rs) {
      c.appendChild(el("p", null, "Server: " + (rs[0] && rs[0].ok ? "🟢 chal raha (" + rs[0].store + ")" : "🔴 jawab nahi")));
      if (rs[1] && rs[1].ok) c.appendChild(el("p", null, "Aapka role: " + rs[1].role));
      if (rs[2] && rs[2].ok) c.appendChild(el("p", null, "RAM " + rs[2].mem + " MB / 512 · uptime " + Math.round(rs[2].up / 60) + " min"));
      c.appendChild(el("p", "mu sm", "Database ka size: \"Database / Telegram archive\" button. Bots ki haalat: 🤖 Bots."));
    });
  }
})();
