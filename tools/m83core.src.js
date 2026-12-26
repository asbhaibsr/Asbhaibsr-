/* Copyright by - @asbhaibsr · ASB motion system v83 (Mini App + website + ASB Links)
   Har button, text, icon, form, card aur badlav ke liye ek hi halka system. Sirf browser ka apna Web Animations + CSS
   (0 KB library). GPU wale transform / opacity. Kamzor phone = "lite", "animation kam" wala phone = "calm" (sirf fade + chamak).
   Games ke andar kuch nahi chhuta (opts.skip). */
function M83core(o){
  "use strict";
  var D=document, H=D.documentElement, W=window, N=navigator;
  o=o||{};
  var CALM=false; try{ CALM=W.matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}
  var LITE=/[?&]lite=1\b/.test(location.search)||((N.deviceMemory||4)<=2)||((N.hardwareConcurrency||8)<=4&&/Android [5-9]\./.test(N.userAgent||""));
  try{ if(localStorage.getItem("asb_lite")==="1") LITE=true; }catch(e){}
  var SP="cubic-bezier(.34,1.56,.64,1)", OUT="cubic-bezier(.2,.8,.2,1)";
  var AC=o.accent||"255,200,61", AC2=o.accent2||"124,92,255", OK="52,211,153", BAD="255,107,129";
  var SKIP=o.skip||".rmw:not(.gxhome),canvas";
  var NOCOUNT="[data-cd],[data-cdt],[data-cdr],.cd,.wres,input,textarea,select,button,.wtick,"+SKIP;
  function $(s,r){ return (r||D).querySelector(s); }
  function $$(s,r){ return Array.prototype.slice.call((r||D).querySelectorAll(s)); }
  function mk(t,c,x){ var e=D.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
  function now(){ return Date.now(); }
  function skip(el){ try{ return !el||!el.closest||!!el.closest(SKIP); }catch(e){ return true; } }
  function calmKF(kf){ var out=[], has=false; kf.forEach(function(k){ var x={}; if("opacity" in k){ x.opacity=k.opacity; has=true; } if(k.offset!=null) x.offset=k.offset; out.push(x); }); return has?out:null; }
  function A(el,kf,p){
    if(!el||!el.animate) return null; p=p||{}; var d=p.d||460, l=p.l||0;
    if(CALM){ kf=calmKF(kf); if(!kf) return null; d=Math.min(d,260); l=Math.min(l,160); }
    else if(LITE){ d=Math.round(d*.8); l=Math.min(l,320); }
    try{ return el.animate(kf,{duration:d,delay:l,easing:p.e||OUT,fill:p.f||"backwards"}); }catch(e){ return null; }
  }
  var seen=typeof WeakSet==="function"?new WeakSet():{has:function(){return false;},add:function(){}};
  H.classList.add("m83"); if(LITE) H.classList.add("m83-lite"); if(CALM) H.classList.add("m83-calm");

  /* ------------------------------------------------------------ CSS: halke interaction (press, hover, focus, form, state) */
  var BTN=o.buttons||".btn,.bigbtn,.au-btn,.wbtn,.hbtn,.dr-it,.seg button,.au-seg button,#auRole button,.u82p,.gcb,.gmib,.rmwbtn,.wadbtn,.x2b,.lbtn,.qbtn";
  var INP=".inp,.au-inp,.l53in,.gxwin,input[type=text],input[type=email],input[type=password],input[type=number],input[type=tel],input[type=search],input[type=url],input:not([type]),textarea,select";
  function is(s){ return ":is("+s+")"; }
  var css=
  "@keyframes m83bad{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(2px)}}"+
  "@keyframes m83okp{0%{box-shadow:0 0 0 0 rgba("+OK+",.6)}100%{box-shadow:0 0 0 16px rgba("+OK+",0)}}"+
  "@keyframes m83spin{to{transform:rotate(360deg)}}"+
  "@keyframes m83breath{0%,100%{opacity:1}50%{opacity:.72}}"+
  "@keyframes m83sh{0%{background-position:-160% 0,0 0}100%{background-position:260% 0,0 0}}"+
  "@keyframes m83ring{0%{box-shadow:0 0 0 0 rgba("+AC+",.55)}100%{box-shadow:0 0 0 10px rgba("+AC+",0)}}"+
  ".m83 "+is(BTN)+"{transition:transform .45s "+SP+",box-shadow .3s ease,filter .25s ease,opacity .25s ease,color .25s ease,border-color .25s ease}"+
  ".m83 "+is(BTN)+":active{transform:scale(.94);transition-duration:.09s;filter:brightness(1.1) saturate(1.1)}"+
  ".m83-calm "+is(BTN)+":active{transform:none;filter:brightness(1.18)}"+
  "@media (hover:hover){.m83 "+is(BTN)+":hover{transform:translateY(-2px);filter:brightness(1.07)}.m83-calm "+is(BTN)+":hover{transform:none}}"+
  ".m83 :is(button,a,input,textarea,select,summary,[tabindex]):focus-visible{outline:2px solid rgb("+AC+");outline-offset:3px}"+
  ".m83 :is(button,.btn)[disabled]:not(.m83busy){filter:grayscale(.35) brightness(.9)}"+
  /* mukhya button par kabhi-kabhi roshni (do background: upar roshni, neeche asli rang) */
  ".m83 .btn.gold.m83sh,.m83 .au-btn.gold.m83sh,.m83 .au-btn.tg.m83sh,.m83 .btn.vio.m83sh,.m83 .lbtn.m83sh,.m83 .qbtn.m83sh{background-image:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.55) 50%,transparent 70%),var(--m83bg);background-size:55% 100%,100% 100%;background-repeat:no-repeat;animation:m83sh 1.1s ease-in-out 1}"+
  ".m83 .btn.gold{--m83bg:linear-gradient(135deg,var(--gold,#ffc83d),var(--gold2,#ff9a1f))}.m83 .btn.vio{--m83bg:linear-gradient(135deg,var(--vio,#7c5cff),var(--pink,#ff5fa2))}"+
  ".m83 .au-btn.gold{--m83bg:linear-gradient(135deg,var(--gold,#ffc83d),var(--gold2,#ff9a1f))}.m83 .au-btn.tg{--m83bg:linear-gradient(#2aabee,#2aabee)}"+
  ".m83 .m83busy{animation:m83breath .9s ease-in-out infinite;pointer-events:none}"+
  ".m83 .m83spn{display:inline-block;flex:none;width:15px;height:15px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:m83spin .7s linear infinite;opacity:.9}"+
  ".m83 .m83ok{animation:m83okp .9s ease-out 1}.m83 .m83bad{animation:m83bad .45s ease 1}"+
  /* form */
  ".m83 "+is(INP)+"{transition:border-color .25s ease,box-shadow .35s "+OUT+",background-color .25s ease,transform .35s "+SP+"}"+
  ".m83 "+is(INP)+":focus{border-color:rgb("+AC+")!important;box-shadow:0 0 0 3px rgba("+AC+",.2),0 10px 26px rgba("+AC2+",.22);transform:translateY(-1px)}"+
  ".m83-calm "+is(INP)+":focus{transform:none}"+
  ".m83 .m83shake{animation:m83bad .45s ease 1;border-color:rgb("+BAD+")!important;box-shadow:0 0 0 3px rgba("+BAD+",.22)!important}"+
  ".m83 input[type=checkbox],.m83 input[type=radio]{accent-color:rgb("+AC+")}"+
  ".m83 .au-box{transition:background .25s,border-color .25s,transform .4s "+SP+"}"+
  ".m83 .dr-it .tg,.m83 .tg{transition:background-color .3s ease,color .3s ease,transform .4s "+SP+"}"+
  ".m83 summary::after{display:inline-block;transition:transform .35s "+SP+"}.m83 details[open]>summary::after{transform:rotate(45deg)}"+
  /* words (shabd) */
  "m-w{display:inline-block;will-change:transform}"+
  /* tap chamak + ✓ */
  "#m83fx{position:fixed;inset:0;pointer-events:none;z-index:9800;overflow:hidden}"+
  "#m83fx i{position:absolute;border-radius:50%;pointer-events:none}"+
  "#m83fx .r{width:92px;height:92px;margin:-46px 0 0 -46px;background:radial-gradient(circle,rgba(255,255,255,.34) 0,rgba("+AC2+",.18) 45%,transparent 70%);transform:scale(0)}"+
  "#m83fx .g{border-radius:inherit;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.16) 50%,transparent 65%);background-size:250% 100%;overflow:hidden}"+
  "#m83fx .k{width:34px;height:34px;margin:-17px 0 0 -17px;display:grid;place-items:center;background:rgb("+OK+");color:#06281c;font:900 18px/1 system-ui,sans-serif;font-style:normal;box-shadow:0 6px 18px rgba("+OK+",.5)}"+
  /* toast ka rang */
  ".m83 .m83tok{background:linear-gradient(135deg,#0d6b52,#16a37a)!important;color:#fff!important}"+
  ".m83 .m83tbad{background:linear-gradient(135deg,#7d1d2c,#c0263f)!important;color:#fff!important}"+
  "@media (prefers-reduced-motion:reduce){.m83 .m83busy,.m83 .m83spn{animation-duration:1.6s}}";
  var st=mk("style"); st.id="m83css"; st.textContent=css+(o.css||""); (D.head||H).appendChild(st);

  /* ------------------------------------------------------------ fx layer (tap chamak, card shine, ✓) */
  var fx=null;
  function layer(){ if(!fx||!fx.isConnected){ fx=mk("div"); fx.id="m83fx"; D.body.appendChild(fx); } return fx; }
  function ripple(x,y){ if(CALM) return; var i=mk("i","r"); i.style.left=x+"px"; i.style.top=y+"px"; layer().appendChild(i);
    A(i,[{transform:"scale(0)",opacity:1},{transform:"scale(1.7)",opacity:0}],{d:560,f:"forwards",e:"cubic-bezier(.1,.7,.3,1)"}); setTimeout(function(){ i.remove(); },600); }
  function glass(el){ if(CALM||LITE) return; var r=el.getBoundingClientRect(); if(r.width<40||r.height<24) return;
    var g=mk("i","g"); var br=getComputedStyle(el).borderRadius; g.style.cssText="left:"+r.left+"px;top:"+r.top+"px;width:"+r.width+"px;height:"+r.height+"px;border-radius:"+br;
    layer().appendChild(g); var a=g.animate([{backgroundPosition:"130% 0",opacity:1},{backgroundPosition:"-30% 0",opacity:0}],{duration:650,easing:OUT,fill:"forwards"}); setTimeout(function(){ g.remove(); },700); if(!a) g.remove(); }
  function tick(el){ var r=el.getBoundingClientRect(); var k=mk("i","k","✓"); k.style.left=(r.left+r.width/2)+"px"; k.style.top=(r.top+r.height/2)+"px"; layer().appendChild(k);
    A(k,[{opacity:0,transform:"scale(.2) rotate(-40deg)"},{opacity:1,transform:"scale(1.15) rotate(0)",offset:.45},{opacity:1,transform:"scale(1)",offset:.75},{opacity:0,transform:"scale(.9) translateY(-14px)"}],{d:1100,f:"forwards",e:"ease-out"});
    setTimeout(function(){ k.remove(); },1150); }

  /* ------------------------------------------------------------ shabd-shabd text */
  var INL={SPAN:1,B:1,STRONG:1,EM:1,I:1,SMALL:1,A:1,U:1,MARK:1};
  function clipText(el){ try{ var c=getComputedStyle(el); return c.webkitBackgroundClip==="text"||c.backgroundClip==="text"; }catch(e){ return false; } }
  function split(el,depth,units){
    depth=depth||0; units=units||[]; if(depth>3) return units;
    Array.prototype.slice.call(el.childNodes).forEach(function(c){
      if(c.nodeType===3){ var t=c.nodeValue; if(!/\S/.test(t)) return; var parts=t.split(/(\s+)/), f=D.createDocumentFragment();
        parts.forEach(function(p){ if(!p) return; if(/^\s+$/.test(p)) f.appendChild(D.createTextNode(p)); else { var w=D.createElement("m-w"); w.textContent=p; f.appendChild(w); units.push(w); } });
        c.parentNode.replaceChild(f,c); }
      else if(c.nodeType===1&&INL[c.tagName]&&!c.classList.contains("ic")){ if(clipText(c)){ c.style.display=c.style.display||"inline-block"; units.push(c); } else split(c,depth+1,units); }
    });
    return units;
  }
  function words(el,base,style){
    if(!el||el.__m83w||skip(el)) return; el.__m83w=1;
    var len=(el.textContent||"").length;
    if(LITE||CALM||len>90||len<2||el.querySelector("input,button,svg,canvas")){ A(el,[{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],{d:520,l:base}); return; }
    var ws=split(el); if(!ws.length){ A(el,[{opacity:0},{opacity:1}],{d:400,l:base}); return; }
    var kf=style||function(){ return [{opacity:0,transform:"translateY(.55em) rotateX(-55deg)"},{opacity:1,transform:"none"}]; };
    ws.forEach(function(w,i){ A(w,kf(i),{d:560,l:base+i*48,e:OUT}); });
  }

  /* ------------------------------------------------------------ ank ginti (points, balance) */
  var NUM=/^(\D{0,3}?)(\d{1,3}(?:,\d{2,3})*(?:\.\d+)?|\d+(?:\.\d+)?)(\s?(?:pts|points|PTS|Points|%|\+|k|K|L|Cr|₹)?)$/;
  function count(el,base,from){
    if(!el||el.__m83n||skip(el)||el.closest(NOCOUNT)) return false;
    if(el.childNodes.length!==1||el.firstChild.nodeType!==3) return false;
    var raw=el.firstChild.nodeValue, t=raw.trim(), m=NUM.exec(t); if(!m) return false;
    var s=m[2], val=parseFloat(s.replace(/,/g,"")); if(!(val>=10)||val>1e10) return false;
    var dec=(s.split(".")[1]||"").length, ind=/^\d{1,2}(,\d{2})+,\d{3}/.test(s), com=s.indexOf(",")>-1;
    function fmt(v){ var x=v.toFixed(dec); if(!com) return x; var p=x.split("."); return Number(p[0]).toLocaleString(ind?"en-IN":"en-US")+(p[1]?"."+p[1]:""); }
    el.__m83n=1; var t0=0, dur=CALM?450:(LITE?700:1100), f0=from||0, last=null, pre=raw.slice(0,raw.indexOf(t))+m[1], post=m[3]+raw.slice(raw.indexOf(t)+t.length);
    function frame(ts){ if(!el.isConnected) return; if(last!==null&&el.firstChild&&el.firstChild.nodeValue!==last) return;   // app ne khud badla — chhod do
      if(!t0) t0=ts; var u=Math.min(1,(ts-t0)/dur), e=1-Math.pow(1-u,3), v=f0+(val-f0)*e;
      last=pre+fmt(u<1?v:val)+post; if(el.firstChild) el.firstChild.nodeValue=last;
      if(u<1) requestAnimationFrame(frame); else el.firstChild.nodeValue=raw; }
    last=pre+fmt(f0)+post; el.firstChild.nodeValue=last;
    setTimeout(function(){ if(el.firstChild&&el.firstChild.nodeValue===last) requestAnimationFrame(frame); },base||0);
    return true;
  }

  /* ------------------------------------------------------------ sajavat: ek naye hisse ke sab chhote element */
  var ICON=".ic,i[data-ic],svg.ic,img.ic,.x2i,.abi,.oi,.gxi,.ico,.au-btn svg,.dr-it .ic,figure img.aucon";
  var PILL=".pill,.chip,.tag,.bdg,.mb,.tg,.live-badge,.tagp,.gxstag,.gxdtag,.badge,.w4chip,.w4tag,.wkick,.au-chip,.chipx";
  var HEAD="h1,h2,h3,.h2,.au-fhead h2";
  var NUMS="b,strong,.amt,.big,.num,.val,.stat b,h2,h3,big,.n,.nums2 b,.bal";
  function vis(el,vh){ var r=el.getBoundingClientRect(); return r.height>0&&r.bottom>-20&&r.top<vh+40; }
  function decorate(root,base,lim){
    if(!root||skip(root)||!root.querySelectorAll) return; base=base||0; lim=lim||1; var vh=W.innerHeight||700;
    var hs=$$(HEAD,root).filter(function(h){ return !h.__m83w&&vis(h,vh); }).slice(0,4*lim);
    hs.forEach(function(h,i){ words(h,base+60+i*90); });
    $$(ICON,root).filter(function(x){ return !seen.has(x)&&!skip(x)&&vis(x,vh); }).slice(0,18*lim).forEach(function(x,i){ seen.add(x);
      A(x,[{opacity:0,transform:"scale(.35) rotate(-28deg)"},{opacity:1,transform:"scale(1.12) rotate(4deg)",offset:.6},{opacity:1,transform:"none"}],{d:620,l:base+120+i*38,e:"ease-out"}); });
    $$(PILL,root).filter(function(x){ return !seen.has(x)&&!skip(x)&&vis(x,vh); }).slice(0,12*lim).forEach(function(x,i){ seen.add(x);
      A(x,[{opacity:0,transform:"scale(.4)"},{opacity:1,transform:"none"}],{d:520,l:base+220+i*45,e:SP}); });
    $$(".bar i,.gt40bar,.prog i,.pbar i,[data-m83bar]",root).filter(function(x){ return !seen.has(x)&&vis(x,vh); }).slice(0,8*lim).forEach(function(x,i){ seen.add(x);
      x.style.transformOrigin="0 50%"; A(x,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{d:1100,l:base+260+i*90,e:OUT}); });
    var nc=0; $$(NUMS,root).forEach(function(x){ if(nc<10*lim&&vis(x,vh)&&count(x,base+180+nc*60)) nc++; });
    $$("p.mut,p.small,small.mut,.lead,.hint,.au-hint,.desc,figcaption p,.sub",root).filter(function(x){ return !seen.has(x)&&!skip(x)&&vis(x,vh); }).slice(0,8*lim).forEach(function(x,i){ seen.add(x);
      A(x,[{opacity:0,transform:"translateY(6px)"},{opacity:1,transform:"none"}],{d:600,l:base+200+i*55}); });
    var bs=$$(BTN,root).filter(function(x){ return !seen.has(x)&&!skip(x)&&vis(x,vh); }).slice(0,10*lim);
    bs.forEach(function(x,i){ seen.add(x); A(x,[{opacity:0,transform:"translateY(14px) scale(.96)"},{opacity:1,transform:"none"}],{d:540,l:base+240+i*55,e:SP}); });
    var pg=bs.filter(function(x){ return /\b(gold|tg|vio)\b/.test(x.className); })[0]; if(pg) setTimeout(function(){ shine(pg); },base+900);
    $$(INP,root).filter(function(x){ return !seen.has(x)&&vis(x,vh); }).slice(0,6).forEach(function(x,i){ seen.add(x);
      A(x,[{opacity:0,transform:"scaleX(.92)"},{opacity:1,transform:"none"}],{d:520,l:base+160+i*70,e:SP}); });
    draw(root,base+150); if(!LITE) grids(root,base+120);
    $$("img",root).forEach(function(im){ if(seen.has(im)||im.complete||skip(im)||im.closest(ICON)) return; seen.add(im);
      im.addEventListener("load",function(){ A(im,[{opacity:0,transform:"scale(1.05)"},{opacity:1,transform:"none"}],{d:620,f:"none"}); },{once:true}); });
  }
  function shine(b){ if(CALM||!b||!b.isConnected||D.hidden) return; b.classList.remove("m83sh"); void b.offsetWidth; b.classList.add("m83sh"); setTimeout(function(){ b.classList.remove("m83sh"); },1200); }
  var IO=null;
  try{ IO=new IntersectionObserver(function(es){ es.forEach(function(en){ if(!en.isIntersecting) return; var t=en.target; IO.unobserve(t);
    var f=t.__m83f; if(f) A(t,f.f(t.__m83i||0),{d:f.d||540,e:f.e}); decorate(t,80); }); },{rootMargin:"0px 0px -6% 0px"}); }catch(e){}
  function reveal(el,f,i){ if(!IO||seen.has(el)) return false; seen.add(el); el.__m83f=f; el.__m83i=i||0; IO.observe(el); return true; }

  /* ------------------------------------------------------------ 3D jhukaav (sirf chune hue card) */
  function tilt(el,max,mouseOnly){
    if(CALM||LITE||!el||el.__m83t) return; if(mouseOnly&&!(W.matchMedia&&W.matchMedia("(hover:hover)").matches)) return; el.__m83t=1; max=max||7; var raf=0, rx=0, ry=0;
    function ap(){ raf=0; el.style.transform="perspective(800px) rotateX("+rx.toFixed(2)+"deg) rotateY("+ry.toFixed(2)+"deg)"; }
    el.addEventListener("pointermove",function(e){ if(e.pointerType==="touch"&&!el.__m83pd) return; var r=el.getBoundingClientRect(); var x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      ry=x*max; rx=-y*max; el.style.transition="transform .12s ease-out"; if(!raf) raf=requestAnimationFrame(ap); },{passive:true});
    el.addEventListener("pointerdown",function(){ el.__m83pd=1; },{passive:true});
    function off(){ el.__m83pd=0; rx=ry=0; el.style.transition="transform .6s "+SP; el.style.transform=""; }
    el.addEventListener("pointerleave",off,{passive:true}); el.addEventListener("pointerup",off,{passive:true}); el.addEventListener("pointercancel",off,{passive:true});
  }


  /* ------------------------------------------------------------ SVG rekha khud bane (anime.js wala idea, apna code) */
  function draw(root,base){ if(CALM) return; $$("svg path[stroke],svg path[fill=none],svg circle[stroke],svg polyline",root).slice(0,12).forEach(function(pth,i){
      if(seen.has(pth)||skip(pth)) return; seen.add(pth); var L=0; try{ L=pth.getTotalLength(); }catch(e){} if(!(L>4)) return;
      pth.style.strokeDasharray=L; A(pth,[{strokeDashoffset:L},{strokeDashoffset:0}],{d:900,l:(base||0)+i*70,e:"cubic-bezier(.65,0,.35,1)"});
      setTimeout(function(){ pth.style.strokeDasharray=""; },(base||0)+i*70+950); }); }
  /* ------------------------------------------------------------ grid: beech se bahar ki taraf (anime.js "stagger from center" jaisa idea) */
  function grid(box,base,kf){
    var ks=Array.prototype.slice.call(box.children).filter(function(k){ return k.nodeType===1&&!seen.has(k); }); if(ks.length<4) return false;
    var rs=ks.map(function(k){ return k.getBoundingClientRect(); }), cx=0, cy=0; rs.forEach(function(r){ cx+=r.left+r.width/2; cy+=r.top+r.height/2; }); cx/=rs.length; cy/=rs.length;
    var md=1; rs.forEach(function(r){ md=Math.max(md,Math.hypot(r.left+r.width/2-cx,r.top+r.height/2-cy)); });
    ks.forEach(function(k,i){ seen.add(k); var r=rs[i], d=Math.hypot(r.left+r.width/2-cx,r.top+r.height/2-cy)/md;
      A(k,(kf||function(){ return [{opacity:0,transform:"scale(.5) rotate(-6deg)"},{opacity:1,transform:"scale(1.06)",offset:.7},{opacity:1,transform:"none"}]; })(i),{d:620,l:(base||0)+Math.round(d*320),e:"ease-out"}); });
    return true;
  }
  function grids(root,base){ var n=0; $$("*",root).some(function(el){ if(n>=3) return true; if(el.children.length<4||el.children.length>40||skip(el)) return false;
      var d=getComputedStyle(el).display; if(d==="grid"||d==="inline-grid"){ if(grid(el,base)) n++; } return false; }); }

  /* ------------------------------------------------------------ fluid chamak (sirf website / bio page; Mini App me nahi) */
  function fluid(host,p){
    p=p||{}; if(CALM||LITE||!host||host.__m83fl) return; host.__m83fl=1;
    try{ var tc=D.createElement("canvas"); if(!(tc.getContext("webgl2")||tc.getContext("webgl"))) return; }catch(e){ return; }
    function go(){
      if(!W.ASBFluid||!host.isConnected) return; var cv=mk("canvas","m83fluid");
      cv.style.cssText=(p.fixed?"position:fixed;":"position:absolute;")+"left:0;top:0;width:100%;height:100%;z-index:"+(p.z!=null?p.z:-1)+";pointer-events:none;opacity:0;transition:opacity 1.2s ease";
      if(!p.fixed){ if(getComputedStyle(host).position==="static") host.style.position="relative"; host.style.isolation="isolate"; }
      if(p.after&&p.after.parentNode===host) host.insertBefore(cv,p.after.nextSibling); else host.insertBefore(cv,host.firstChild);
      var mob=/Mobi|Android/i.test(N.userAgent||""), bc=p.back||[13,10,36];
      var cfg={SIM_RESOLUTION:mob?64:112,DYE_RESOLUTION:mob?384:768,CAPTURE_RESOLUTION:256,DENSITY_DISSIPATION:p.dd||1.3,VELOCITY_DISSIPATION:p.vd||.45,PRESSURE:.6,PRESSURE_ITERATIONS:mob?10:16,
        CURL:p.curl||24,SPLAT_RADIUS:p.r||.24,SPLAT_FORCE:5200,SHADING:!mob,COLORFUL:false,COLOR_UPDATE_SPEED:10,PAUSED:false,BACK_COLOR:{r:bc[0],g:bc[1],b:bc[2]},TRANSPARENT:true,
        BLOOM:false,BLOOM_ITERATIONS:8,BLOOM_RESOLUTION:256,BLOOM_INTENSITY:.8,BLOOM_THRESHOLD:.6,BLOOM_SOFT_KNEE:.7,SUNRAYS:false,SUNRAYS_RESOLUTION:196,SUNRAYS_WEIGHT:1,
        HUES:p.hues||[.75,.8,.12,.93],INTENSITY:p.k||.14,IDLE_MS:p.idle||9000};
      var api; try{ api=W.ASBFluid(cv,cfg); }catch(e){ cv.remove(); return; }
      requestAnimationFrame(function(){ cv.style.opacity=String(p.op||.8); });
      var inView=true; try{ new IntersectionObserver(function(es){ inView=es[0].isIntersecting; api.visible(inView&&!D.hidden); }).observe(host); }catch(e){}
      D.addEventListener("visibilitychange",function(){ api.visible(inView&&!D.hidden); });
      var tgt=p.fixed?W:host;
      tgt.addEventListener("pointermove",function(e){ if(inView) api.move(e.clientX,e.clientY); },{passive:true});
      tgt.addEventListener("pointerup",function(){ api.up(); },{passive:true});
      tgt.addEventListener("pointerleave",function(){ api.up(); },{passive:true});
      setInterval(function(){ if(inView&&!D.hidden) api.burst(3+((Math.random()*3)|0)); },p.every||10000);
    }
    function load(){ if(W.ASBFluid) return go(); var s=mk("script"); s.src=p.src||"/play/fl83.v83-0-0.js"; s.async=true; s.onload=go; (D.head||H).appendChild(s); }
    (W.requestIdleCallback||function(f){ return setTimeout(f,900); })(function(){ setTimeout(load,300); });
  }
  /* ------------------------------------------------------------ global: press, hilna, busy, galti, toast, chuna hua */
  var lastBtn=null, lastAt=0;
  var CARD=o.cards||".card,.item,.stat,.wcard,.mis-row,.gxsc > div,.gxtrack > *,.au-slide";
  function iconOf(b){ return b.querySelector(".ic,svg,img,i[data-ic],.x2i"); }
  D.addEventListener("pointerdown",function(e){
    var t=e.target; if(!t||!t.closest||skip(t)) return;
    var b=t.closest(BTN+",button,a,summary,[role=button]");
    if(b){ lastBtn=b; lastAt=now(); ripple(e.clientX,e.clientY);
      var ic=iconOf(b); if(ic&&!CALM) A(ic,[{transform:"none"},{transform:"scale(1.22) rotate(-12deg)"},{transform:"scale(.96) rotate(8deg)"},{transform:"none"}],{d:480,f:"none",e:"ease-out"});
      return; }
    var c=t.closest(CARD); if(c&&getComputedStyle(c).cursor==="pointer"){ lastBtn=c; lastAt=now(); ripple(e.clientX,e.clientY); glass(c);
      A(c,[{transform:"none"},{transform:"scale(.982)",offset:.35},{transform:"none"}],{d:420,f:"none",e:SP}); }
  },{passive:true,capture:true});
  D.addEventListener("change",function(e){ var t=e.target; if(!t||skip(t)) return;
    if(t.type==="checkbox"||t.type==="radio"){ var bx=t.parentNode&&t.parentNode.querySelector(".au-box")||t;
      A(bx,[{transform:"scale(.6)"},{transform:"scale(1.18)",offset:.55},{transform:"none"}],{d:460,f:"none",e:"ease-out"}); }
  },true);
  D.addEventListener("toggle",function(e){ var d=e.target; if(!d||d.tagName!=="DETAILS"||!d.open||skip(d)) return;
    Array.prototype.slice.call(d.children).forEach(function(c,i){ if(c.tagName==="SUMMARY") return; A(c,[{opacity:0,transform:"translateY(-8px)"},{opacity:1,transform:"none"}],{d:420,l:i*40}); });
  },true);
  var ERR=o.errors||".err,.authErr,[role=alert],.x2st,.au-err,.ferr";
  var TOAST=o.toast||"#toast", TSHOW=o.toastShow||"show";
  var RX_OK=/(✅|🎉|🎁|✔|✓|💰|🥳|mil gay|ho gaya|lag gaya|jud gay|jud gaya|saved|save ho|copied|copy ho|success|added|bhej diya|double!|claim)/i;
  var RX_BAD=/(❌|⚠️|🚫|⛔|😔|error|galat|nahi hua|nahi mila|fail|wrong|invalid|band hai|limit|baad me try|dobara try)/i;
  function onToast(t){
    var s=t.classList.contains(TSHOW);
    if(!s){ if(t.__m83on){ t.__m83on=false; if(t.classList.contains("m83tok")) t.classList.remove("m83tok"); if(t.classList.contains("m83tbad")) t.classList.remove("m83tbad"); } return; }
    if(t.__m83on) return; t.__m83on=true; var x=t.textContent||"", ok=RX_OK.test(x)&&!RX_BAD.test(x), bad=!ok&&RX_BAD.test(x);
    if(ok) t.classList.add("m83tok"); else if(bad) t.classList.add("m83tbad");
    if(o.toastKF) A(t,o.toastKF(bad),{d:520,f:"none"});
    var b=lastBtn; if(b&&b.isConnected&&now()-lastAt<3500){ if(ok){ b.classList.remove("m83ok"); void b.offsetWidth; b.classList.add("m83ok"); tick(b); setTimeout(function(){ b.classList.remove("m83ok"); },950); }
      else if(bad){ b.classList.remove("m83bad"); void b.offsetWidth; b.classList.add("m83bad"); setTimeout(function(){ b.classList.remove("m83bad"); },500); } }
  }
  function onErr(el){ var x=(el.textContent||"").trim(); if(!x||el.__m83e===x) return; el.__m83e=x;
    A(el,[{opacity:0,transform:"translateY(-6px)"},{opacity:1,transform:"none"}],{d:360});
    var box=el.parentNode, inp=null, k=0; while(box&&box!==D.body&&!inp&&k<3){ inp=box.querySelector&&box.querySelector(INP); box=box.parentNode; k++; }
    var tgt=inp||el; tgt.classList.remove("m83shake"); void tgt.offsetWidth; tgt.classList.add("m83shake"); setTimeout(function(){ tgt.classList.remove("m83shake"); },700); }
  function onBusy(b){
    if(b.disabled){ if(now()-lastAt<1500&&(b===lastBtn||b.contains(lastBtn))&&!b.__m83b){ b.__m83b=1; b.classList.add("m83busy"); if(!CALM&&!b.querySelector(".m83spn")) b.insertBefore(mk("i","m83spn"),b.firstChild); } }
    else if(b.__m83b){ b.__m83b=0; b.classList.remove("m83busy"); var s=b.querySelector(".m83spn"); if(s) s.remove(); }
  }
  var SEL=/\b(on|active|sel|selected|cur)\b/;
  function onSel(el,old){ if(!el.matches||!el.matches("button,[role=tab],.seg > *,.chip,.au-seg > *,.tg")||el.closest("#nav,nav.tabs")) return;
    var was=SEL.test(old||""), isn=SEL.test(el.className||""); if(isn&&!was) A(el,[{transform:"scale(.86)",filter:"brightness(1.4)"},{transform:"scale(1.06)",offset:.55},{transform:"none",filter:"none"}],{d:480,f:"none",e:"ease-out"}); }
  function onFlip(el){ var v=el.textContent; if(el.__m83v===v) return; var first=el.__m83v==null; el.__m83v=v; if(first) return;
    if(LITE&&/cd-s/.test(el.className)) return; A(el,[{opacity:.15,transform:"translateY(-45%) rotateX(70deg)"},{opacity:1,transform:"none"}],{d:340,f:"none"}); }
  var FLIP=o.flip||".cd b,[data-cdt]";

  var pend=[], sched=0, hooks=[];
  function flush(){ sched=0; var list=pend; pend=[]; hooks.forEach(function(h){ try{ h(list); }catch(e){} }); }
  new MutationObserver(function(rs){
    for(var i=0;i<rs.length;i++){ var r=rs[i], t=r.target;
      if(r.type==="attributes"){
        if(r.attributeName==="disabled"&&t.tagName==="BUTTON") onBusy(t);
        else if(r.attributeName==="class"){ if(t.matches&&t.matches(TOAST)) onToast(t); else if(!skip(t)) onSel(t,r.oldValue); }
        continue; }
      if(t.nodeType===1){
        if(t.matches&&t.matches(ERR)) onErr(t);
        else if(t.matches&&t.matches(FLIP)) onFlip(t);
        else if(t.parentNode&&t.parentNode.matches&&t.parentNode.matches(FLIP)) onFlip(t.parentNode);
      }
      var a=r.addedNodes; for(var j=0;j<a.length;j++){ if(a[j].nodeType===1) pend.push(a[j]); }
    }
    if(pend.length&&!sched){ sched=1; requestAnimationFrame(flush); }
  }).observe(D.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["class","disabled"],attributeOldValue:true});

  /* bas ek mukhya button par, kabhi-kabhi roshni (har jagah lagatar nahi) */
  if(!CALM) setInterval(function(){ if(D.hidden) return; var vh=W.innerHeight||700;
    var b=$$(".btn.gold,.au-btn.tg,.au-btn.gold,.lbtn:not(.ghost),.qbtn").filter(function(x){ var r=x.getBoundingClientRect(); return r.height>0&&r.top>0&&r.bottom<vh&&!skip(x); })[0];
    if(b) shine(b); },6500);

  return {A:A,$:$,$$:$$,mk:mk,now:now,seen:seen,decorate:decorate,fluid:fluid,grid:grid,draw:draw,words:words,count:count,reveal:reveal,tilt:tilt,shine:shine,ripple:ripple,glass:glass,tick:tick,
    skip:skip,hook:function(f){ hooks.push(f); },CALM:CALM,LITE:LITE,SP:SP,OUT:OUT,BTN:BTN};
}
