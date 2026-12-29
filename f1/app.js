(function(){
const EN=location.pathname.includes('/f1/en');const L=(nl,en)=>EN?en:nl;
const TZ={albert_park:'Australia/Melbourne',shanghai:'Asia/Shanghai',suzuka:'Asia/Tokyo',bahrain:'Asia/Bahrain',jeddah:'Asia/Riyadh',miami:'America/New_York',villeneuve:'America/Toronto',monaco:'Europe/Monaco',catalunya:'Europe/Madrid',madring:'Europe/Madrid',red_bull_ring:'Europe/Vienna',silverstone:'Europe/London',spa:'Europe/Brussels',hungaroring:'Europe/Budapest',zandvoort:'Europe/Amsterdam',monza:'Europe/Rome',imola:'Europe/Rome',baku:'Asia/Baku',sepang:'Asia/Kuala_Lumpur',marina_bay:'Asia/Singapore',americas:'America/Chicago',rodriguez:'America/Mexico_City',interlagos:'America/Sao_Paulo',vegas:'America/Los_Angeles',losail:'Asia/Qatar',yas_marina:'Asia/Dubai',portimao:'Europe/Lisbon',istanbul:'Europe/Istanbul',ricard:'Europe/Paris',kyalami:'Africa/Johannesburg'};
const SES=[['FirstPractice','VT1','FP1'],['SecondPractice','VT2','FP2'],['ThirdPractice','VT3','FP3'],['SprintQualifying','Sprintkwalificatie','Sprint Qualifying'],['Sprint','Sprint','Sprint'],['Qualifying','Kwalificatie','Qualifying'],[null,'Race','Race']];
const loc=EN?'en-GB':'nl-NL';
const fmt=(d,tz,o)=>new Intl.DateTimeFormat(loc,{timeZone:tz,...o}).format(d);
const off=(d,tz)=>{const p=new Intl.DateTimeFormat('en-US',{timeZone:tz,timeZoneName:'shortOffset'}).formatToParts(d).find(x=>x.type=='timeZoneName').value;return p.replace('GMT','UTC')=='UTC'?'UTC+0':p.replace('GMT','UTC')};
const W={weekday:'short',day:'numeric',month:'short'};const pd=r=>fmt(new Date(r.start+'T12:00:00Z'),'UTC',W)+' – '+fmt(new Date(r.date+'T12:00:00Z'),'UTC',W);
const wr=(r,tz)=>{const a=r.FirstPractice||r;return fmt(T(a),tz,W)+' – '+fmt(T(r),tz,W)};
const T=s=>new Date(s.date+'T'+(s.time||'12:00:00Z'));
async function get(u){const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw 0;return (await r.json()).MRData}
const LAPS={albert_park:58,shanghai:56,suzuka:53,bahrain:57,jeddah:50,miami:57,imola:63,monaco:78,catalunya:66,madring:57,villeneuve:70,red_bull_ring:71,silverstone:52,spa:44,hungaroring:70,zandvoort:72,monza:53,baku:51,sepang:56,marina_bay:62,americas:56,rodriguez:71,interlagos:71,vegas:50,losail:57,yas_marina:58,istanbul:58,portimao:66},SLAPS={shanghai:19,miami:19,spa:15,americas:19,interlagos:24,villeneuve:23,silverstone:17,zandvoort:24,red_bull_ring:23,losail:19},WL={};
let TR=[],CR={},CN=null;
const CAL='<svg viewBox="0 0 24 24" width=16 height=16 fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round><rect x=3 y=5 width=18 height=16 rx=2 /><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
const SEA=new URLSearchParams(location.search).get('s');const OLD=['2023','2024','2025'].includes(SEA);
const UTZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){return ''}})();
const XT=!!UTZ&&UTZ!=='Europe/Amsterdam';
const XN=XT?(fmt(new Date(),UTZ,{timeZoneName:'short'}).split(' ').slice(1).join(' ')||UTZ):'';
const XH=XT?'<th>'+L('Jouw tijd','Your time')+' ('+XN+')</th>':'';
const TZC=L('Tijden in Nederlandse tijd (NL)','Times in Dutch time (NL)')+(XT?L(' en in jouw tijdzone',' and in your time zone')+' ('+XN+').':'.');
const dnum=s=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(s).map(x=>[x.type,x.value]));return Date.UTC(+p.year,+p.month-1,+p.day)};
const dleft=(ds,now)=>Math.round((Date.UTC(+ds.slice(0,4),+ds.slice(5,7)-1,+ds.slice(8,10))-dnum(new Date(now)))/864e5);
const dtxt=n=>n<=0?L('vandaag','today'):n===1?L('morgen','tomorrow'):L('over ','in ')+n+L(' dagen',' days');

let CALY=null;function calUI(y){const b=document.getElementById('cal');if(!b||CALY===y)return;CALY=y;const f=`willemvroom.nl/f1/f1-${y}.ics`;
 b.innerHTML=`<button type=button class=calb aria-expanded=false>${CAL}<span>${L('Zet in je agenda','Add to calendar')}</span></button><div class=calsheet hidden><a href="webcal://${f}">${L('Abonneren (iPhone/Mac)','Subscribe (iPhone/Mac)')}</a><a href="https://calendar.google.com/calendar/r?cid=webcal://${f}" target=_blank rel=noopener>${L('Google Agenda','Google Calendar')}</a><a href="/f1/f1-${y}.ics?v=20261021-f1x">Download .ics</a><p>${L('Abonneren houdt tijden automatisch bij.','Subscribing keeps times up to date automatically.')}${y=='2027'?' '+L('2027: voorlopige weekenddata, tijden volgen.','2027: provisional weekend dates, times to follow.'):''}</p></div>`;
 const bt=b.querySelector('.calb'),sh=b.querySelector('.calsheet');bt.onclick=()=>{sh.hidden=!sh.hidden;bt.setAttribute('aria-expanded',!sh.hidden)}}
