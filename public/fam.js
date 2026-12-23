/* Copyright by - @asbhaibsr · All rights reserved. · v55: neeche ASB parivaar — ASB Rewards website, Mini App, ASB Links (domain band ho to server Koyeb wale address deta hai) */
(function () {
  function bar(f) {
    if (document.getElementById("asbfam")) return;
    var d = document.createElement("div"); d.id = "asbfam"; d.className = "asbfam";
    var t = document.createElement("b"); t.textContent = "ASB parivaar"; d.appendChild(t);
    var row = document.createElement("div"); row.className = "asbfr";
    [["🌐", "ASB Rewards website", f.main], ["📱", "ASB Rewards Mini App", f.app], ["🔗", "ASB Links", f.links], ["🤖", "ASB Links bot", f.lbot]].forEach(function (x) {
      if (!x[2] || !/^https:\/\//.test(x[2])) return;
      var a = document.createElement("a"); a.href = x[2]; a.rel = "noopener"; if (x[2].indexOf(location.origin) !== 0) a.target = "_blank";
      var i = document.createElement("span"); i.textContent = x[0]; a.appendChild(i); a.appendChild(document.createTextNode(" " + x[1])); row.appendChild(a);
    });
    d.appendChild(row);
    var c = document.createElement("small"); c.textContent = "© " + new Date().getFullYear() + " ASB · Copyright by @asbhaibsr"; d.appendChild(c);
    document.body.appendChild(d);
  }
  function go() {
    var fb = { main: "https://asbrewards.online", app: "https://t.me/ASBFreeCodesBot", links: location.origin };
    fetch("/api/family").then(function (r) { return r.json(); }).then(function (j) { bar(j && j.ok ? j : fb); }).catch(function () { bar(fb); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
