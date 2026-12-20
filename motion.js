/* Calm scroll reveals for the homepage. Progressive enhancement: without JS or with reduced motion nothing is hidden.
   GSAP is loaded only after the page has finished loading, so it never competes with the hero or the LCP image. */
(function(){
function load(src,cb){var s=document.createElement("script");s.src=src;s.onload=cb;document.head.appendChild(s);}
function init(){
if(!window.gsap||!window.ScrollTrigger)return;
gsap.registerPlugin(ScrollTrigger);
var mm=gsap.matchMedia();
mm.add({motion:"(prefers-reduced-motion: no-preference)",reduceMotion:"(prefers-reduced-motion: reduce)"},function(ctx){
 if(ctx.conditions.reduceMotion)return;
 // Below-the-fold content only: anything already in view (or scrolled past) is left alone, so the LCP and the hero stay untouched.
 var sel=[".ag20-card","main section .section-title","#werk-aantal","#werk article","#contact > p","footer > div > *"].join(",");
 var vh=window.innerHeight*.88;
 var items=gsap.utils.toArray(sel).filter(function(el){return !el.closest("details")&&el.getBoundingClientRect().top>vh;});
 if(!items.length)return;
 gsap.set(items,{autoAlpha:0,y:22});
 ScrollTrigger.batch(items,{start:"clamp(top 88%)",once:true,onEnter:function(b){
  gsap.to(b,{autoAlpha:1,y:0,duration:.55,ease:"power2.out",stagger:.07,overwrite:true,clearProps:"opacity,visibility,transform"});
 }});
 // Safety net: at the very bottom of the page, show anything still waiting (the last footer lines can sit past the last scroll position).
 ScrollTrigger.create({start:function(){return ScrollTrigger.maxScroll(window)-2;},once:true,onEnter:function(){
  var left=items.filter(function(i){return gsap.getProperty(i,"autoAlpha")<1;});
  if(left.length)gsap.to(left,{autoAlpha:1,y:0,duration:.55,ease:"power2.out",stagger:.07,overwrite:true,clearProps:"opacity,visibility,transform"});
 }});
 // Content reached by keyboard must never stay hidden.
 var reveal=function(e){var t=items.find(function(i){return i.contains(e.target);});if(t)gsap.set(t,{clearProps:"opacity,visibility,transform"});};
 document.addEventListener("focusin",reveal);
 return function(){document.removeEventListener("focusin",reveal);};
});
}
function start(){
 if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 load("/vendor/gsap/gsap.min.js?v=3.15.1",function(){load("/vendor/gsap/ScrollTrigger.min.js?v=3.15.1",init);});
}
if(document.readyState==="complete")start();else window.addEventListener("load",start,{once:true});
})();