async function load(){let races,src='live';if(SEA!='2023'&&SEA!='2024')calUI(['2025','2027'].includes(SEA)?SEA:'2026');
 try{CR=await (await fetch('/f1/tracks/credits.json?v=20261021-f1x')).json();TR=Object.keys(CR)}catch(e){}
 const swY=y=>{document.getElementById('sw').innerHTML=['2023','2024','2025','2026','2027'].map(x=>(SEA||y)==x?`<b>${x}</b>`:`<a href="?s=${x}">${x}</a>`).join(' ')};swY('2026');
 if(OLD){try{races=(await (await fetch(`/f1/${SEA}.json?v=20261027-sz`)).json()).MRData.RaceTable.Races}catch(e){}
  if(!races||!races.length){races=(await get(`https://api.jolpi.ca/ergast/f1/${SEA}.json?limit=100`)).RaceTable.Races}
  let win={};try{(await (await fetch(`/f1/${SEA}-winners.json?v=20261027-sz`)).json()).MRData.RaceTable.Races.forEach(r=>{win[r.round]=r.Results[0].Driver;WL[r.season+'-'+r.round]=+r.Results[0].laps})}
  catch(e){try{(await get(`https://api.jolpi.ca/ergast/f1/${SEA}/results/1.json?limit=100`)).MRData.RaceTable.Races.forEach(r=>{win[r.round]=r.Results[0].Driver;WL[r.season+'-'+r.round]=+r.Results[0].laps})}catch(e){}}
  let ch=null;try{ch=(await (await fetch(`/f1/${SEA}-champion.json?v=20261027-sz`)).json()).MRData.StandingsTable.StandingsLists[0]}catch(e){try{ch=(await get(`https://api.jolpi.ca/ergast/f1/${SEA}/driverStandings.json`)).StandingsTable.StandingsLists[0]}catch(e){}}
  render(races,win,src);
  if(ch&&+ch.round===races.length){const d=ch.DriverStandings[0];document.getElementById('subt').textContent=L(`Seizoen afgelopen · Wereldkampioen: ${d.Driver.givenName} ${d.Driver.familyName} (${d.points} punten)`,`Season complete · World Champion: ${d.Driver.givenName} ${d.Driver.familyName} (${d.points} points)`)}
  return}
 if(SEA=='2027'){try{races=(await get('https://api.jolpi.ca/ergast/f1/2027.json')).RaceTable.Races}catch(e){}
  if(!races||!races.length){try{races=(await (await fetch('/f1/2027.json?v=20261021-f1x')).json()).MRData.RaceTable.Races;src='prov'}catch(e){}}
  if(!races||!races.length){document.getElementById('list').innerHTML='<p class=sub>'+L('Kalender 2027 nog niet bekend.','2027 calendar not yet published.')+'</p>';return}
  return render(races,{},src)}
 try{races=(await get('https://api.jolpi.ca/ergast/f1/current.json')).RaceTable.Races;
  const last=races[races.length-1];if(!SEA&&new Date()>new Date(T(last).getTime()+864e5)){try{const n=(await get('https://api.jolpi.ca/ergast/f1/'+(+last.season+1)+'.json')).RaceTable.Races;if(n.length)races=n}catch(e){}
   if(races[0].season===last.season){try{const f=(await (await fetch('/f1/'+(+last.season+1)+'.json?v=20261021-f1x')).json()).MRData.RaceTable.Races;if(f&&f.length){races=f;src=f.some(x=>x.provisional)?'prov':'live'}}catch(e){}}}}
 catch(e){races=(await (await fetch('/f1/fallback.json?v=20261021-f1x')).json()).MRData.RaceTable.Races;src='fb'}
 let win={};try{(await get('https://api.jolpi.ca/ergast/f1/'+races[0].season+'/results/1.json?limit=100')).RaceTable.Races.forEach(r=>{win[r.round]=r.Results[0].Driver;WL[r.season+'-'+r.round]=+r.Results[0].laps})}
 catch(e){try{(await (await fetch('/f1/winners.json?v=20261021-f1x')).json()).MRData.RaceTable.Races.forEach(r=>{win[r.round]=r.Results[0].Driver;WL[r.season+'-'+r.round]=+r.Results[0].laps})}catch(e){}}
 if(!SEA){swY(races[0].season);if(!['2023','2024'].includes(races[0].season))calUI(races[0].season)}
 render(races,win,src);
 if(!races.some(r=>T(r).getTime()+2*36e5>Date.now())){try{const y=races[0].season,k=y+'-r'+String(races.length).padStart(2,'0');const st=await (await fetch('/f1/standings/'+k+'.json?v=20261021-f1x')).json();const d=st.d&&st.d[0];
   if(d&&+st.round===races.length)document.getElementById('subt').textContent=L('Seizoen ','Season ')+y+L(' afgelopen · Wereldkampioen: ',' complete · World Champion: ')+d[1]+' ('+d[3]+L(' punten)',' points)')}catch(e){}}}
function provTimes(r,tz){const d0=new Date(r.start+'T12:00:00Z'),day=i=>new Date(d0.getTime()+i*864e5);
 const S=r.sprint?[['VT1','FP1',0],['Sprintkwalificatie','Sprint Qualifying',0],['Sprint','Sprint',1],['Kwalificatie','Qualifying',1],['Race','Race',2]]:[['VT1','FP1',0],['VT2','FP2',0],['VT3','FP3',1],['Kwalificatie','Qualifying',1],['Race','Race',2]];
 const ref=day(2),tbc=L('nog niet bekend','TBC');
 return `<details><summary>${L('Tijden','Times')}</summary><table><tr><th></th><th>${L('Lokaal','Local')} (${off(ref,tz)})</th><th>NL (${off(ref,'Europe/Amsterdam')})</th></tr>${S.map(([nl,en,i])=>`<tr${en=='Race'?' class=race':''}><td>${L(nl,en)}</td><td>${fmt(day(i),'UTC',W)}* · ${tbc}</td><td>${tbc}</td></tr>`).join('')}</table><p class=note>* ${L('Verwacht op basis van het standaard F1-weekendformat; het officiële 2027-schema is nog niet gepubliceerd.','Expected, based on the standard F1 weekend format; the official 2027 schedule has not been published yet.')}</p></details>`}
function testCard(){const dd=['24','25','26','27'].map((d,i)=>`<tr><td>${L('Dag','Day')} ${i+1}</td><td>${fmt(new Date(`2027-02-${d}T12:00:00Z`),'UTC',{weekday:'short',day:'numeric',month:'short'})} · ${L('nog niet bekend','TBC')}</td><td>${L('nog niet bekend','TBC')}</td></tr>`).join('');
 return `<article class=test id=rT><div class=h><span class=rd>T</span><a class=ical href="/f1/ics/2027-test.ics?v=20261021-f1x" aria-label="${L('In agenda','Add to calendar')}" title="${L('In agenda','Add to calendar')}">${CAL}</a><div><h2>${L('Wintertest','Pre-season testing')}</h2><p>Bahrain International Circuit · Sakhir, Bahrain</p></div></div><p class=prov>${fmt(new Date('2027-02-24T12:00:00Z'),'UTC',W)} – ${fmt(new Date('2027-02-27T12:00:00Z'),'UTC',W)} · ${L('Bron','Source')}: FIA / formula1.com</p>
 <details><summary>${L('Tijden','Times')}</summary><table><tr><th></th><th>${L('Lokaal','Local')} (${off(new Date('2027-02-25T12:00:00Z'),'Asia/Bahrain')})</th><th>NL (${off(new Date('2027-02-25T12:00:00Z'),'Europe/Amsterdam')})</th></tr>${dd}</table></details>${TR.includes('bahrain')?`<details class=trk data-c="bahrain"><summary>${L('Plattegrond','Circuit map')}</summary><div class=tb></div></details>`:''}</article>`}
function jump(id){const a=document.getElementById(id);if(!a)return;const g=a.closest('details');if(g&&!g.open)g.open=true;requestAnimationFrame(()=>{a.scrollIntoView({behavior:'smooth',block:'start'});a.classList.remove('flash');void a.offsetWidth;a.classList.add('flash');setTimeout(()=>a.classList.remove('flash'),2200)})}
let LASTPAST=null;
function stdBlock(r,past,isN){if(r.season=='2027'||r.provisional)return'';if(past)return`<details class=std data-k="${r.season}-r${String(r.round).padStart(2,'0')}" data-api="${r.season}/${r.round}"><summary>${L('Stand','Standings')}</summary><div class=sb></div></details>`;
 if(isN&&LASTPAST)return`<details class=std data-k="${LASTPAST}" data-api="${r.season}/${+LASTPAST.slice(6)}"><summary>${L('Stand','Standings')}</summary><p class=note>${L('Stand vóór deze race','Standings before this race')}</p><div class=sb></div></details>`;return''}
