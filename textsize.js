/* Tekstgrootte, overgenomen van willemvroom.com/textsize.js (zelfde stappen, opslag en gedrag). */
(function(){
var S=[87.5,100,112.5,125,137.5,150],K="wv-textsize",d=document.documentElement,nl=(d.lang||"nl").slice(0,2)!=="en";
var L=nl?["Tekstgrootte","Kleinere tekst","Grotere tekst"]:["Text size","Smaller text","Larger text"];
function get(){try{var v=parseFloat(localStorage.getItem(K));return S.indexOf(v)>-1?v:100}catch(e){return 100}}
function set(v){d.style.fontSize=v===100?"":v+"%";try{v===100?localStorage.removeItem(K):localStorage.setItem(K,v)}catch(e){}}
set(get());
function css(){if(document.getElementById("ts-css"))return;var s=document.createElement("style");s.id="ts-css";s.textContent=
'body{font-size:.9375rem}'+
'#top>header.wv-head{font-size:14.4px;flex-wrap:nowrap}'+
'#top>header.wv-head,#top>header.wv-head *{white-space:nowrap;overflow-wrap:normal}'+
'.wv-head nav{gap:4px}'+
'#ts{display:inline-flex;align-items:center;margin:0;gap:0}'+
'#ts button,#thm{box-sizing:border-box;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0;border:0;background:none;display:inline-flex;align-items:center;justify-content:center;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}'+
'#ts button{color:#111;font-weight:700;line-height:1}'+
'#ts .ts-s{font-size:11px;justify-content:flex-end;padding-right:9px}#ts .ts-l{font-size:15px;justify-content:flex-start;padding-left:9px}'+
'#ts .ts-sep{width:0;display:inline-flex;justify-content:center;pointer-events:none;color:#111;font-size:14.4px;line-height:1}'+
'html.dark #ts button,html.dark #ts .ts-sep{color:#fff}'+
'#ts button:disabled{opacity:.35;cursor:default}'+
'#ts button:focus-visible,#thm:focus-visible{outline:3px solid #ff2a3a;outline-offset:-3px;border-radius:8px}'+
'.wv-head nav a{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;margin:0 -4px}'+
'#top>header.wv-head{padding-top:14px;padding-bottom:4px}';
document.head.appendChild(s);}
function ui(){var head=document.querySelector(".wv-head");if(!head)return;
 // Normally the control and its CSS (site.css) are already in the page, so nothing shifts; build them only when missing.
 var w=document.getElementById("ts");if(w&&w.dataset.ready)return;
 if(!w){var nav=head.querySelector("nav");if(!nav){nav=document.createElement("nav");head.appendChild(nav);}
 css();
 w=document.createElement("span");w.id="ts";w.setAttribute("role","group");w.setAttribute("aria-label",L[0]);
 w.innerHTML='<button type="button" data-d="-1" aria-label="'+L[1]+'" class="ts-s">A</button><span class="ts-sep" aria-hidden="true">|</span><button type="button" data-d="1" aria-label="'+L[2]+'" class="ts-l">A</button>';
 nav.insertBefore(w,nav.firstChild);}
 w.dataset.ready="1";
 function upd(){var i=S.indexOf(get());w.children[0].disabled=i<=0;w.children[2].disabled=i>=S.length-1;}
 w.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var i=S.indexOf(get())+ +b.getAttribute("data-d");if(i<0||i>=S.length)return;set(S[i]);upd();});
 upd();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ui);else ui();
})();
