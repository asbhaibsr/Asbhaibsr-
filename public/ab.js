/* Copyright by - @asbhaibsr · All rights reserved. */
/* v63 · 🚫 adblocker pakdo (Asad) — sirf jahan ads hain. Do tarah se jaancho, taaki aam user galti se na ruke:
   1) "chaara" div (ad jaisa naam) — adblocker use chhupa deta hai (do baar jaancho)
   2) ad ki script load nahi hui, jabki net chal raha hai aur hamara apna server jawab de raha hai (DNS wala adblocker)
   Browser ke apne function kabhi nahi badle (v48 wali galti). */
(function(){
  var AB = window.__asbAB = window.__asbAB || { shown:false, scriptFail:0 };
  function bait(){ var d=document.createElement("div"); d.className="adsbox ad-banner textads banner-ads pub_300x250 pub_728x90 text-ad adsbygoogle ad-slot"; d.setAttribute("aria-hidden","true");
    d.style.cssText="position:absolute!important;left:-9999px!important;top:-9999px!important;width:300px!important;height:10px!important;pointer-events:none"; d.innerHTML="&nbsp;"; (document.body||document.documentElement).appendChild(d); return d; }
  function hidden(d){ try{ if(!d.isConnected) return true; var cs=getComputedStyle(d); return d.offsetHeight===0||d.offsetParent===null&&cs.position!=="fixed"||cs.display==="none"||cs.visibility==="hidden"; }catch(e){ return false; } }
  function serverOk(){ return fetch("/health?ab="+Date.now(),{cache:"no-store"}).then(function(r){ return r.ok||r.status<500; }).catch(function(){ return false; }); }
  function show(){
    if(AB.shown) return; AB.shown=true;
    var w=document.createElement("div"); w.id="asbab"; w.setAttribute("role","alertdialog"); w.setAttribute("aria-modal","true");
    w.innerHTML='<div class="abc"><div class="abi">🚫</div><h2>Adblocker mila</h2><p class="abm">Bhai, aapne adblocker laga rakha hai. Ise hata dijiye, tabhi aap ise use kar paoge.</p>'+
      '<p class="abs">Ads se hi ye bilkul free chalta hai. Hum aapse kabhi paise nahi maangte.</p>'+
      '<details><summary>Kaise hataun?</summary><ol><li>Browser me ad rokne wala extension ya "ad block" setting band karo.</li><li>Phone ki <b>Settings → Private DNS</b> me koi ad rokne wala DNS laga ho to use <b>Off</b> ya <b>Automatic</b> karo.</li><li>Browser me "shields" / "tracker blocker" ho to is site ke liye band karo.</li><li>Ad rokne wala app (VPN jaisa) chal raha ho to use band karo.</li></ol></details>'+
      '<button type="button" class="abb">✅ Maine hata diya, dobara check karo</button></div>';
    var st=document.createElement("style"); st.textContent="#asbab{position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;padding:18px;background:rgba(8,5,30,.92);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font:15px/1.55 system-ui,-apple-system,sans-serif;color:#fff}"+
      "#asbab,#asbab *{box-sizing:border-box}#asbab .abc{width:min(100%,420px);max-height:90vh;overflow:auto;background:linear-gradient(160deg,#2a1670,#140b3a);border:1px solid rgba(255,210,63,.4);border-radius:22px;padding:22px 20px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5)}"+
      "#asbab .abi{font-size:46px;line-height:1}#asbab h2{margin:8px 0 6px;font-size:22px;color:#ffd23f}#asbab .abm{font-weight:700;font-size:16px;margin:0 0 8px}#asbab .abs{opacity:.8;font-size:13px;margin:0 0 12px}"+
      "#asbab details{text-align:left;background:rgba(255,255,255,.06);border-radius:14px;padding:8px 12px;margin:0 0 14px}#asbab summary{cursor:pointer;font-weight:700}#asbab ol{margin:8px 0 2px;padding-left:20px;font-size:13px}"+
      "#asbab .abb{width:100%;padding:14px;border:0;border-radius:16px;font:800 16px system-ui,sans-serif;color:#2a1400;background:linear-gradient(#ffe066,#ffb000);box-shadow:0 5px 0 #a85d00;cursor:pointer}#asbab .abb:active{transform:translateY(3px);box-shadow:0 2px 0 #a85d00}";
    document.head.appendChild(st); (document.body||document.documentElement).appendChild(w);
    w.querySelector(".abb").addEventListener("click",function(){ this.disabled=true; this.textContent="⏳ Dobara check ho raha hai…"; location.reload(); });
    try{ if(window.ASBAB_ON) window.ASBAB_ON(); }catch(e){}
  }
  /* opts: { sdkReady: fn -> true jab ad script chal gayi (Mini App), waitMs } */
  AB.check=function(opts){
    opts=opts||{}; if(AB.started) return; AB.started=true;
    var d=bait(), t1=false;
    setTimeout(function(){ t1=hidden(d); },1200);
    setTimeout(function(){
      var baitBad=t1&&hidden(d); try{ d.remove(); }catch(e){}
      var sdkBad=!!(opts.sdkReady&&!opts.sdkReady());
      AB.done=true;
      if(!baitBad&&!sdkBad&&!AB.scriptFail) return;
      if(baitBad) return show();
      /* script nahi chali: pakka karo ki net theek hai (hamara server jawab de) — tabhi adblocker maano */
      if(navigator.onLine===false) return;
      serverOk().then(function(ok){ if(!ok) return;
        if(sdkBad&&opts.retry){ opts.retry(function(loaded){ if(!loaded) show(); }); return; }
        show(); });
    },opts.waitMs||3500);
  };
  AB.scriptError=function(){ AB.scriptFail++; if(AB.done&&!AB.shown&&AB.scriptFail===1&&navigator.onLine!==false) serverOk().then(function(ok){ if(ok) show(); }); };
})();