function ptsBlock(r){if(+r.season<2025)return"";const sp=!!(r.Sprint||r.sprint),R=[25,18,15,12,10,8,6,4,2,1],S=[8,7,6,5,4,3,2,1],row=(a,n)=>a.map((p,i)=>`<li><span>P${i+1}</span>${p}</li>`).join('');
 return`<details class=pts><summary>${L('Punten','Points')}</summary><div class=pb><b>Race</b><ol>${row(R)}</ol>${sp?`<b>Sprint</b><ol>${row(S)}</ol>`:''}<p class=mx>${L('Max. per coureur dit weekend','Max. per driver this weekend')}: <strong>${sp?33:25}</strong></p><p class=note>${L('Geen punt meer voor de snelste ronde.','No point for fastest lap.')}${r.season=='2027'?' '+L('2027: onder voorbehoud van het FIA-reglement.','2027: subject to the FIA regulations.'):''}</p></div></details>`}
const STC={};async function stData(k,api){if(STC[k])return STC[k];try{const v=sessionStorage.getItem('f1st-'+k);if(v)return STC[k]=JSON.parse(v)}catch(e){}
 let o=null;try{const r=await fetch(`/f1/standings/${k}.json?v=20261021-f1x`);if(r.ok)o=await r.json()}catch(e){}
 if(!o){try{const[d,c]=await Promise.all(['driverStandings','constructorStandings'].map(t=>get(`https://api.jolpi.ca/ergast/f1/${api}/${t}.json?limit=100`)));const D=d.StandingsTable.StandingsLists[0],C=c.StandingsTable.StandingsLists[0];
  if(D&&C)o={d:D.DriverStandings.map(x=>[x.positionText||x.position,x.Driver.givenName+' '+x.Driver.familyName,(x.Constructors||[]).slice(-1)[0]?.name||'',x.points]),c:C.ConstructorStandings.map(x=>[x.positionText||x.position,x.Constructor.name,x.points])}}catch(e){}}
 if(o){STC[k]=o;try{sessionStorage.setItem('f1st-'+k,JSON.stringify(o))}catch(e){}}return o}
async function openStd(d){if(d.dataset.l)return;d.dataset.l=1;const b=d.querySelector('.sb');b.innerHTML='<p class=note>…</p>';const o=await stData(d.dataset.k,d.dataset.api);
 if(!o){b.innerHTML=`<p class=note>${L('Stand niet beschikbaar.','Standings unavailable.')}</p>`;delete d.dataset.l;return}
 const li=(a,t)=>a.map((x,i)=>`<li${i<3?' class=top':''}><span>${x[0]}</span><em>${x[1]}${t&&x[2]?` <small>${x[2]}</small>`:''}</em><b>${x[x.length-1]}</b></li>`).join('');
 b.innerHTML=`<h4>${L('Coureurs','Drivers')}</h4><ol>${li(o.d,1)}</ol><h4>${L('Teams','Constructors')}</h4><ol>${li(o.c,0)}</ol><p class=note>Jolpica-F1</p>`}
function resBlock(r,past){if(!past||r.season=='2027'||r.provisional)return'';return`<details class=res data-k="${r.season}-r${String(r.round).padStart(2,'0')}" data-api="${r.season}/${r.round}"><summary>${L('Uitslag','Result')}</summary><div class=sb></div></details>`}
async function resData(k,api){let o=null;try{const r=await fetch(`/f1/results/${k}.json?v=20261027-sz`);if(r.ok)o=await r.json()}catch(e){}
 if(!o){try{const x=(await get(`https://api.jolpi.ca/ergast/f1/${api}/results.json?limit=40`)).RaceTable.Races[0],R=x.Results,f=R.find(y=>y.FastestLap&&y.FastestLap.rank=='1');
  o={r:R.map(y=>[y.positionText,y.Driver.givenName+' '+y.Driver.familyName,y.Constructor.name,(y.Time&&y.Time.time)||y.status,y.points]),fl:f?[f.Driver.givenName+' '+f.Driver.familyName,f.FastestLap.Time.time,f.FastestLap.lap]:null}}catch(e){}}return o}
document.addEventListener('toggle',async e=>{const d=e.target;if(!d.classList||!d.classList.contains('res')||!d.open||d.dataset.l)return;d.dataset.l=1;const b=d.querySelector('.sb');b.innerHTML=`<p class=note>${L('Laden…','Loading…')}</p>`;
 const o=await resData(d.dataset.k,d.dataset.api);if(!o||!o.r.length){delete d.dataset.l;b.innerHTML=`<p class=note>${L('Uitslag nog niet beschikbaar.','Result not yet available.')}</p>`;return}
 const li=a=>a.map(x=>`<li${/^[123]$/.test(x[0])?' class=top':''}><span>${/^\d+$/.test(x[0])?x[0]:'–'}</span><em>${x[1]} <small>${x[2]} · ${x[3]}</small></em><b>${x[4]}</b></li>`).join('');
 b.innerHTML=`<ol>${li(o.r.slice(0,3))}</ol>${o.r.length>3?`<details class=resall><summary>${L('Volledige uitslag','Full classification')} (${o.r.length})</summary><ol>${li(o.r.slice(3))}</ol></details>`:''}${o.fl?`<p class=note>⏱ ${L('Snelste ronde','Fastest lap')}: ${o.fl[0]} – ${o.fl[1]} (${L('ronde','lap')} ${o.fl[2]})</p>`:''}<p class=note>${L('Punten rechts','Points on the right')} · ${L('Bron','Source')}: Jolpica-F1</p>`},true);
