"use strict";
/* Copyright by - @asbhaibsr
   v51 · Email bhejna (verify, password reset, alerts). Koi package nahi — sirf HTTP API.
   Band rehta hai jab tak Asad key na daale: RESEND_API_KEY (resend.com) ya BREVO_API_KEY (brevo.com) + MAIL_FROM. */
function create(cfg) {
  const from = cfg.MAIL_FROM, on = !!(from && (cfg.RESEND_API_KEY || cfg.BREVO_API_KEY));
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function wrap(title, body, btn) {
    return `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#1f1d2b"><h2 style="color:#642BDB;margin:0 0 12px">🔗 ASB Links</h2><h3 style="margin:0 0 10px">${esc(title)}</h3><p style="line-height:1.6">${body}</p>${btn ? `<p><a href="${esc(btn[1])}" style="display:inline-block;background:#642BDB;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:700">${esc(btn[0])}</a></p><p style="font-size:12px;color:#777">Button na chale to ye link kholo:<br>${esc(btn[1])}</p>` : ""}<p style="font-size:12px;color:#999">Aapne ye nahi kiya to is mail ko chhod do.</p></div>`;
  }
  async function send(to, subject, html) {
    if (!on || cfg.MAIL_TEST) { if (cfg.MAIL_TEST) cfg.MAIL_TEST.push({ to, subject, html }); return !!cfg.MAIL_TEST; }
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 12000);
    try {
      const r = cfg.RESEND_API_KEY
        ? await fetch("https://api.resend.com/emails", { method: "POST", signal: ctrl.signal, headers: { Authorization: "Bearer " + cfg.RESEND_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], subject, html }) })
        : await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", signal: ctrl.signal, headers: { "api-key": cfg.BREVO_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ sender: { email: from.replace(/^.*<|>.*$/g, ""), name: "ASB Links" }, to: [{ email: to }], subject, htmlContent: html }) });
      if (!r.ok) console.error("[mail]", r.status);
      return r.ok;
    } catch (e) { console.error("[mail]", e && e.message); return false; } finally { clearTimeout(tm); }
  }
  return { on: on || !!cfg.MAIL_TEST, send, wrap, esc };
}
module.exports = { create };
