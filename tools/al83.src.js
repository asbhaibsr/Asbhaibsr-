/* Copyright by - @asbhaibsr · ASB Links v69 — apni alag "link chain" pehchaan: neela-baingani chamak, tirchhi (diagonal) entry,
   kaanch ke card, ank ginti, chart ka parda, table ki rows ek-ek, API code type, key ke akshar ghoomte hue.
   Motion system: ASBFreeCodesBot repo ka tools/motion/m83core.src.js (same file yahan andar). Visitor /go page par sirf halka hissa. */
(function(){
"use strict";
if(window.__al83) return; window.__al83=1;
/*__M83CORE__*/
var D=document, W=window, GO=/\/go(\.html)?$/.test(location.pathname)||!!D.querySelector("#cfg[type='application/json']");
var M=M83core({
  accent:"34,211,238", accent2:"139,92,246",
  buttons:".btn,.lbtn,.qbtn,.icb,.cpy,.fab,.tgb,.tabs button,.tabs2 button,.menu a,.side a,.side button,.out",
  cards:".box,.linkbox,.stat,.post,.wc,.rc,.st3,.wy,.fc,.feat > *,.acard,.tgbox,.sls",
  toast:"#toast", toastShow:"on",
  errors:".err,small.err,[role=alert]",
  toastKF:function(bad){ return bad?[{opacity:0,transform:"translate(-50%,26px)"},{opacity:1,transform:"translate(-50%,0)",offset:.35},{transform:"translate(calc(-50% - 6px),0)",offset:.5},{transform:"translate(calc(-50% + 5px),0)",offset:.65},{transform:"translate(-50%,0)"}]
    :[{opacity:0,transform:"translate(-50%,30px) scale(.85)"},{opacity:1,transform:"translate(-50%,-4px) scale(1.03)",offset:.6},{opacity:1,transform:"translate(-50%,0) scale(1)"}]; },
  css:".m83 .box,.m83 .linkbox,.m83 .stat{transition:box-shadow .35s ease,border-color .35s ease,transform .45s cubic-bezier(.34,1.56,.64,1)}"+
    "@media (hover:hover){.m83 .box:hover,.m83 .linkbox:hover,.m83 .stat:hover{box-shadow:0 14px 34px rgba(139,92,246,.22),0 0 0 1px rgba(34,211,238,.25)}}"+
    ".m83 .linkbox{position:relative}.m83 .al83new{animation:al83glow 1.6s ease-out 1}"+
    "@keyframes al83glow{0%{box-shadow:0 0 0 0 rgba(34,211,238,.7),0 0 30px rgba(139,92,246,.5)}100%{box-shadow:0 0 0 14px rgba(34,211,238,0),0 0 0 rgba(139,92,246,0)}}"+
    ".m83 .sw{transition:background-color .3s ease,transform .45s cubic-bezier(.34,1.56,.64,1)}"
});
var A=M.A, $=M.$, $$=M.$$, seen=M.seen, SP=M.SP;

/* har route ki apni chaal — sab me "link" jaisi tirchhi entry ka rang */
var FX={
  home:{s:70,d:620,f:function(){ return [{opacity:0,transform:"translate(-26px,30px) skewY(2deg)"},{opacity:1,transform:"none"}]; }},
  dash:{s:65,d:600,f:function(i){ return [{opacity:0,transform:"translate("+(i%2?26:-26)+"px,26px) scale(.96)"},{opacity:1,transform:"none"}]; }},
  links:{s:55,d:560,f:function(){ return [{opacity:0,transform:"translateX(-46px) skewX(-6deg)"},{opacity:1,transform:"none"}]; }},
  stats:{s:60,d:640,f:function(){ return [{opacity:0,transform:"perspective(800px) rotateX(-55deg)",transformOrigin:"50% 0"},{opacity:1,transform:"perspective(800px) rotateX(0)",transformOrigin:"50% 0"}]; }},
  wallet:{s:75,d:660,e:SP,f:function(){ return [{opacity:0,transform:"scale(.82) rotate(-2deg)"},{opacity:1,transform:"none"}]; }},
  api:{s:60,d:560,f:function(){ return [{opacity:0,transform:"translateY(24px)",filter:"blur(5px)"},{opacity:1,transform:"none",filter:"none"}]; }},
  login:{s:70,d:640,e:SP,f:function(){ return [{opacity:0,transform:"translateY(40px) scale(.94)"},{opacity:1,transform:"none"}]; }},
  _:{s:55,d:520,f:function(){ return [{opacity:0,transform:"translate(-16px,20px)"},{opacity:1,transform:"none"}]; }}
};
function route(){ var h=(location.hash||"#/").replace(/^#\/?/,"").split(/[/?]/)[0];
  if(!h) return "home"; if(/^(login|signup|forgot|reset)/.test(h)) return "login"; if(/^(links|create|link)/.test(h)) return "links";
  if(/^(stats|ref|report)/.test(h)) return "stats"; if(/^(wallet|pay|withdraw|earn)/.test(h)) return "wallet"; if(/^(api|dev)/.test(h)) return "api"; if(/^dash/.test(h)) return "dash"; return h; }
function items(root){ var k=Array.prototype.slice.call(root.children), g=0;
  while(k.length===1&&k[0].children.length>1&&g<3){ k=Array.prototype.slice.call(k[0].children); g++; }
  return k.filter(function(e){ return e.nodeType===1&&!/^(SCRIPT|STYLE)$/.test(e.tagName); }); }
function enter(root,f){ var vh=W.innerHeight||700, n=0;
  items(root).forEach(function(k,i){ if(seen.has(k)) return; var r=k.getBoundingClientRect(); if(!r.height){ seen.add(k); return; }
    if(r.top<vh+30&&n<10){ seen.add(k); A(k,f.f(n),{d:f.d,l:n*f.s,e:f.e}); M.decorate(k,n*f.s); extras(k,n*f.s); n++; } else M.reveal(k,f,i); }); }

/* ASB Links ki khaas cheezein */
var SCR="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
function scramble(el,base){ if(M.CALM||el.__al83s||el.childNodes.length!==1||el.firstChild.nodeType!==3) return; var fin=el.textContent; if(fin.length<6||fin.length>80) return; el.__al83s=1;
  var t0=0, dur=900; setTimeout(function(){ requestAnimationFrame(function fr(ts){ if(!el.isConnected||el.textContent.length!==fin.length&&t0) return; if(!t0) t0=ts; var u=Math.min(1,(ts-t0)/dur), k=Math.floor(fin.length*u), out="";
    for(var i=0;i<fin.length;i++) out+=i<k||/\s|[:/.\-]/.test(fin[i])?fin[i]:SCR[(Math.random()*SCR.length)|0];
    el.textContent=out; if(u<1) requestAnimationFrame(fr); else el.textContent=fin; }); },base||0); }
function extras(root,base){
  $$("canvas.chart,canvas",root).forEach(function(c){ if(seen.has(c)) return; seen.add(c);
    A(c,[{clipPath:"inset(0 100% 0 0)",opacity:.4},{clipPath:"inset(0 0 0 0)",opacity:1}],{d:1100,l:base+200,e:"cubic-bezier(.65,0,.35,1)"}); });
  $$("table.tbl tr",root).slice(0,24).forEach(function(tr,i){ if(seen.has(tr)) return; seen.add(tr);
    A(tr,[{opacity:0,transform:"translateX(-18px)"},{opacity:1,transform:"none"}],{d:420,l:base+150+i*35}); });
  $$("pre.code,.codew pre",root).forEach(function(p){ if(seen.has(p)) return; seen.add(p);
    A(p,[{clipPath:"inset(0 0 100% 0)"},{clipPath:"inset(0 0 0 0)"}],{d:1000,l:base+250,e:"steps(12,end)"}); });
  $$(".apik code,.apik b,.apik span,.linkbox b,.linkbox a.sh,.linkbox .s",root).forEach(function(k){ scramble(k,base+300); });
  $$(".linkbox",root).forEach(function(lb){ if(lb.__al83g) return; lb.__al83g=1; lb.classList.add("al83new"); setTimeout(function(){ lb.classList.remove("al83new"); },1700); });
  $$(".box,.stat,.linkbox,.wc,.feat > *",root).forEach(function(c){ M.tilt(c,4,true); });
}
var pend=0;
function tick(){ pend=0; var app=$("#app"); if(!app) return;
  var hero=$(".lhero",app);
  if(hero&&!seen.has(hero)){ seen.add(hero);
    $$(".hl > *",hero).forEach(function(k,i){ if(k.tagName==="H1") return; seen.add(k); A(k,[{opacity:0,transform:"translate(-20px,30px)"},{opacity:1,transform:"none"}],{d:660,l:300+i*90}); });
    var h1=$("h1",hero); if(h1) M.words(h1,80,function(){ return [{opacity:0,transform:"translateY(.6em) skewX(-12deg)",filter:"blur(5px)"},{opacity:1,transform:"none",filter:"none"}]; });
    A($(".hr",hero),[{opacity:0,transform:"translate(70px,-20px) rotate(5deg) scale(.9)"},{opacity:1,transform:"none"}],{d:1000,l:200,e:SP});
    M.decorate(hero,400); M.fluid(hero,{back:[12,10,32],hues:[.52,.55,.74,.8],k:.16,op:.85,src:"/fl83.js?v=69"});
    $$(".nums2 > div",app).forEach(function(k,i){ seen.add(k); A(k,[{opacity:0,transform:"translateY(24px) scale(.9)"},{opacity:1,transform:"none"}],{d:600,l:520+i*80,e:SP}); M.decorate(k,520+i*80); });
    $$("section",app).forEach(function(s,si){ if(s===hero) return; items(s).forEach(function(k,i){ M.reveal(k,FX[["home","dash","links","wallet"][si%4]],i); }); });
    return; }
  var n=route(); enter(app,FX[n]||FX._);
}
function boot(){
  if(GO){ var c=$("main")||D.body; M.decorate(c,100); return; }   /* visitor page: sirf halka — captcha / ads par asar nahi */
  var app=$("#app"); if(!app){ M.decorate(D.body,60); var w=$("main")||D.body; items(w).forEach(function(k,i){ M.reveal(k,FX._,i); }); return; }
  new MutationObserver(function(){ if(!pend){ pend=1; requestAnimationFrame(tick); } }).observe(app,{childList:true});
  tick();
  var side=$(".side"); if(side) new MutationObserver(function(){ $$("a,button",side).slice(0,14).forEach(function(a,i){ A(a,[{opacity:0,transform:"translateX(-20px)"},{opacity:1,transform:"none"}],{d:420,l:i*35}); }); }).observe(side,{attributes:true,attributeFilter:["class"]});
}
if(D.readyState==="loading") D.addEventListener("DOMContentLoaded",boot); else boot();
})();