function qBlock(r,g){if(r.season=='2027'||r.provisional||!r.Qualifying||T(r.Qualifying).getTime()+2*36e5>Date.now())return'';return`<details class=${g?'grid':'qual'} data-api="${r.season}/${r.round}" data-qd="${r.Qualifying.date}"><summary>${g?L('Startgrid','Starting grid'):L('Kwalificatie','Qualifying')}</summary><div class=qb></div></details>`}
document.addEventListener('toggle',async e=>{const d=e.target;if(!d.classList||!d.classList.contains('qual')||!d.open||d.dataset.ok)return;d.dataset.ok=1;const b=d.querySelector('.qb');b.innerHTML=`<p class=note>${L('Laden…','Loading…')}</p>`;
 const ft=s=>{const m=s/60|0,r=(s-m*60).toFixed(3);return m+':'+(r<10?'0':'')+r};let rows=null,src='Jolpica-F1';
 try{const q=(await get(`https://api.jolpi.ca/ergast/f1/${d.dataset.api}/qualifying.json?limit=30`)).RaceTable.Races[0].QualifyingResults;if(q&&q.length)rows=q.map(x=>({p:x.position,n:x.Driver.givenName+' '+x.Driver.familyName,tm:x.Constructor.name,t:x.Q3||x.Q2||x.Q1||'–',q:x.Q3?'Q3':x.Q2?'Q2':x.Q1?'Q1':''}))}catch(x){}
 if(!rows)try{const O='https://api.openf1.org/v1/',j=async u=>{const r=await fetch(O+u);if(!r.ok)throw 0;return r.json()},qd=new Date(d.dataset.qd+'T12:00:00Z'),a=new Date(qd-2*864e5).toISOString().slice(0,10),z=new Date(+qd+2*864e5).toISOString().slice(0,10);
  const ss=await j(`sessions?year=${d.dataset.api.split('/')[0]}&session_name=Qualifying&date_start>=${a}&date_start<${z}`);const k=ss[0].session_key;
  const[res,dr]=await Promise.all([j('session_result?session_key='+k),j('drivers?session_key='+k)]);const D={};dr.forEach(x=>D[x.driver_number]=x);
  if(res.length){src='OpenF1';rows=res.sort((x,y)=>x.position-y.position).map(x=>{const u=D[x.driver_number]||{},du=x.duration||[];let i=du.length-1;while(i>=0&&du[i]==null)i--;
   return{p:String(x.position??'–'),n:u.first_name?u.first_name+' '+u.last_name[0]+u.last_name.slice(1).toLowerCase():'#'+x.driver_number,tm:u.team_name||'',t:i>=0?ft(du[i]):'–',q:i>=0?'Q'+(i+1):''}})}}catch(x){}
 if(!rows){delete d.dataset.ok;b.innerHTML=`<p class=note>${L('Uitslag nog niet beschikbaar.','Result not yet available.')}</p>`;return}
 b.innerHTML=`<table><tr><th>#</th><th>${L('Coureur','Driver')}</th><th>${L('Team','Team')}</th><th>${L('Tijd','Time')}</th></tr>${rows.map(x=>`<tr${x.p=='1'?' class=race':''}><td>${x.p}</td><td>${x.n}</td><td>${x.tm}</td><td>${x.t}${x.q?' ('+x.q+')':''}</td></tr>`).join('')}</table><p class=note>${L('Bron','Source')}: ${src}. ${L('Startgrid kan afwijken door straffen.','Starting grid may differ due to penalties.')}</p>`},true);
document.addEventListener('toggle',async e=>{const d=e.target;if(!d.classList||!d.classList.contains('grid')||!d.open||d.dataset.ok)return;d.dataset.ok=1;const b=d.querySelector('.qb');b.innerHTML=`<p class=note>${L('Laden…','Loading…')}</p>`;
 let rows=null,src='Jolpica-F1';const pl=L('Pitstraat','Pit lane');
 try{const q=(await get(`https://api.jolpi.ca/ergast/f1/${d.dataset.api}/results.json?limit=30`)).RaceTable.Races[0].Results;if(q&&q.length){const a=q.map(x=>({g:+x.grid,n:x.Driver.givenName+' '+x.Driver.familyName,tm:x.Constructor.name}));a.sort((x,y)=>(x.g||99)-(y.g||99));rows=a.map(x=>({p:x.g?String(x.g):pl,n:x.n,tm:x.tm}))}}catch(x){}
 if(!rows)try{const q=(await get(`https://api.jolpi.ca/ergast/f1/${d.dataset.api}/qualifying.json?limit=30`)).RaceTable.Races[0].QualifyingResults;if(q&&q.length){src='Jolpica-F1 ('+L('kwalificatie','qualifying')+')';rows=q.map(x=>({p:x.position,n:x.Driver.givenName+' '+x.Driver.familyName,tm:x.Constructor.name}))}}catch(x){}
 if(!rows)try{const O='https://api.openf1.org/v1/',j=async u=>{const r=await fetch(O+u);if(!r.ok)throw 0;return r.json()},qd=new Date(d.dataset.qd+'T12:00:00Z'),a=new Date(qd-2*864e5).toISOString().slice(0,10),z=new Date(+qd+2*864e5).toISOString().slice(0,10);
  const ss=await j(`sessions?year=${d.dataset.api.split('/')[0]}&session_name=Qualifying&date_start>=${a}&date_start<${z}`);const k=ss[0].session_key;
  const[res,dr]=await Promise.all([j('starting_grid?session_key='+k),j('drivers?session_key='+k)]);const D={};dr.forEach(x=>D[x.driver_number]=x);
  if(res.length){src='OpenF1';rows=res.sort((x,y)=>x.position-y.position).map(x=>{const u=D[x.driver_number]||{};return{p:String(x.position),n:u.first_name?u.first_name+' '+u.last_name[0]+u.last_name.slice(1).toLowerCase():'#'+x.driver_number,tm:u.team_name||''}})}}catch(x){}
 if(!rows){delete d.dataset.ok;b.innerHTML=`<p class=note>${L('Nog niet beschikbaar.','Not available yet.')}</p>`;return}
 b.innerHTML=`<table><tr><th>#</th><th>${L('Coureur','Driver')}</th><th>${L('Team','Team')}</th></tr>${rows.map(x=>`<tr${x.p=='1'?' class=race':''}><td>${x.p}</td><td>${x.n}</td><td>${x.tm}</td></tr>`).join('')}</table><p class=note>${L('Bron','Source')}: ${src}.${src!='Jolpica-F1'?' '+L('Voorlopig; straffen kunnen de grid nog wijzigen.','Provisional; penalties may still change the grid.'):''}</p>`},true);
