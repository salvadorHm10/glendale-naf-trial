/* promo.js — إعلان تصويت خفيف ≤3KB. يقرأ vote/vote-config.json (شبكة أولاً)،
   فشل الجلب أو enabled:false يخفيه صامتاً. لا Firestore ولا اتصال بمشروع التصويت. */
(function(){"use strict";
try{
 if(/\/vote(\/|$)/.test(location.pathname))return;
 var until=+localStorage.getItem("glVotePromoHide")||0;
 if(Date.now()<until)return;
 fetch("vote/vote-config.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(c){
  if(!c||c.enabled===false)return;
  var now=Date.now(),s=Date.parse(c.startAt),e=Date.parse(c.endAt),v=Date.parse(c.revealAt);
  if(!isFinite(s+e+v)||now>v+14*864e5)return;
  var label,target;
  if(now<s){label="يبدأ التصويت بعد";target=s}
  else if(now<e){label="يغلق بعد";target=e}
  else if(now<v){label="تُعلن النتيجة بعد";target=v}
  else{label="اعرف الفائزين";target=0}
  var bar=document.createElement("div");
  bar.setAttribute("role","region");bar.setAttribute("aria-label","إعلان");
  bar.style.cssText="position:relative;z-index:40;display:flex;align-items:center;gap:8px;min-height:44px;max-height:44px;padding:0 10px;background:linear-gradient(90deg,#0a1830,#123a70);color:#f3d98a;font:700 14px/1.3 system-ui,sans-serif;border-bottom:1px solid #c9a227;overflow:hidden";
  var a=document.createElement("a");a.href=c.href||"vote/";
  a.style.cssText="color:inherit;text-decoration:none;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:12px 0";
  var x=document.createElement("button");x.type="button";x.textContent="✕";x.setAttribute("aria-label","إخفاء الإعلان 24 ساعة");
  x.style.cssText="background:none;border:0;color:inherit;font-size:16px;min-width:44px;min-height:44px;cursor:pointer";
  x.onclick=function(){try{localStorage.setItem("glVotePromoHide",String(Date.now()+864e5))}catch(_){}bar.remove()};
  bar.appendChild(a);bar.appendChild(x);
  var head=document.querySelector("header.top-header,header");
  if(head&&head.parentNode)head.parentNode.insertBefore(bar,head.nextSibling);
  else document.body.insertBefore(bar,document.body.firstChild);
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&bar.animate)
    bar.animate([{filter:"brightness(1.6)"},{filter:"brightness(1)"}],{duration:900,iterations:1});
  function tick(){
   if(!target){a.textContent="🏆 "+(c.title||"التصويت")+" — "+label+" ◂";return}
   var d=Math.max(0,target-Date.now()),dd=Math.floor(d/864e5),hh=Math.floor(d%864e5/36e5),mm=Math.floor(d%36e5/6e4);
   a.textContent="🗳 "+(c.title||"صوّت الآن")+" — "+label+" "+(dd?dd+" يوم ":"")+hh+" ساعة "+mm+" دقيقة ◂";
  }
  tick();if(target)setInterval(tick,60000);
 }).catch(function(){});
}catch(_){}
})();