function lpInfo(r,id){const m=LAPS[id],sm=(r.Sprint||r.sprint)&&SLAPS[id],g=WL[r.season+'-'+r.round],R=L('ronden','laps');if(!m)return'';return`<p class=lpi><span>Race: ${m} ${R}${g&&g<m?` (${L('gereden','completed')}: ${g})`:''}</span>${sm?` · <span>Sprint: ${sm} ${R}</span>`:''}</p>`}
function dur(ms){let s=Math.max(0,ms/1e3|0);const d=s/86400|0,h=s%86400/3600|0,m=s%3600/60|0;return `${d}d ${h}${L('u','h')} ${m}m`}
function heroHTML(races,next,now){
  if(!next)return '';
  const y=races[0].season,c=next.Circuit,tz=TZ[c.circuitId]||'UTC';
  const test=y=='2027'&&dleft('2027-02-27',now)>=0;
  const ics=r=>`/f1/ics/${r.season}-r${String(r.round).padStart(2,'0')}.ics?v=20261021-f1x`;
  const D={weekday:'short',day:'numeric',month:'short'};
  const sp=(next.Sprint||next.sprint)?' <span class=spr>Sprint</span>':'';
  let k,id,title,meta,cd,href,cal,tzl='';
  if(test){
    k=L('Eerstvolgend','Up next');id='rT';title=L('Wintertest','Pre-season testing');
    meta=`Bahrain International Circuit · Sakhir, Bahrain<br>${fmt(new Date('2027-02-24T12:00:00Z'),'UTC',D)} – ${fmt(new Date('2027-02-27T12:00:00Z'),'UTC',D)}`;
    const n=dleft('2027-02-24',now);cd=n>0?L('Wintertest ','Testing ')+dtxt(n):L('Wintertest bezig','Testing under way');
    href='/f1/ics/2027-test.ics?v=20261021-f1x';cal=L('Wintertest in agenda','Add testing to calendar');
  }else{
    k=L('Volgende race','Next race');id='r'+next.round;title=`${next.round}. ${next.raceName.replace('Grand Prix','GP')}`;
    meta=`${c.circuitName} · ${c.Location.locality}, ${c.Location.country}<br>${next.provisional?pd(next):wr(next,tz)}`;
    if(next.provisional)cd=L('Race ','Race ')+dtxt(dleft(next.date,now));
    else{const ms=T(next)-now;cd=ms<=0?L('Race bezig','Race under way'):L('Race over ','Race in ')+dur(ms);
      tzl=`<p class=note>${fmt(T(next),'Europe/Amsterdam',{weekday:'long',day:'numeric',month:'long'})} ${fmt(T(next),'Europe/Amsterdam',{hour:'2-digit',minute:'2-digit'})} ${L('Nederlandse tijd','Dutch time')}${XT?` · ${fmt(T(next),UTZ,{hour:'2-digit',minute:'2-digit'})} ${L('jouw tijd','your time')} (${XN})`:''}</p>`}
    href=ics(next);cal=L('Deze race in agenda','Add this race to calendar');
  }
  const raceLine=test?`<p class=nxr>${L('Eerste race','First race')}: <b>${next.raceName.replace('Grand Prix','GP')}</b>${sp} · ${next.provisional?pd(next):wr(next,tz)} · ${L('race ','race ')}${dtxt(dleft(next.date,now))}</p>`:'';
  return `<section class=nextup aria-labelledby=nxh><p class=nxk id=nxh>${k}</p><h2>${title}${test?'':sp}</h2><p class=nxm>${meta}</p><p class="cd nxcd"${!test&&!next.provisional?` data-t="${T(next).toISOString()}"`:''}>${cd}</p>${tzl}${raceLine}<p class=nxa><button type=button class=nxb data-j="${id}">${test?L('Bekijk wintertest','View testing'):L('Bekijk race','View race')}</button>${['2023','2024'].includes(y)?'':`<a class="nxb sec" href="${href}">${CAL}<span>${cal}</span></a>`}</p><p class=note>${TZC}</p></section>`;
}

async function render(races,win,src){const now=Date.now();const el=document.getElementById('list');
 document.getElementById('season').textContent=races[0].season;
 const next=races.find(r=>T(r).getTime()+2*36e5>now);
 {const lp=races.filter(x=>T(x).getTime()+2*36e5<now).pop();LASTPAST=lp?`${lp.season}-r${String(lp.round).padStart(2,'0')}`:null}
 const card=r=>{const c=r.Circuit,tz=TZ[c.circuitId]||'UTC',past=T(r).getTime()+2*36e5<now,isN=r===next;
  const rows=r.provisional?'':SES.map(([k,nl,en])=>{const s=k?r[k]:r;if(!s)return'';const d=T(s);
   const c=(z,b)=>{const v=`${fmt(d,z,{weekday:'short',day:'numeric',month:'short'})} ${fmt(d,z,{hour:'2-digit',minute:'2-digit'})}`;return `<td>${b?`<b>${v}</b>`:v}</td>`};return `<tr${k?'':' class=race'}><td>${L(nl,en)}</td>${c(tz)}${c('Europe/Amsterdam',1)}${XT?c(UTZ):''}</tr>`}).join('');
  const w=win[r.round];
  return `<article class="${past?'past':''}${isN?' next':''}" id="r${r.round}"><div class=h><span class=rd>${r.round}</span>${["2023","2024"].includes(r.season)?"":`<a class=ical href="/f1/ics/${r.season}-r${String(r.round).padStart(2,'0')}.ics?v=20261021-f1x" aria-label="${L('In agenda','Add to calendar')}: ${r.raceName}" title="${L('In agenda','Add to calendar')}">${CAL}</a>`}<div><h2>${r.raceName.replace('Grand Prix','GP')}${(r.Sprint||r.sprint)?' <span class=spr>Sprint</span>':''}</h2><p>${c.circuitName} · ${c.Location.locality}, ${c.Location.country}</p>${r.provisional?'':`<p class=wk>${wr(r,tz)}</p>`}</div></div>
  ${isN&&!r.provisional?`<p class=cd data-t="${T(r).toISOString()}"></p>`:''}${isN&&r.provisional?`<p class=cd data-d="${r.date}">${L('Race ','Race ')}${dtxt(dleft(r.date,now))}</p>`:''}${past&&w?`<p class=win>${L('Winnaar','Winner')}: ${w.givenName} ${w.familyName}</p>`:''}
  ${r.provisional?`<p class=prov>${pd(r)} · ${r.sprint?'Sprint · ':''}${L('Voorlopig, sessietijden nog niet bekend','Provisional, session times not yet published')}</p>${provTimes(r,tz)}`:`<details${isN?' open':''}><summary>${L('Tijden','Times')}</summary><table><tr><th></th><th>${L('Lokaal','Local')} (${off(T(r),tz)})</th><th>NL</th>${XH}</tr>${rows}</table>
  </details>`}${resBlock(r,past)}${qBlock(r)}${qBlock(r,1)}${stdBlock(r,past,isN)}${ptsBlock(r)}${TR.includes(c.circuitId)?`<details class=trk data-c="${c.circuitId}"><summary>${L('Plattegrond','Circuit map')}</summary><div class=tb></div>${lpInfo(r,c.circuitId)}</details>`:''}</article>`};
 const isPast=r=>T(r).getTime()+2*36e5<now,pr=races.filter(isPast),up=races.filter(r=>!isPast(r));
 el.innerHTML=(races[0].season=='2027'?testCard():'')+(pr.length?`<details class=pastgrp${up.length?'':' open'}><summary>${L('Verreden races','Past races')} (${pr.length})</summary><div class=pastl>${pr.map(card).join('')}</div></details>`:'')+(up.length?card(up[0]):'')+(up.length>1?`<details class=pastgrp><summary>${L('Latere races','Later races')} (${up.length-1})</summary><div class=pastl>${up.slice(1).map(card).join('')}</div></details>`:'');
 {const mp=document.getElementById('nextslot')||document.getElementById('map'),hh=heroHTML(races,next,now);if(mp.id=='nextslot'){mp.innerHTML=hh}else{document.querySelectorAll('.nextup').forEach(x=>x.remove());if(hh)mp.insertAdjacentHTML('beforebegin',hh)}}
 if(src=='prov')document.getElementById('subt').textContent=L('Officiële racedatums; sessietijden volgen zodra ze bekend zijn.','Official race dates; session times will follow once published.');
 if(src=='prov')document.getElementById('note').textContent=L('Bron: officiële kalender 2027 (formula1.com / FIA, 16-09-2026). Voorlopig; tijden volgen later.','Source: official 2027 calendar (formula1.com / FIA, 16 Sep 2026). Provisional; times to follow.');
 if(src=='fb')document.getElementById('note').textContent=L('Live data niet bereikbaar – opgeslagen kalender getoond.','Live data unavailable – showing saved calendar.');

 const cds=[...document.querySelectorAll('.cd[data-t]')];const tick=()=>{cds.forEach(cd=>{const ms=new Date(cd.dataset.t)-Date.now();cd.textContent=ms<=0&&cd.classList.contains('nxcd')?L('Race bezig','Race under way'):L('Race over ','Race in ')+dur(ms)})};tick();setInterval(tick,3e4);
 document.querySelectorAll('.nxb[data-j]').forEach(b=>b.onclick=()=>jump(b.dataset.j));
 initRecap(races)
 el.addEventListener('toggle',e=>{const d=e.target;if(d.classList&&d.classList.contains('std')&&d.open)openStd(d)},true);
 el.addEventListener('toggle',async e=>{const d=e.target;if(!(d.classList&&d.classList.contains('trk')&&d.open&&!d.dataset.l))return;d.dataset.l=1;const tb=d.querySelector('.tb'),id=d.dataset.c,cr=CR[id];
  const cap=`<small><a href="${cr.u}" target=_blank rel=noopener>${cr.a}</a>, ${cr.l}, Wikimedia Commons</small>`;
  try{if(!CN)CN=(await (await fetch('/f1/tracks/corners.json?v=20261021-f1x')).json()).circuits;}catch(x){CN={}}
  try{const tx=await (await fetch(`/f1/tracks/${id}.svg?v=20261021-f1x`)).text();tb.innerHTML='<div class=sv></div><div class=tip hidden></div>'+cap;const sv=tb.querySelector('.sv');sv.innerHTML=tx.replace(/<\?xml[^>]*>|<!DOCTYPE[^>]*>/g,'');
   const g=sv.querySelector('svg');if(!g.getAttribute('viewBox')){const w=parseFloat(g.getAttribute('width')),h=parseFloat(g.getAttribute('height'));if(w&&h)g.setAttribute('viewBox',`0 0 ${w} ${h}`)}g.removeAttribute('width');g.removeAttribute('height');
   const nm=CN[id]||{},tip=tb.querySelector('.tip'),seen=new Set();
   const M=g.getScreenCTM().inverse(),sc=1/g.getScreenCTM().a,P=(x,y)=>{const p=g.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(M)};
   g.querySelectorAll('text').forEach(t=>{const n=t.textContent.trim();if(!/^\d{1,2}$/.test(n)||seen.has(+n))return;let q;try{const tc=t.textContent,k=t.getNumberOfChars();if(!k)return;let i0=tc.search(/\d/),i1=tc.length-1-[...tc].reverse().join('').search(/\d/);if(k!=tc.length){i0=0;i1=k-1}const e0=t.getExtentOfChar(i0),e1=t.getExtentOfChar(i1),m=t.getScreenCTM(),pt=(x,y)=>{const p=g.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(m)},A=pt(e0.x,e0.y),B=pt(e1.x+e1.width,e1.y+e1.height);q={x:Math.min(A.x,B.x),y:Math.min(A.y,B.y),width:Math.abs(B.x-A.x),height:Math.abs(B.y-A.y)}}catch(x){return}if(!q.width)return;const c=P(q.x+q.width/2,q.y+q.height/2);const r=document.createElementNS('http://www.w3.org/2000/svg','circle');
    r.setAttribute('cx',c.x);r.setAttribute('cy',c.y);r.setAttribute('r',Math.max(q.width,q.height,26)/2*sc*1.2);r.setAttribute('fill','transparent');r.setAttribute('class','hit');r.dataset.n=n;g.appendChild(r);seen.add(+n);
    r.addEventListener('click',ev=>{ev.stopPropagation();const q=r.getBoundingClientRect(),o=tb.getBoundingClientRect();tip.innerHTML=`<b>${L('Bocht','Turn')} ${n}</b>${nm[n]?' · '+nm[n]:''}`;tip.hidden=false;tip.style.left=Math.min(Math.max(q.left-o.left+q.width/2,80),o.width-80)+'px';tip.style.top=(q.top-o.top)+'px'})});
   sv.addEventListener('click',()=>tip.hidden=true);
   const ks=Object.keys(nm).filter(k=>seen.has(+k)).sort((a,b)=>a-b);if(ks.length)tb.insertAdjacentHTML('beforeend',`<div class=bl><b>${L('Bochten','Corners')}</b><ol>${ks.map(k=>`<li><span>${k}</span>${nm[k]}</li>`).join('')}</ol></div>`);
  }catch(x){tb.innerHTML=`<img src="/f1/tracks/${id}.svg?v=20261021-f1x" alt="">`+cap}},true);

 (async()=>{try{ await loadMap();if(!L_)return;const map=L_.map('map',{scrollWheelZoom:false,attributionControl:false}).setView([25,10],1);L_.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:''}).addTo(map);L_.control.attribution({prefix:false}).addAttribution('© OpenStreetMap').addTo(map);
 const mk={};races.forEach(r=>{const c=r.Circuit,n=r===next;mk[r.round]=L_.circleMarker([+c.Location.lat,+c.Location.long],{radius:n?8:5,color:n?'#d62828':'#111',fillColor:n?'#d62828':(T(r)<now?'#999':'#111'),fillOpacity:1,weight:n?3:1,className:(n?'mk nx':(T(r)<now?'mk ps':'mk up'))+' mk-r'+r.round}).addTo(map).bindPopup(`<div class=pj data-j="r${r.round}"><b>${r.round}. ${r.raceName}</b><br>${c.circuitName}<em>${L('Bekijk ›','View ›')}</em></div>${r.season=='2027'&&c.circuitId=='bahrain'?`<div class=pj data-j="rT"><b>${L('Wintertest','Pre-season testing')}</b><em>${L('Bekijk ›','View ›')}</em></div>`:''}`)});
 if(RCP)paintMap(RCP);map.on('popupopen',e=>{e.popup.getElement().querySelectorAll('.pj').forEach(b=>b.onclick=()=>{map.closePopup();jump(b.dataset.j)})});
 el.addEventListener('click',e=>{const a=e.target.closest('[data-r]');if(a){const m=mk[a.dataset.r];map.setView(m.getLatLng(),11);m.openPopup()}});}catch(x){console.error(x)}})()
}

  /* ---- Seizoensterugblik voor afgelopen seizoenen (2023-2026) ---- */
  const TC = {
    "Red Bull": ["#3671c6", "#5b8def"],
    McLaren: ["#ff8000", "#ff9a33"],
    Ferrari: ["#e8002d", "#ff4d5e"],
    Mercedes: ["#00a19c", "#27f4d2"],
    "Aston Martin": ["#229971", "#3fbf92"],
    "Alpine F1 Team": ["#2293d1", "#4cb4ee"],
    Williams: ["#1868db", "#64c4ff"],
    "RB F1 Team": ["#6692ff", "#8fb0ff"],
    AlphaTauri: ["#5e8faa", "#7fb0c9"],
    "Haas F1 Team": ["#b6babd", "#d0d3d5"],
    "Alfa Romeo": ["#c92d4b", "#e0566f"],
    Sauber: ["#52e252", "#6ff06f"],
    Audi: ["#f50537", "#ff4d6d"],
    "Cadillac F1 Team": ["#909090", "#b8b8b8"],
  };
  const tc = (t) => (TC[t] || ["#8a8a8a", "#aaaaaa"]).join(" ");
  const tcv = (t) => { const c = TC[t] || ["#8a8a8a", "#aaaaaa"]; return `light-dark(${c[0]},${c[1]})`; };
  const tshort = (t) => t.replace(/ F1 Team$/, "");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let RCP = null;
  const pad2 = (n) => String(n).padStart(2, "0");
  async function jget(u) { const r = await fetch(u); if (!r.ok) throw 0; return r.json(); }
  async function cached(k, fn) {
    try { const v = sessionStorage.getItem(k); if (v) return JSON.parse(v); } catch (e) {}
    const o = await fn();
    if (o) try { sessionStorage.setItem(k, JSON.stringify(o)); } catch (e) {}
    return o;
  }
  async function recapData(y, n) {
    const rounds = Array.from({ length: n }, (_, i) => i + 1);
    const res = await Promise.all(rounds.map((i) => jget(`/f1/results/${y}-r${pad2(i)}.json?v=20261027-sz`).catch(() => null)));
    let st = null, fin = null, cc = null;
    if (y === "2025" || y === "2026") {
      st = await Promise.all(rounds.map((i) => jget(`/f1/standings/${y}-r${pad2(i)}.json?v=20261021-f1x`).catch(() => null)));
      if (st.some((x) => !x)) st = null;
    }
    if (st) {
      st = { rounds: st.map((x) => x.d), c: st[st.length - 1].c };
      fin = st.rounds[n - 1];
      cc = st.c && st.c[0];
    } else {
      // 2023/2024: eindstand coureurs uit lokaal YYYY-champion.json; constructeurs via één verzoek aan Jolpica (al gebruikte bron)
      try {
        const ch = await jget(`/f1/${y}-champion.json?v=20261027-sz`);
        const L0 = ch.MRData.StandingsTable.StandingsLists[0];
        if (L0 && +L0.round === n) fin = L0.DriverStandings.map((x) => [x.positionText || x.position, x.Driver.givenName + " " + x.Driver.familyName, (x.Constructors || []).slice(-1)[0]?.name || "", x.points, x.wins]);
      } catch (e) {}
      try {
        cc = await cached("f1rcp-cc-" + y, async () => {
          const cs = await get(`https://api.jolpi.ca/ergast/f1/${y}/constructorStandings.json?limit=100`);
          const x = cs.StandingsTable.StandingsLists[0].ConstructorStandings[0];
          return [x.position, x.Constructor.name, x.points, x.wins];
        });
      } catch (e) { cc = null; }
    }
    return { y, n, res, st, champ: fin, cc };
  }
  function lineChart(st, n) {
    const last = st.rounds[n - 1];
    if (!last) return "";
    const top = last.slice(0, 4);
    const W = 360, H = 210, ml = 32, mr = 10, mt = 10, mb = 24;
    const maxP = Math.max(...top.map((d) => +d[3]), 1);
    const step = maxP > 600 ? 200 : maxP > 300 ? 100 : 50;
    const yMax = Math.ceil(maxP / step) * step;
    const X = (i) => ml + ((i - 1) / Math.max(1, n - 1)) * (W - ml - mr);
    const Y = (p) => mt + (1 - p / yMax) * (H - mt - mb);
    let g = "";
    for (let p = 0; p <= yMax; p += step) g += `<line x1=${ml} x2=${W - mr} y1=${Y(p).toFixed(1)} y2=${Y(p).toFixed(1)} class=rcg /><text x=${ml - 6} y=${(Y(p) + 4).toFixed(1)} text-anchor=end class=rca>${p}</text>`;
    const xt = [1, Math.round(n / 4), Math.round(n / 2), Math.round((3 * n) / 4), n].filter((v, i, a) => a.indexOf(v) === i);
    xt.forEach((i) => (g += `<text x=${X(i).toFixed(1)} y=${H - 10} text-anchor=middle class=rca>${i}</text>`));
    const lines = top.map((d, k) => {
      const pts = [];
      for (let i = 1; i <= n; i++) {
        const row = (st.rounds[i - 1] || []).find((x) => x[1] === d[1]);
        pts.push(`${X(i).toFixed(1)},${Y(row ? +row[3] : 0).toFixed(1)}`);
      }
      const dash = ["", "6 4", "2 4", "10 4 2 4"][k];
      return `<polyline points="${pts.join(" ")}" fill=none stroke="${tcv(d[2])}" stroke-width=3 stroke-linejoin=round stroke-linecap=round${dash ? ` stroke-dasharray="${dash}"` : ""} />`;
    }).join("");
    const legend = top.map((d, k) => { const dash = ["", "6 4", "2 4", "10 4 2 4"][k]; return `<li><svg class=rck viewBox="0 0 28 8" width=28 height=8 aria-hidden=true><line x1=1 x2=27 y1=4 y2=4 stroke="${tcv(d[2])}" stroke-width=3 stroke-linecap=round${dash ? ` stroke-dasharray="${dash}"` : ""} /></svg>${esc(d[1])} <small>${esc(tshort(d[2]))} · ${d[3]} ${L("pnt", "pts")}</small></li>`; }).join("");
    const rows = [];
    for (let i = 1; i <= n; i++) rows.push(`<tr><td>${i}</td>${top.map((d) => { const row = (st.rounds[i - 1] || []).find((x) => x[1] === d[1]); return `<td>${row ? row[3] : ""}</td>`; }).join("")}</tr>`);
    const summary = top.map((d) => `${d[1]} ${d[3]}`).join(", ");
    return `<section class="rcard rchart" aria-labelledby=rch><h3 id=rch>${L("Puntenverloop top 4", "Points progression, top 4")}</h3><svg viewBox="0 0 ${W} ${H}" role=img aria-label="${esc(L("Puntenverloop per race voor ", "Points after each round for ") + summary)}">${g}${lines}</svg><ul class=rcl>${legend}</ul><p class=note>${L("Punten na elke race (ronde 1–", "Points after each round (rounds 1–")}${n}).</p><details class=rct><summary>${L("Toon als tabel", "Show as table")}</summary><table><tr><th>${L("Ronde", "Round")}</th>${top.map((d) => `<th>${esc(d[1].split(" ").slice(-1)[0].slice(0, 3).toUpperCase())}</th>`).join("")}</tr>${rows.join("")}</table></details></section>`;
  }
  function bars(title, items, unit) {
    const max = Math.max(...items.map((x) => x[1]), 1);
    return `<section class="rcard rbars"><h3>${title}</h3><ol>${items.map(([name, v, team]) => `<li><span class=rbn>${esc(name)}${team ? ` <small>${esc(tshort(team))}</small>` : ""}</span><span class=rbt aria-hidden=true><span style="width:${((v / max) * 100).toFixed(1)}%;--tc:${tcv(team || name)}"></span></span><b>${v}</b></li>`).join("")}</ol>${unit ? `<p class=note>${unit}</p>` : ""}</section>`;
  }
  function recapHTML(D, races) {
    const { y, n, res, st } = D;
    const ok = res.filter(Boolean);
    if (ok.length < n) return "";
    const wins = {}, teamWins = {}, pods = {}, fls = {}, dteam = {};
    res.forEach((r) => {
      const w = r.r.find((x) => x[0] === "1") || r.r[0];
      wins[w[1]] = (wins[w[1]] || 0) + 1;
      dteam[w[1]] = w[2];
      teamWins[w[2]] = (teamWins[w[2]] || 0) + 1;
      r.r.filter((x) => /^[123]$/.test(x[0])).forEach((x) => { pods[x[1]] = (pods[x[1]] || 0) + 1; dteam[x[1]] = x[2]; });
      if (r.fl) fls[r.fl[0]] = (fls[r.fl[0]] || 0) + 1;
    });
    const srt = (o) => Object.entries(o).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const champ = D.champ && D.champ[0];
    const runner = D.champ && D.champ[1];
    const cc = D.cc;
    const dw = srt(wins), tw = srt(teamWins), dp = srt(pods), df = srt(fls);
    const stat = (v, l) => `<li><b>${v}</b><span>${l}</span></li>`;
    const margin = champ && runner ? +champ[3] - +runner[3] : null;
    const hero = champ ? `<div class=rhero style="--tc:${tcv(champ[2])}"><p class=nxk>${L("Seizoensterugblik", "Season recap")} ${y}</p><p class=rchl>${L("Wereldkampioen", "World Champion")}</p><h2>${esc(champ[1])}</h2><p class=rteam><i aria-hidden=true></i>${esc(champ[2])}</p><ul class=rstats>${stat(champ[3], L("punten", "points"))}${stat(wins[champ[1]] || 0, L("overwinningen", "wins"))}${stat(pods[champ[1]] || 0, L("podia", "podiums"))}${margin !== null ? stat("+" + margin, L("voorsprong op nr. 2", "ahead of P2")) : ""}</ul>${runner ? `<p class=note>${L("Nr. 2", "Runner-up")}: ${esc(runner[1])} (${esc(tshort(runner[2]))}, ${runner[3]})</p>` : ""}</div>` : "";
    const cons = cc ? `<div class="rhero rcons" style="--tc:${tcv(cc[1])}"><p class=rchl>${L("Constructeurskampioen", "Constructors' Champion")}</p><h2>${esc(cc[1])}</h2><ul class=rstats>${stat(cc[2], L("punten", "points"))}${stat(teamWins[cc[1]] || 0, L("overwinningen", "wins"))}</ul></div>` : "";
    const season = `<section class="rcard rseason"><h3>${L("Het seizoen in cijfers", "The season in numbers")}</h3><ul class=rstats>${stat(n, L("races", "races"))}${stat(dw.length, L("verschillende winnaars", "different winners"))}${stat(tw.length, L("winnende teams", "winning teams"))}${dp[0] ? stat(dp[0][1], L("podia, ", "podiums, ") + esc(dp[0][0].split(" ").slice(-1)[0])) : ""}</ul>${df[0] ? `<p class=note>${L("Meeste snelste ronden", "Most fastest laps")}: ${esc(df[0][0])} (${df[0][1]})</p>` : ""}</section>`;
    const wb = bars(L("Overwinningen per coureur", "Wins per driver"), dw.map(([d, v]) => [d, v, dteam[d]]));
    const tb = bars(L("Overwinningen per team", "Wins per team"), tw);
    const chart = st && st.rounds.filter(Boolean).length === n ? lineChart(st, n) : D.champ ? bars(L("Eindstand top 5", "Final standings, top 5"), D.champ.slice(0, 5).map((d) => [d[1], +d[3], d[2]]), L("Punten aan het einde van het seizoen.", "Points at the end of the season.")) : "";
    return `<div class=recap>${hero}${cons}${season}${chart}<div class=rbar2>${wb}${tb}</div></div>`;
  }
  function legendHTML(D) {
    const teams = [];
    D.res.forEach((r) => { if (!r) return; const w = r.r.find((x) => x[0] === "1") || r.r[0]; if (!teams.includes(w[2])) teams.push(w[2]); });
    if (!teams.length) return "";
    return `<ul class=rlegend aria-label="${L("Winnaar per team", "Winner by team")}">${teams.map((t) => `<li><i style="--tc:${tcv(t)}" aria-hidden=true></i>${esc(tshort(t))}</li>`).join("")}</ul>`;
  }
  function paintCards(D) {
    D.res.forEach((r, idx) => {
      if (!r) return;
      const a = document.getElementById("r" + (idx + 1));
      if (!a) return;
      const pod = ["1", "2", "3"].map((p) => r.r.find((x) => x[0] === p)).filter(Boolean);
      if (!pod.length) return;
      a.classList.add("rcc");
      a.style.setProperty("--tc", tcv(pod[0][2]));
      const old = a.querySelector(":scope > .win");
      const html = `<ol class=podium aria-label="${L("Podium", "Podium")}">${pod.map((x) => `<li><span class=pp>${x[0]}</span><span class=pn>${esc(x[1])}</span><small>${esc(tshort(x[2]))}</small></li>`).join("")}</ol>${r.fl ? `<p class=note rfl>⏱ ${L("Snelste ronde", "Fastest lap")}: ${esc(r.fl[0])} – ${esc(r.fl[1])}</p>` : ""}`;
      if (old) old.outerHTML = html; else a.querySelector(".h").insertAdjacentHTML("afterend", html);
    });
  }
  function paintMap(D) {
    D.res.forEach((r, idx) => {
      if (!r) return;
      const w = r.r.find((x) => x[0] === "1") || r.r[0];
      document.querySelectorAll(`#map .mk-r${idx + 1}`).forEach((m) => {
        m.style.setProperty("fill", tcv(w[2]));
        m.style.setProperty("stroke", tcv(w[2]));
        m.classList.add("rcm");
      });
    });
  }
  async function initRecap(races) {
    const y = races[0].season;
    if (!["2023", "2024", "2025", "2026"].includes(y)) return;
    const now = Date.now();
    if (races.some((r) => T(r).getTime() + 2 * 36e5 > now)) return;
    let D;
    try { D = await recapData(y, races.length); } catch (e) { return; }
    const html = recapHTML(D, races);
    if (!html) return;
    RCP = D;
    const slot = document.getElementById("nextslot");
    if (slot) slot.innerHTML = html; else document.getElementById("map").insertAdjacentHTML("beforebegin", html);
    document.getElementById("map").insertAdjacentHTML("afterend", legendHTML(D));
    paintCards(D);
    paintMap(D);
  }

let L_;
function loadMap(){if(L_)return Promise.resolve();
  return new Promise(res=>{const go=()=>{if(window.L){L_=window.L;return res()}
    if(!document.querySelector('link[href*="leaflet.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='/foilassist/leaflet/leaflet.css?v=20261021-f1x';document.head.appendChild(l)}
    const s=document.createElement('script');s.src='/foilassist/leaflet/leaflet.js?v=20261021-f1x';s.onload=()=>{L_=window.L;res()};s.onerror=()=>res();document.head.appendChild(s)};
   const m=document.getElementById('map');
   if('IntersectionObserver' in window&&m){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();go()}},{rootMargin:'300px'});io.observe(m)}else go()})} 
load().catch(e=>{console.error(e);const el=document.getElementById('list');if(el)el.innerHTML='<p class=sub>'+L('Kalender kon niet laden. Probeer het later opnieuw.','Calendar could not load. Please try again later.')+'</p>'});

})();
