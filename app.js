"use strict";
{
// ---- constants and rules (age, training, consent and supervision follow Appendices D, E and L of the proposal) ----
const JOB={monitor:"Hazard monitoring",warn:"Warnings",reg:"Registration",relief:"Relief",info:"Information desk",lead:"Shift lead",evac:"Evacuation",aid:"First aid"};
const ADULT=new Set(["lead","evac","aid"]),ESS=["warn","reg","lead","aid"];
const CREWS=[["Full",["lead","aid","lead","aid","warn","reg","evac","evac","evac","evac","reg","monitor","relief","info"],"All eight jobs run."],
["Lean",["lead","aid","lead","aid","warn","reg","evac","evac","monitor","relief"],"Paused: information desk, night evacuation, second registration desk."],
["Essential",["lead","aid","lead","aid","warn","reg"],"All other posts pass to barangay and city staff."]];
// weekly duties in priority order; days: 0 = Monday
const DUTY={mon1:{n:"Hazard monitoring, Monday to Wednesday",days:[0,1,2]},mon2:{n:"Hazard monitoring, Thursday to Sunday",days:[3,4,5,6]},train:{n:"Training or drill, Saturday",days:[5]},talk:{n:"School talk or event, Friday",days:[4]}};
const FIT={mon1:p=>p.job==="monitor",mon2:p=>p.job==="monitor",train:p=>isAdult(p)&&p.trained,talk:p=>["info","warn"].includes(p.job)};
const WHY={exam:["Exam","E"],work:["Work","W"],away:["Away","A"]};
const ACT={flood:"Flood duty",duty:"Weekly duty",training:"Training",drill:"Drill"};
const SKILL={aid:"First aid",cpr:"CPR and life support",evac:"Evacuation",warn:"Warnings",reg:"Registration",monitor:"Hazard monitoring",lead:"Leading a shift",privacy:"Data privacy briefing"};
const PAPER={id:"Proof of age",privacy:"Privacy consent",conduct:"Code of conduct",insurance:"Insurance",clearance:"Police or NBI clearance"};
const DRILL={call:"Monthly test call",drill:"Drill"};
const ALERT={none:["No alert",["Keep the weekly duties going.","Check that the kit and the printed roster are ready."]],
yellow:["Yellow rainfall warning",["Watch official updates.","Check who is free today. Do not send anyone out."]],
orange:["Orange rainfall warning, or river at 15 m",["Send the standby message and enter the replies.","Propose a crew to the barangay's disaster lead.","No one leaves home until the barangay confirms."]],
red:["Red rainfall warning, or river at 16 m",["Send the crew the barangay has confirmed.","Call in under-18s only if they can arrive by 4 p.m. on dry streets with an escort.","Ask the city for help if the essential crew is not complete."]],
forced:["Forced evacuation, or river at 18 m",["Send the forced evacuation message.","Under-18s already on duty stay inside the centre with the shift adults.","Everyone else waits for the barangay's instruction."]]};
const TASK={Before:{kit:"Check first-aid kit, radios, lights and rain gear",print:"Put a printed roster at the barangay hall",free:"Check who is free this week",centre:"Help the barangay prepare the evacuation centre*"},
During:{standby:"Standby message sent",replies:"Replies entered",confirm:"Disaster lead confirmed the crew*",brief:"Short safety briefing given*",signin:"Everyone on duty signed in",count:"Family count updated every two hours",minors:"Under-18s relieved and home safely by 7 p.m.*"},
After:{out:"Everyone signed out and safe",clean:"Equipment cleaned, counted and returned",review:"Review held within one week",report:"Report given to the barangay*",thanks:"Volunteers thanked"}};
const DAYS=7,DAWN=7,DUSK=19,ARRIVE=16,MINOR_H=8,ADULT_H=12,REST_H=12,MAX_DUTY=2,H=36e5;

// ---- language ----
const FIL=window.PB_FIL||{};window.PB_MISSING=new Set();
let L="en";try{L=localStorage.getItem("pasabantay-lang")==="fil"?"fil":"en"}catch(e){}
const T=(s,v)=>{let o=s;if(L==="fil"){if(Object.hasOwn(FIL,s))o=FIL[s];else if(/[a-z]{2}/i.test(s))window.PB_MISSING.add(s)}return v?o.replace(/\{(\w+)\}/g,(m,k)=>k in v?v[k]:m):o};
const STATIC=[];
{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.data.trim();if(s&&/[a-z]{2}/i.test(s)&&!["SCRIPT","STYLE"].includes(n.parentNode.nodeName)&&n.parentNode.id!=="lang")STATIC.push([n,null,s,n.data])}
document.querySelectorAll("[placeholder],[aria-label]").forEach(e=>["placeholder","aria-label"].forEach(a=>{const s=e.getAttribute(a);if(s&&!/^\d/.test(s))STATIC.push([e,a,s])}))}
function statics(){document.documentElement.lang=L;STATIC.forEach(([n,a,s,raw])=>a?n.setAttribute(a,T(s)):n.data=raw.replace(s,()=>T(s)));$("lang").textContent=L==="fil"?"English":"Filipino";$("lang").lang=L==="fil"?"en":"fil"}
const MN={en:"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "),fil:"Ene Peb Mar Abr May Hun Hul Ago Set Okt Nob Dis".split(" ")};
const DN={en:"Mon Tue Wed Thu Fri Sat Sun".split(" "),fil:"Lun Mar Miy Huw Biy Sab Lin".split(" ")};

// ---- small helpers ----
const $=i=>document.getElementById(i),esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const fold=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); // so "nino" finds "Niño"
const two=n=>String(n).padStart(2,"0"),iso=d=>d.getFullYear()+"-"+two(d.getMonth()+1)+"-"+two(d.getDate());
const day=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)},plus=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const monday=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);return iso(x)};
const ym=s=>{const[a,b]=s.split("-").map(Number);return a*12+b-1},fmt=m=>Math.floor(m/12)+"-"+two(m%12+1);
const nowM=()=>{const d=new Date();return d.getFullYear()*12+d.getMonth()};
const label=m=>MN[L][m%12]+" "+Math.floor(m/12),short=s=>{const d=day(s);return d.getDate()+" "+MN[L][d.getMonth()]};
const wd=s=>DN[L][(day(s).getDay()+6)%7],clock=t=>{const d=new Date(t);return short(iso(d))+", "+two(d.getHours())+":"+two(d.getMinutes())};
const dur=ms=>{const m=Math.max(0,Math.round(ms/6e4));return Math.floor(m/60)+" h "+m%60+" min"};
const opts=(o,f=x=>x)=>Object.entries(o).map(([k,v])=>`<option value="${esc(k)}">${esc(T(f(v)))}</option>`).join("");
const uid=c=>c+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

// ---- people rules ----
const t18=p=>ym(p.birth)+18*12+1;             // counted as 18 from the month after the birth month, so never early
const isAdult=(p,m=nowM())=>m>=t18(p);
const need=(p,m=nowM())=>(m-ym(p.birth))/12<=21&&!p.consent;
function can(p,j,m=nowM()){if(p.job!==j&&p.second!==j&&p.third!==j)return false;if(ADULT.has(j)&&!(isAdult(p,m)&&p.trained))return false;if(j==="lead"&&!p.served)return false;return !need(p,m)}
const usable=p=>Object.keys(JOB).some(j=>can(p,j));
const shift=(s,i)=>{const j=s[i],n=s.slice(0,i).filter(x=>x===j).length;if(j==="lead"||j==="aid")return n?"night":"day";if(j==="evac")return n<2?"day":"night";return"day"};
// bipartite matching, essential posts first. Y: replies by person id; m: month used for ages
let pins={}; // person id -> "lead day", for people signed in to a crew post
function match(ps,slots,Y,m){const at=Array(slots.length).fill(null),lock=new Set();
  slots.forEach((j,s)=>{const p=ps.find(p=>pins[p.id]===j+" "+shift(slots,s)&&can(p,j,m)&&!at.includes(p));if(p){at[s]=p;lock.add(s)}});
  const fits=(p,s)=>{const y=Y[p.id];return can(p,slots[s],m)&&(y==="both"||y===shift(slots,s))};
  const go=(s,seen)=>{for(const p of [...ps].sort((a,b)=>(b.job===slots[s])-(a.job===slots[s]))){if(seen.has(p.id)||!fits(p,s))continue;seen.add(p.id);const k=at.indexOf(p);if(lock.has(k))continue;if(k<0||go(k,seen)){at[s]=p;return true}}return false};
  slots.forEach((_,s)=>{if(!at[s])go(s,new Set())});return at}
// no under-18 is placed unless the day shift lead and day first-aider are both filled
function safe(ps,s,Y,m){const a=match(ps,s,Y,m),ok=["lead","aid"].every(j=>a[s.indexOf(j)]);return ok||a.every(p=>!p||isAdult(p,m))?a:match(ps.filter(p=>isAdult(p,m)),s,Y,m)}
function best(ps,Y=S.yes,m=nowM()){for(const[c,s,w]of CREWS){const a=safe(ps,s,Y,m);if(a.every(Boolean))return{c,s,a,w,ok:true}}const[c,s]=CREWS[2];return{c,s,a:safe(ps,s,Y,m),ok:false}}

// ---- saved data ----
const KEY="pasabantay2",ID=/^[a-z]\w{0,40}$/i,DAY=/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,MONTH=/^\d{4}-(0[1-9]|1[0-2])$/;
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x)?x:{},arr=x=>Array.isArray(x)?x.map(obj):[],str=(x,n)=>typeof x==="string"?x.slice(0,n):"",pick1=(x,o,d)=>Object.hasOwn(o,x)?x:d;
const valid=a=>Array.isArray(a)&&a.every(p=>p&&typeof p.name==="string"&&MONTH.test(p.birth)&&Object.hasOwn(JOB,p.job)&&Object.hasOwn(JOB,p.second)&&(!p.third||Object.hasOwn(JOB,p.third)));
function clean(d){ // accepts old backups (a plain list of people) and new ones; drops anything malformed
  if(Array.isArray(d))d={people:d.map((p,i)=>({...p,id:"b"+i}))};
  d=obj(d);if(!valid(d.people)||!d.people.every(p=>ID.test(p.id)&&!(p.id in {}))||new Set(d.people.map(p=>p.id)).size!==d.people.length)return null;
  const o={v:3,sample:!!d.sample,saved:Number(d.saved)||0,yes:{},no:{},off:{},weeks:{},log:[],hand:[],skills:[],papers:{},drills:[],flood:{alert:pick1(obj(d.flood).alert,ALERT,"none"),done:{}}};
  o.people=d.people.map(p=>({id:p.id,name:str(p.name,40),birth:p.birth,job:p.job,second:p.second,third:p.third||"",busy:str(p.busy,60),leaves:MONTH.test(p.leaves)?p.leaves:"",trained:!!p.trained,served:!!p.served,consent:!!p.consent,reserve:!!p.reserve}));
  const has=new Set(o.people.map(p=>p.id)),any=i=>typeof i==="string"&&ID.test(i)?i:"",known=i=>has.has(i)?i:"";
  for(const i of has){const y=obj(d.yes)[i];if(y===true)o.yes[i]="both";else if(["both","day","night"].includes(y))o.yes[i]=y;else if(obj(d.no)[i]===true)o.no[i]=true;
    for(const[k,r]of Object.entries(obj(obj(d.off)[i])))if(DAY.test(k)&&Object.hasOwn(WHY,r))(o.off[i]??={})[k]=r;
    for(const k in PAPER)if(obj(obj(d.papers)[i])[k])(o.papers[i]??={})[k]=true}
  for(const[w,x]of Object.entries(obj(d.weeks)))if(DAY.test(w))for(const k in DUTY){const y=obj(obj(x)[k]);if(y.who||y.back||y.done)(o.weeks[w]??={})[k]={who:y.done?any(y.who):known(y.who),back:known(y.back),done:!!y.done&&!!any(y.who)}}
  o.log=arr(d.log).filter(l=>any(l.p)&&l.in>0).map(l=>({id:any(l.id)||uid("l"),p:l.p,act:pick1(l.act,ACT,"duty"),in:+l.in,out:l.out>=l.in?+l.out:null,post:/^[a-z]+ (day|night)$/.test(l.post)?l.post:""})).filter(l=>l.out||has.has(l.p));
  o.hand=arr(d.hand).filter(h=>has.has(h.from)&&has.has(h.to)).map(h=>({id:any(h.id)||uid("h"),from:h.from,to:h.to,card:str(h.card,3000),guide:!!h.guide,video:!!h.video,shared:!!h.shared,access:!!h.access}));
  o.skills=arr(d.skills).filter(s=>has.has(s.p)&&Object.hasOwn(SKILL,s.k)&&DAY.test(s.d)).map(s=>({id:any(s.id)||uid("k"),p:s.p,k:s.k,d:s.d,m:Math.min(60,Math.max(1,Math.round(+s.m)||12)),by:str(s.by,60)}));
  o.drills=arr(d.drills).filter(x=>DAY.test(x.d)).map(x=>({id:any(x.id)||uid("d"),t:pick1(x.t,DRILL,"drill"),d:x.d,came:(Array.isArray(x.came)?x.came:[]).filter(any),ready:!!x.ready,wrong:str(x.wrong,200),owner:any(x.owner),fixed:!!x.fixed}));
  for(const p in TASK)for(const k in TASK[p])if(obj(obj(d.flood).done)[k])o.flood.done[k]=true;
  return o}
function sample(){ // fictional team: 8 adults, 10 Grade 12 (one birthday a month from June), 12 Grade 11
  const now=new Date(),sy=now.getMonth()>=5?now.getFullYear():now.getFullYear()-1,J=sy*12+5,o=[],sup=["monitor","warn","reg","relief","info"],N="Ana Ben Carla Dan Ella Fely Gio Hana Ivan Joy Kaye Leo Mia Noel Olive Paolo Queenie Rico Sam Tess Uno Vina Wes Xia Yanni Zed Abby Bong Cely Dado".split(" ");
  const add=(b,job,second,x={})=>o.push({id:"s"+o.length,name:N[o.length],birth:fmt(b),job,second,trained:false,served:false,consent:true,...x});
  ["lead","lead","lead","evac","evac","evac","aid","aid"].forEach((j,i)=>add(J-12*(19+i%5)-i,j,j==="lead"?"aid":j==="aid"?"lead":i%2?"lead":"aid",{trained:true,served:true}));
  for(let i=0;i<10;i++)add(J-18*12+i,sup[i%5],sup[i%5]==="reg"?"warn":"reg",{leaves:fmt(J+10),...(i<2?{trained:true,third:"aid"}:{})});
  for(let i=0;i<12;i++)add(J-17*12+i,sup[(i+2)%5],sup[(i+2)%5]==="reg"?"warn":"reg");
  const w=monday(now),off={},put=(i,ds,r)=>ds.forEach(n=>(off["s"+i]??={})[plus(w,n)]=r),papers={};
  [0,1,3,4,6].forEach(i=>put(i,[3],"work"));put(2,[5,6],"away");[8,13].forEach(i=>put(i,[1,2],"exam"));
  o.forEach((p,i)=>papers[p.id]={id:true,privacy:true,conduct:i%4!==3,insurance:i%5!==4,clearance:i<6});
  const at=(n,h)=>{const d=day(plus(iso(now),-n));d.setHours(h);return +d},last=plus(w,-7),month=n=>plus(iso(now),-n);
  return clean({sample:true,people:o,off,papers,yes:Object.fromEntries([0,1,3,6,7,9,12,15,20,24].map(i=>["s"+i,i<15?"both":"day"])),
    weeks:{[w]:{mon1:{who:"s8",back:"s21"},mon2:{who:"s26",back:"s13"},train:{who:"s5",back:"s7"}},[last]:{mon1:{who:"s21",back:"s26",done:true},mon2:{who:"s13",back:"s8",done:true}}},
    log:[{id:"l1",p:"s8",act:"duty",in:at(2,15),out:at(2,17)},{id:"l2",p:"s6",act:"training",in:at(4,9),out:at(4,12)},{id:"l3",p:"s9",act:"training",in:at(4,9),out:at(4,12)}],
    hand:[{id:"h1",from:"s8",to:"s21",card:"",guide:true,video:false,shared:false}],
    skills:[{id:"k1",p:"s6",k:"aid",d:month(345),m:12,by:"Sample trainer"},{id:"k2",p:"s7",k:"aid",d:month(400),m:12,by:"Sample trainer"},{id:"k3",p:"s0",k:"cpr",d:month(90),m:12,by:"Sample trainer"}],
    drills:[{id:"d1",t:"call",d:month(12),came:[0,1,2,6,7,9,10,20].map(i=>"s"+i),ready:true,wrong:"Two people had no signal",owner:"s1"}]})}
let armed=null;const disarm=()=>{armed=null};
let cur="week",note=null,S=null,gone=null,edit=null,week=monday(new Date()),picked=new Set(),saveOK=true;
try{S=clean(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
let damaged="";try{const r=localStorage.getItem(KEY);if(r&&!S){damaged=r;localStorage.setItem(KEY+"-damaged",r)}}catch(e){}
S??=sample();
const save=(keep)=>{if(!keep)gone=null;try{localStorage.setItem(KEY,JSON.stringify(S));saveOK=true}catch(e){saveOK=false}};
const av=p=>p?`<i class="av" aria-hidden="true">${esc([...p.name][0]?.toUpperCase()??"?")}</i>`:`<i class="av none" aria-hidden="true">?</i>`;
const who=i=>S.people.find(p=>p.id===i),nm=i=>who(i)?.name??T("Former member");
const names=f=>S.people.filter(f).sort((a,b)=>a.name.localeCompare(b.name)),pOpts=(a,none)=>(none?`<option value="">${esc(T(none))}</option>`:"")+a.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("");
const setSel=(id,html)=>{const e=$(id),v=e.value;e.innerHTML=html;if([...e.options].some(o=>o.value===v))e.value=v};

// ---- weekly duties ----
const offOn=(i,d)=>S.off[i]?.[d],dutyDays=(w,k)=>DUTY[k].days.map(n=>plus(w,n)),clash=(w,k,i)=>dutyDays(w,k).find(d=>offOn(i,d));
const monthLoad=(i,w,skip)=>Object.entries(S.weeks).reduce((n,[x,o])=>n+Object.entries(o).filter(([k,y])=>y.who===i&&!(x===w&&k===skip)&&plus(x,DUTY[k].days[0]).slice(0,7)===plus(w,DUTY[skip].days[0]).slice(0,7)).length,0);
const busyIn=(w,k)=>{const u=new Set();Object.entries(S.weeks[w]??{}).forEach(([j,y])=>{if(j!==k){u.add(y.who);u.add(y.back)}});return u};
const left=(p,w)=>!!p.leaves&&ym(p.leaves)<ym(w);
function ranked(w,k,exclude=[],backup=false){const used=busyIn(w,k);exclude.forEach(i=>used.add(i));
  return S.people.filter(p=>!p.reserve&&!used.has(p.id)&&!left(p,w)&&!need(p,ym(w))&&!clash(w,k,p.id)&&(backup||monthLoad(p.id,w,k)<MAX_DUTY)).map(p=>[p,monthLoad(p.id,w,k)]).sort((a,b)=>FIT[k](b[0])-FIT[k](a[0])||a[1]-b[1]||a[0].name.localeCompare(b[0].name)).map(x=>x[0])}
const pick=(...a)=>ranked(...a)[0]?.id??"";
const slot=(w,k)=>(S.weeks[w]??={})[k]??={who:"",back:"",done:false};
function fill(){let miss=[];for(const k in DUTY){const d=slot(week,k);if(d.done)continue;if(!d.who)d.who=pick(week,k,[d.back]);if(d.who&&!d.back)d.back=pick(week,k,[d.who],true);if(!d.who)miss.push(T(DUTY[k].n))}
  return miss.length?T("Everyone free already has a duty. Choose someone yourself for: {x}.",{x:miss.join("; ")}):T("Duties filled. Change any name you like.")}
function swap(k){const d=slot(week,k),old=d.who;if(d.back&&!clash(week,k,d.back)&&!need(who(d.back),ym(week))&&!left(who(d.back),week)&&monthLoad(d.back,week,k)<MAX_DUTY){d.who=d.back;d.back=pick(week,k,[d.who,old],true)}else{const n=pick(week,k,[old,d.back]);if(!n)return T("No one else is free. {a} keeps this duty until you choose someone.",{a:nm(old)});d.who=n;if(d.who&&(!d.back||clash(week,k,d.back)))d.back=pick(week,k,[d.who,old],true)}
  return T("{a} now has this duty.",{a:nm(d.who)})+(d.back?"":" "+T("Choose a new backup."))}
let memo=new Map(),memoP="";
function dayCrew(d){const off=S.people.filter(p=>offOn(p.id,d)).map(p=>p.id),m=ym(d),k=m+"|"+off.join();if(memo.has(k))return memo.get(k); // same month and same people away give the same answer
  const free=S.people.filter(p=>!offOn(p.id,d)),r=best(free,Object.fromEntries(free.map(p=>[p.id,"both"])),m),o={ok:r.ok,c:r.c,rank:r.ok?CREWS.findIndex(x=>x[0]===r.c):3,a:free.filter(p=>isAdult(p,m)&&p.trained&&!need(p,m)).length};memo.set(k,o);return o}
function drawAhead(){const w0=monday(new Date());$("ahead").innerHTML=[1,2,3,4,5,6].map(n=>{const w=plus(w0,n*7),ds=[...Array(DAYS)].map((_,i)=>({d:plus(w,i),...dayCrew(plus(w,i))})),b=[...ds].sort((x,y)=>y.rank-x.rank||x.a-y.a||(x.d<y.d?-1:1))[0],v={d:wd(b.d),n:b.a,c:b.ok?T("largest crew {c}",{c:T(b.c)}):T("no safe crew")};
  return`<li class="tap"><button id="ah-${n}" data-w="${w}"><i class="dot${b.ok?"":" bad"}"></i><span><b>${short(w)} – ${short(plus(w,6))}</b><small class="${b.ok?"":"bad"}">${esc(ds.every(x=>x.rank===b.rank&&x.a===b.a)?T("Every day: {n} trained adults, {c}.",v):T("Weakest day: {d}. {n} trained adults, {c}.",v))}</small></span></button></li>`}).join("")}
function drawWeek(){const pk_=JSON.stringify(S.people);if(pk_!==memoP){memo.clear();memoP=pk_}if(wsub==="free")drawAhead();drawLive();const end=plus(week,6);$("wtitle").textContent=(week===monday(new Date())?T("This week")+": ":"")+short(week)+" – "+short(end);
  const today0=iso(new Date());$("fwk").textContent=$("wtitle").textContent;
  $("duties").innerHTML=Object.keys(DUTY).map((k,i)=>{const d=S.weeks[week]?.[k]??{},c=d.who&&clash(week,k,d.who),b=d.back&&clash(week,k,d.back),out=[];
    if(!d.who)out.push(`<span class="bad">${esc(T("No one assigned"))}</span>`);
    if(who(d.who)&&!d.back&&!d.done)out.push(`<span class="soft">${esc(T("No backup yet"))}</span>`);
    if(c)out.push(`<span class="bad">${esc(T("{a} is not free on {d}: {r}.",{a:nm(d.who),d:wd(c),r:T(WHY[offOn(d.who,c)][0])}))}</span>`);
    if(who(d.who)&&need(who(d.who),ym(week)))out.push(`<span class="bad">${esc(T("{a} needs parental consent first.",{a:nm(d.who)}))}</span>`);
    if(d.who&&d.who===d.back)out.push(`<span class="bad">${esc(T("The backup must be a different person."))}</span>`);
    if(b)out.push(`<span class="bad">${esc(T("Backup {a} is not free on {d}.",{a:nm(d.back),d:wd(b)}))}</span>`);
    if(who(d.who)&&monthLoad(d.who,week,k)>=MAX_DUTY)out.push(`<span class="bad">${esc(T("{a} already has two duties this month.",{a:nm(d.who)}))}</span>`);
    const per=(r,l)=>{const p=who(d[r]);return`<button class="per" id="w-${k}-${r}" data-pick="${k}" data-r="${r}" aria-label="${esc(T(l))}: ${esc(p?p.name:T("No one"))}">${av(p)}<span><small>${esc(T(l))}</small>${esc(p?p.name:d[r]?T("Former member"):T("Choose"))}</span></button>`},[t1,...t2]=T(DUTY[k].n).split(", ");
    return`<div class="card duty"><div class="dh"><div><b>${esc(t1)}</b><small>${esc(t2.join(", "))}</small></div><label class="c"><input type="checkbox" id="w-${k}-done" data-k="${k}" data-r="done"${d.done?" checked":""}${d.who?"":" disabled"}><span>${esc(T("Done"))}</span></label></div><div class="pair">${per("who","Person")}${per("back","Backup")}</div>${note?.k===k&&note.w===week?`<div class="ok" role="status">${esc(note.m)}</div>`:""}${out.map(x=>`<div>${x}</div>`).join("")}${d.who&&(c||monthLoad(d.who,week,k)>=MAX_DUTY)?`<button id="w-${k}-swap" data-swap="${k}" style="width:100%">${esc(T("Find a swap"))}</button>`:""}</div>`}).join("");
  $("days").innerHTML=[...Array(DAYS)].map((_,n)=>{const d=plus(week,n),r=dayCrew(d),a=r.a;
    return`<div class="${r.ok?"":"thin"}${d<today0?" past":d===today0?" now":""}"${d===today0?' aria-current="date"':""}>${wd(d)} ${day(d).getDate()}<b>${a}</b>${r.ok?esc(T(r.c)):`<span class="bad">${esc(T("No safe crew"))}</span>`}</div>`}).join("");
  setSel("of-p",`<option value="">${esc(T("Choose a person"))}</option><option value="*minors">${esc(T("Everyone under 18"))}</option>`+pOpts(names(()=>true)));setSel("of-r",opts(WHY,x=>x[0])+`<option value="free">${esc(T("Free again"))}</option>`);
  $("cal").innerHTML=`<span></span>${[...Array(DAYS)].map((_,n)=>`<span class="h">${wd(plus(week,n))}</span>`).join("")}`+names(()=>true).map(p=>`<span>${esc(p.name)}</span>`+[...Array(DAYS)].map((_,n)=>{const d=plus(week,n),r=offOn(p.id,d);return`<button id="c-${p.id}-${n}" data-p="${p.id}" data-d="${d}" class="${r?"x":""}" aria-label="${esc(p.name)}, ${wd(d)}: ${esc(T(r?WHY[r][0]:"Free"))}">${r?WHY[r][1]:""}</button>`}).join("")).join("");
  const w0=monday(new Date());$("tduty").innerHTML=Object.keys(DUTY).filter(k=>dutyDays(w0,k).includes(today0)).map(k=>{const d=S.weeks[w0]?.[k]??{},p=who(d.who),bad=!p||offOn(d.who,today0);return`<li>${av(p)}<span><b>${esc(T(DUTY[k].n).split(", ")[0])}</b><small class="${bad?"bad":""}">${esc(!p?T("No one assigned"):bad?p.name+": "+T(WHY[offOn(d.who,today0)][0]):p.name+(d.back?" · "+T("Backup")+": "+nm(d.back):""))}</small></span>${p?`<label class="c"><input type="checkbox" id="td-${k}" data-k="${k}"${d.done?" checked":""}><span>${esc(T("Done"))}</span></label>`:`<button data-k="${k}" id="ta-${k}">${esc(T("Assign"))}</button>`}</li>`}).join("")||`<li>${esc(T("No duty today"))}</li>`;
  drawTodo();drawDuty()}
let pk=null;
function drawPick(){const{k,r}=pk,q=fold($("pk-q").value),d=slot(week,k),other=d[r==="who"?"back":"who"],used=busyIn(week,k),fit=ranked(week,k,[other],r==="back"),ok=new Set(fit.map(p=>p.id)),f=p=>fold(p.name).includes(q);
  const why=p=>{const c=clash(week,k,p.id);return need(p,ym(week))?T("Needs parental consent"):left(p,week)?T("Has left the team"):p.id===other?T("Already in this duty"):used.has(p.id)?T("Has another duty this week"):c?T("{r} on {d}",{r:T(WHY[offOn(p.id,c)][0]),d:wd(c)}):T("Already has two duties this month")};
  const row=(p,t,bad)=>`<li class="tap"><button data-to="${p.id}"${need(p,ym(week))||p.id===other?" disabled":""}>${av(p)}<span><b>${esc(p.name)}</b><small class="${bad?"bad":""}">${esc(t)}</small></span>${d[r]===p.id?`<b class="ok">${esc(T("Chosen"))}</b>`:""}</button></li>`,job=p=>T(JOB[p.job]),box=(t,a)=>a.length?`<h3>${esc(T(t))}</h3><ul class="list">${a.join("")}</ul>`:"";
  const top=q?[]:fit.slice(0,3),rest=fit.filter(p=>!top.includes(p)&&f(p)),no=names(p=>!p.reserve&&!ok.has(p.id)&&f(p));
  $("pk-l").innerHTML=box("Suggested",top.map(p=>row(p,job(p))))+box("Also free",rest.map(p=>row(p,job(p))))+box("Not free or already busy",no.map(p=>row(p,why(p),1)))+(d[r]?`<button class="txt danger" data-to="" style="width:100%;margin-top:12px">${esc(T("Leave it empty"))}</button>`:"")+(!top.length&&!rest.length&&!no.length?`<p class="soft" style="margin-top:16px">${esc(T("No one found."))}</p>`:"")}
function openPick(k,r){pk={k,r};$("pk-q").value="";$("d-pick-t").textContent=T(r==="who"?"Who takes this duty?":"Who is the backup?");drawPick();sheet("d-pick")}

// ---- sign-in ----
const on=()=>S.log.filter(l=>!l.out),isNight=t=>{const h=new Date(t).getHours();return h<DAWN||h>=DUSK};
const hours=(i,t,span=24)=>S.log.filter(l=>l.p===i).reduce((s,l)=>s+Math.max(0,Math.min(l.out??t,t)-Math.max(l.in,t-span*H)),0)/H;
const covered=()=>{const a=on().filter(l=>l.act==="flood").map(l=>who(l.p)).filter(Boolean);return a.some(x=>can(x,"lead")&&a.some(y=>y!==x&&can(y,"aid")))};
function blocked(p,act,t=Date.now()){
  if(on().some(l=>l.p===p.id))return T("{a} is already signed in.",{a:p.name});
  if(need(p))return T("{a} needs parental consent first.",{a:p.name});
  if(!isAdult(p)){
    if(act!=="flood"&&["orange","red","forced"].includes(S.flood.alert))return T("During a flood alert, an under-18 may sign in only for flood duty.");
    if(act!=="flood"&&isNight(t))return T("Under-18s cannot start duty between 7 p.m. and 7 a.m.");
    if(act==="flood"&&S.flood.alert==="forced")return T("Forced evacuation: no under-18 may start duty now.");
    if(act==="flood"&&(isNight(t)||new Date(t)>new Date(t).setHours(ARRIVE,0,0,0)))return T("Under-18s can start flood duty only from 7 a.m. to 4 p.m.");
    if(act==="flood"&&!covered())return T("Sign in an adult shift lead and a different adult first-aider before any under-18.");
    if(hours(p.id,t)>=MINOR_H)return T("{a} has already served 8 hours in the last 24.",{a:p.name})}
  else if(act==="flood"){if(isNight(t)&&!p.trained)return T("At night, only trained adults may start flood duty.");const last=S.log.filter(l=>l.p===p.id&&l.act==="flood"&&l.out).sort((a,b)=>b.out-a.out)[0];
    if(hours(p.id,t)>=ADULT_H||(last&&last.out-last.in>=(ADULT_H-1)*H&&t-last.out<REST_H*H))return T("{a} needs 12 hours of rest first.",{a:p.name})}
  return""}
const resting=(p,t=Date.now())=>{if(on().some(l=>l.p===p.id))return false;const last=S.log.filter(l=>l.p===p.id&&l.act==="flood"&&l.out).sort((a,b)=>b.out-a.out)[0];return hours(p.id,t)>=(isAdult(p)?ADULT_H:MINOR_H)||(isAdult(p)&&!!last&&last.out-last.in>=(ADULT_H-1)*H&&t-last.out<REST_H*H)};
function warning(l,t){const p=who(l.p);if(!p)return"";if(need(p))return T("{a} needs parental consent first.",{a:p.name});const h=hours(l.p,t);
  if(!isAdult(p)){if(l.act==="flood"&&!covered())return T("Two adults are no longer covering this shift.");if(S.flood.alert==="forced")return T("Forced evacuation: keep this under-18 inside the centre with the shift adults.");if(isNight(t))return T("It is after 7 p.m. Relieve this under-18 now.");if(h>=MINOR_H)return T("8 hours reached. Relieve now.");if(h>=MINOR_H-1)return T("Close to 8 hours.");return""}
  if(l.act==="flood"&&isNight(t)&&on().filter(x=>x.act==="flood"&&who(x.p)&&isAdult(who(x.p))&&who(x.p).trained).length<2)return T("Two trained adults must work together at night.");
  return h>=ADULT_H?T("12 hours reached. Rest now."):h>=ADULT_H-1?T("Close to 12 hours."):""}
const exposed=()=>on().some(l=>l.act==="flood"&&who(l.p)&&!isAdult(who(l.p)))&&!covered();
const ALARM="An under-18 is on flood duty without a shift lead and a first-aider. Fix this now.";
function enter(p,act,post=""){const m=blocked(p,act);if(!m){S.log.push({id:uid("l"),p:p.id,act,in:Date.now(),out:null,post});commit()}return m}
function drawLive(){const f=S.flood.alert,n=k=>S.people.filter(RF[k][1]).length;$("live").hidden=f==="none"||!S.people.length;if(f==="none")return;const r=crewNow();
  $("live").innerHTML=`<span><b>${esc(T(ALERT[f][0]))}</b><small>${esc(f==="forced"?T("Forced evacuation: send no one"):r.ok?T(r.c+" crew can be proposed"):T("Essential crew is not complete"))}</small><small>${esc(T("{a} said yes, {b} no reply, {c} on flood duty",{a:n("yes"),b:n("wait"),c:on().filter(l=>l.act==="flood").length}))}</small></span>`}
function drawTodo(){const t=Date.now(),d=iso(new Date()),w=monday(new Date()),NM=nowM(),o=[],add=(bad,text,v,s,to)=>o.push({bad,text,v,s,to});
  if(!S.people.length){$("tnow").textContent="";$("more").hidden=true;$("todo").innerHTML=`<li class="tap"><button data-v="people" data-s="team" data-to="d-add"><span>${esc(T("Add your first person"))}</span></button></li>`;return}
  if(exposed())add(1,T(ALARM),"week","on");
  on().forEach(l=>{const m=warning(l,t);if(m&&!(exposed()&&!isAdult(who(l.p))))add(1,nm(l.p)+": "+m,"week","on")});
  for(const k in DUTY)if(dutyDays(w,k).includes(d)){const x=S.weeks[w]?.[k]??{};if(!x.who)add(1,T("{x}: no one assigned.",{x:T(DUTY[k].n).split(", ")[0]}),"week","duty");else if(!x.done&&offOn(x.who,d))add(1,T("{x}: {a} is not free today.",{x:T(DUTY[k].n).split(", ")[0],a:nm(x.who)}),"week","duty")}
  const free=S.people.filter(p=>!offOn(p.id,d)),r=best(free,Object.fromEntries(free.map(p=>[p.id,"both"]))),n=free.filter(p=>isAdult(p)&&p.trained&&!need(p)).length;
  $("tnow").textContent=r.ok?T("{n} trained adults are free today. Largest crew possible: {c}.",{n,c:T(r.c)}):"";if(!r.ok)add(1,T("{n} trained adults are free today. No safe crew is possible.",{n}),"week","free");
  const c=(a,s,...z)=>{if(a)add(0,T(s,{n:a}),...z)};
  c(S.people.filter(need0).length,"Parental consent missing: {n}","people","paper");
  c(S.people.filter(p=>!p.trained&&t18(p)-NM<=6).length,"Turning 18 soon or already 18, not yet trained: {n}","birthdays");
  c(leavers().length,"Leaving within six months without a successor: {n}","people","hand");
  c(latest().filter(s=>due(s)<=d).length,"Expired skills: {n}","people","skill");
  c(S.drills.filter(x=>x.wrong&&!x.fixed).length,"Drill problems not fixed: {n}","records");
  if(stale())add(0,T("No backup in the last 7 days."),"people","back");
  const cut=o.length>4&&!allTodo?3:o.length;$("more").hidden=cut===o.length;$("more").textContent=T("Show {n} more",{n:o.length-cut});
  $("todo").innerHTML=o.slice(0,Math.max(cut,o.filter(x=>x.bad).length)).map(x=>`<li class="tap"><button data-v="${x.v}" data-s="${x.s??""}" data-to="${x.to??""}"><i class="dot${x.bad?" bad":""}"></i><span class="${x.bad?"bad":""}">${esc(x.text)}</span></button></li>`).join("")||`<li><span>${esc(T("Nothing needs attention today."))}</span></li>`}
let allTodo=false;
const need0=p=>need(p),stale=()=>!S.sample&&S.people.length>0&&Date.now()-S.saved>7*864e5;
const leavers=()=>{const paired=new Set(S.hand.map(h=>h.from));return S.people.filter(p=>p.leaves&&ym(p.leaves)-nowM()<=6&&!p.reserve&&!paired.has(p.id))};
function drawDuty(){const t=Date.now(),a=on();setSel("in-p",pOpts(names(p=>!a.some(l=>l.p===p.id)),"Choose a person"));setSel("in-a",opts(ACT));
  $("cover").textContent=exposed()?T(ALARM):"";
  $("onduty").innerHTML=a.map(l=>{const w=warning(l,t);return`<li>${av(who(l.p))}<span><b>${esc(nm(l.p))}</b><small>${esc(T(ACT[l.act]))} · ${dur(t-l.in)}</small>${w?`<span class="bad">${esc(w)}</span>`:""}</span><button id="o-${l.id}" data-out="${l.id}">${esc(T("Sign out"))}</button></li>`}).join("")||`<li><span class="soft">${esc(T("No one is signed in"))}</span></li>`;
  const dt=x=>{const d=new Date(x);return iso(d)+"T"+two(d.getHours())+":"+two(d.getMinutes())};
  if(!$("recent").contains(document.activeElement))$("recent").innerHTML=S.log.filter(l=>l.out).sort((x,y)=>y.out-x.out).slice(0,10).map(l=>`<li><span><b>${esc(nm(l.p))}</b> · ${esc(T(ACT[l.act]))}<br><small>${clock(l.in)} · ${dur(l.out-l.in)}</small></span><span class="row"><input type="datetime-local" id="t-${l.id}" value="${dt(l.out)}" aria-label="${esc(T("Finish time"))}"><button data-fix="${l.id}">${esc(T("Save"))}</button><button class="txt danger" data-rm="${l.id}">${esc(T("Remove"))}</button></span></li>`).join("")||`<li>${esc(T("Nothing yet"))}</li>`}

// ---- flood ----
const crewPool=()=>S.people.filter(p=>S.yes[p.id]&&usable(p)&&!resting(p));
// people who could serve but have not answered; anyone on duty or back from a flood shift in the last 24 hours is left alone
const waiting=p=>usable(p)&&!S.yes[p.id]&&!S.no[p.id]&&!S.log.some(l=>l.p===p.id&&(!l.out||(l.act==="flood"&&Date.now()-l.out<24*H)));
const RF={all:["All",()=>true],wait:["No reply",waiting],yes:["Yes",p=>usable(p)&&!!S.yes[p.id]],no:["Not coming",p=>usable(p)&&!!S.no[p.id]]};
let rf="all",rset=null;const setRf=f=>{rf=f;rset=f==="all"?null:new Set(S.people.filter(RF[f][1]).map(p=>p.id))}; // the list is fixed when a filter is tapped, so names never move under a finger
// who to ask for an empty post: has not answered, is free today and may do this job now
function askFor(r,i){const t=Date.now(),d=iso(new Date()),j=r.s[i],night=shift(r.s,i)==="night",two=["lead","aid"].every(x=>r.a[r.s.indexOf(x)]),late=isNight(t)||new Date(t)>new Date(t).setHours(ARRIVE,0,0,0);
  return S.people.filter(p=>waiting(p)&&can(p,j)&&!resting(p)&&!offOn(p.id,d)&&(isAdult(p)||(!night&&two&&!late))).sort((a,b)=>(b.job===j)-(a.job===j)||a.name.localeCompare(b.name)).slice(0,3)}
const crewNow=()=>{pins=Object.fromEntries(on().filter(l=>l.act==="flood"&&l.post).map(l=>[l.p,l.post]));const r=best(crewPool());pins={};return r};
function drawFlood(){const forced=S.flood.alert==="forced",duty=new Set(on().map(l=>l.p));document.documentElement.dataset.alert=S.flood.alert;
  const DOT={none:"#9aa1a8",yellow:"#f2c200",orange:"#f07d00",red:"#d3261d",forced:"#7d0f0a"};$("alert").innerHTML=Object.entries(ALERT).map(([k,v])=>`<label class="opt"><input type="radio" name="al" id="al-${k}" value="${k}"${S.flood.alert===k?" checked":""}><span>${esc(T(v[0]))}</span><em style="background:${DOT[k]}"></em></label>`).join("");$("alname").textContent=T(ALERT[S.flood.alert][0]);
  const tn=Object.values(TASK).reduce((n,o)=>n+Object.keys(o).length,0);$("tcount").textContent=T("{n} of {t} done",{n:Object.keys(S.flood.done).length,t:tn});$("b-stand").parentElement.hidden=forced;
  $("acts").innerHTML=`<h3>${esc(T("What the team does"))}</h3><ul>${ALERT[S.flood.alert][1].map(x=>`<li>${esc(T(x))}</li>`).join("")}</ul>`;
  $("tasks").innerHTML=Object.entries(TASK).map(([ph,o])=>{const n=Object.keys(o).filter(k=>S.flood.done[k]).length;return`<details id="ph-${ph}"${$("ph-"+ph)?.open??ph==="Before"?" open":""}><summary>${esc(T(ph))} (${n}/${Object.keys(o).length})</summary>${Object.entries(o).map(([k,v])=>`<label class="c"><input type="checkbox" id="k-${k}" data-task="${k}"${S.flood.done[k]?" checked":""}><span>${esc(T(v.replace("*","")))}${v.endsWith("*")?` <small>${esc(T("(adults only)"))}</small>`:""}</span></label>`).join("")}</details>`}).join("");
  const today=iso(new Date()),y=crewPool(),r=crewNow(),ad=y.filter(p=>isAdult(p)&&p.trained).length;
  $("count").textContent=T("{n} said yes: {a} trained adults, {b} support",{n:y.length,a:ad,b:y.length-ad});
  $("rf").innerHTML=Object.entries(RF).map(([k,v])=>`<button id="rf-${k}" data-f="${k}" aria-pressed="${k===rf}">${esc(T(v[0]))} <b>${S.people.filter(v[1]).length}</b></button>`).join("");
  const nw=S.people.filter(waiting).length;$("b-rem").hidden=forced||!nw||!(y.length||Object.keys(S.no).length);$("b-rem").textContent=T("Write a reminder to those who have not replied ({n})",{n:nw});
  $("who").innerHTML=S.people.filter(p=>!rset||rset.has(p.id)).map(p=>{const u=usable(p),yes=u&&S.yes[p.id],o=offOn(p.id,today),main=need(p)?T("Consent missing"):isAdult(p)&&p.trained?T("Adult")+": "+T(JOB[p.job]):T("Support")+": "+T(JOB[ADULT.has(p.job)?p.second:p.job]);
    return`<button id="y-${p.id}" data-id="${p.id}" class="${u&&S.no[p.id]?"no":""}" aria-pressed="${!!yes}"${u?"":" disabled"}>${av(p)}<span>${esc(p.name)}<small>${esc(main)}${resting(p)?" · "+esc(T("Resting")):""}${p.reserve?" · "+esc(T("Reserve")):""}${o?" · "+esc(T("Today"))+": "+esc(T(WHY[o][0])):""}${p.busy?" · "+esc(p.busy):""}${yes?"<br>"+esc(T({day:"Day only",night:"Night only",both:"Day and night"}[yes])):u&&S.no[p.id]?`<br><b>${esc(T("Not coming"))}</b>`:""}</small></span></button>`}).join("")||`<p class="soft">${esc(T("No one in this list."))}</p>`;
  $("cname").textContent=forced?T("Forced evacuation: send no one"):r.ok?T(r.c+" crew can be proposed"):T("Essential crew is not complete");
  $("cwhy").textContent=forced?T("Under-18s already on duty stay inside the centre with the shift adults.")+" "+T("Everyone else waits for the barangay's instruction."):r.ok?T(r.w):T("{n} essential posts are empty. Ask the city disaster office for help now. Under-18s are placed only when two adults cover the day shift.",{n:r.a.filter(x=>!x).length});
  $("posts").innerHTML=forced?"":r.s.map((j,i)=>[j,i]).sort((a,b)=>isNight(Date.now())?(shift(r.s,b[1])==="night")-(shift(r.s,a[1])==="night"):0).map(([j,i])=>{const p=r.a[i],ask=p?[]:askFor(r,i);return`<div><span>${esc(T(JOB[j]))}, ${esc(T(shift(r.s,i)))}${p?"":`<small>${esc(ask.length?T("Not replied yet: {x}",{x:ask.map(x=>x.name).join(", ")}):T("No one left to ask"))}</small>`}</span>${p?`<b>${esc(p.name)}</b>${duty.has(p.id)?`<span class="ok">✓ ${esc(T("On duty"))}</span>`:`<button id="ci-${p.id}" data-in="${p.id}" data-post="${j} ${shift(r.s,i)}" aria-label="${esc(T("Sign in"))} ${esc(p.name)}">${esc(T("Sign in"))}</button>`}`:`<span class="no">${esc(T("Empty"))}</span>`}</div>`}).join("");
  setSel("tpl",opts(Object.fromEntries(Object.entries(TPL).filter(([k])=>!(forced&&["standby","crew","remind"].includes(k)))),x=>x[0]));redraft();drawStep()}
let step=1;
function drawStep(){const none=!S.people.length,f=S.flood.alert==="forced",pg={1:"p-alert",2:"p-who",3:"p-crew",4:"p-msg"};Object.entries(pg).forEach(([n,i])=>$(i).hidden=+n!==step||(none&&(n==="2"||n==="3")));$("p-none").hidden=!(none&&(step===2||step===3));
  for(let n=1;n<5;n++){const b=$("st-"+n);b.className=n<step?"done":"";n===step?b.setAttribute("aria-current","step"):b.removeAttribute("aria-current")}
  $("stepn").textContent=T("Official alert");const to=step===1?(f?4:2):step===2?3:step===3?4:["standby","remind"].includes($("tpl").value)?2:0;$("bar").hidden=!to||none;$("next").dataset.n=to;$("next").textContent=to?T({2:"Enter replies",3:"Check the crew",4:"Write the message"}[to]):"";$("bart").textContent=step===2?$("cname").textContent:""}
function goStep(n){const from=step;step=n;if(n===2&&from!==2&&rf!=="all"){setRf("all");drawFlood()}if(n===4&&from===3&&S.flood.alert!=="forced"&&$("tpl").value!=="crew"){$("tpl").value="crew";draft()}$("m-m").textContent=$("crew-m").textContent="";drawStep();scrollTo(0,0);$("st-"+n).focus({preventScroll:true})}
const TPL={standby:["Standby",()=>T("STANDBY. Reply within 1 hour: 1 for day and night, 2 for day only, 3 for night only, 0 if you cannot. Under-18s: day only. Do not leave home until the barangay confirms.")],
remind:["Reminder to reply",()=>{const a=S.people.filter(waiting).map(p=>p.name);return a.length?T("NO REPLY YET: {x}. Please answer now: 1 for day and night, 2 for day only, 3 for night only, 0 if you cannot. Under-18s: day only. Do not leave home until the barangay confirms.",{x:a.join(", ")}):T("Everyone has replied. Thank you. Do not leave home until the barangay confirms.")}],
crew:["Proposed crew",()=>{const r=crewNow();return(r.ok?T("PROPOSED CREW: {c}. For the barangay disaster lead to confirm.",{c:T(r.c)}):T("ESSENTIAL CREW NOT COMPLETE. City help needed."))+"\n"+r.s.map((j,i)=>`${T(JOB[j])} (${T(shift(r.s,i))}): ${r.a[i]?.name??T("EMPTY")}`).join("\n")+"\n"+T("Report to [place] by [time].")}],
forced:["Forced evacuation",()=>T("FORCED EVACUATION. Under-18s on duty stay inside the centre with the shift adults. Everyone else waits for the barangay's instruction.")],
over:["Stand down",()=>T("STAND DOWN. The barangay has ended this call-out. Sign out with the shift lead and reply SAFE when you are home. Thank you.")],
week:["This week's duties",()=>T("DUTIES, {w}",{w:short(week)+" – "+short(plus(week,6))})+"\n"+Object.keys(DUTY).map(k=>{const d=S.weeks[week]?.[k]??{};return`${T(DUTY[k].n)}: ${d.who?nm(d.who):T("No one")}${d.back?` (${T("Backup")}: ${nm(d.back)})`:""}`}).join("\n")],
train:["Training invitation",()=>T("Hello [name]. You turn 18 soon, so you may start training for adult posts if you wish. It is your choice, and you can keep your support job. Reply YES or NO. Parental consent is needed if you are under 21.")]};
let gen={t:"",n:""};const draft=()=>{const t=$("tpl").value;gen={t,n:TPL[t][1]()};$("msg").value=gen.n};
const redraft=()=>{const t=$("tpl").value;if(gen.t===t&&TPL[t][1]()===gen.n)return;const z=gen.t===t&&t==="crew"?$("msg").value.split("\n").pop():null;draft();if(z!==null)$("msg").value=$("msg").value.replace(/[^\n]*$/,()=>z)}; // keeps the place and time already typed

// ---- birthdays ----
function drawBirth(){const now=new Date(),NM=nowM(),s=now.getMonth()>=5?now.getFullYear():now.getFullYear()-1,J=s*12+5,c=[...Array(12)].map((_,i)=>S.people.filter(p=>isAdult(p,J+i)).length),b=c[0],mx=Math.max(4,...c);
  const late=S.people.filter(p=>t18(p)>J+4&&t18(p)<=J+11).length,tot=c[11]-b;
  $("find").textContent=tot?T("{m} of the {n} members turning 18 this school year do so after the typhoon peak",{n:tot,m:late}):T("No one turns 18 this school year");
  $("cwrap").hidden=!S.people.length;$("chart").setAttribute("aria-label",T("Members aged 18 or over each month")+": "+c.map((n,i)=>MN[L][(5+i)%12]+" "+n).join(", "));
  $("chart").innerHTML=c.map((n,i)=>{const m=(5+i)%12;return`<div class="m${m>=6&&m<=9?" peak":""}"><b>${n}</b><i class="new" style="height:${(n-b)/mx*165}px"></i><i class="base" style="height:${b/mx*165}px"></i><span>${MN[L][m]}</span></div>`}).join("");
  const li=(a,f)=>a.length?a.map(p=>`<li>${av(p)}<span><b>${esc(p.name)}</b></span><small>${esc(f(p))}</small></li>`).join(""):`<li>${esc(T("No one right now"))}</li>`;
  $("train").innerHTML=li(S.people.filter(p=>!p.trained&&!isAdult(p)&&t18(p)-NM<=6).sort((a,b)=>t18(a)-t18(b)),p=>label(t18(p)));
  $("invite").innerHTML=li(S.people.filter(p=>!p.trained&&isAdult(p)),p=>T("18 since {m}",{m:label(t18(p)-1)}))}

// ---- people, handover, skills, papers ----
const due=s=>{const d=day(s.d),g=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+s.m);d.setDate(Math.min(g,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return iso(d)};
const latest=()=>{const o={};S.skills.forEach(s=>{const k=s.p+" "+s.k;if(!o[k]||o[k].d<s.d)o[k]=s});return Object.values(o)};
const papersFor=p=>Object.keys(PAPER).filter(k=>k!=="clearance"||isAdult(p));
const full=p=>!need(p)&&papersFor(p).every(k=>S.papers[p.id]?.[k]);let filed=new Set(); // who was complete when the page opened, so rows never move under a finger
const STEP={guide:"Role card written",video:"One-minute video saved",shared:"One duty shared",access:"Files and chat handed over"};
function drawPeople(){const q=fold($("q").value),NM=nowM(),a=S.people.filter(p=>isAdult(p)).length,today=iso(new Date());$("ptitle").textContent=T(S.people.length===1?"1 person":"{n} people, {a} of them adults",{n:S.people.length,a});
  $("tb").innerHTML=names(p=>fold(p.name+" "+T(JOB[p.job])+" "+T(JOB[p.second])).includes(q)).map(p=>`<li class="tap"><button id="e-${p.id}" data-e="${p.id}" aria-label="${esc(T("Edit"))} ${esc(p.name)}">${av(p)}<span><b>${esc(p.name)}</b>, ${Math.floor((NM-ym(p.birth)-1)/12)}<small>${esc(T(JOB[p.job]))}, ${esc(T(JOB[p.second]))}${p.third?", "+esc(T(JOB[p.third])):""}</small><small class="${need(p)?"bad":""}">${p.reserve?esc(T("Reserve"))+". ":""}${esc(need(p)?T("Needs parental consent"):!isAdult(p)?T("Support only until {m}",{m:label(t18(p))}):!p.trained?T("Adult, not yet trained"):can(p,"lead")?T("Adult, may lead"):p.served?T("Adult"):T("Adult, first season"))}</small></span></button></li>`).join("")||`<li><span class="soft">${esc(T("No one found."))}</span></li>`;
  const all=names(()=>true),soon=leavers();
  setSel("h-from",pOpts(all,"Choose a person"));setSel("h-to",pOpts(all,"Choose a person"));
  $("h-due").innerHTML=soon.length?`<span class="bad">${esc(T("Leaving within six months, no successor yet: {x}",{x:soon.map(p=>p.name).join(", ")}))}</span>`:esc(T(S.people.some(p=>p.leaves&&!p.reserve&&ym(p.leaves)-NM<=6)?"Everyone leaving soon has a successor.":"No one is leaving soon."));
  if(!$("hands").contains(document.activeElement)||document.activeElement.tagName!=="TEXTAREA")$("hands").innerHTML=S.hand.map(h=>{const n=Object.keys(STEP).filter(k=>h[k]).length,f=who(h.from);return`<div class="card"><h3>${esc(nm(h.from))} → ${esc(nm(h.to))}</h3><p class="soft">${n===4?esc(T("Handover complete")):esc(T("{n} of 4 steps done",{n}))}</p>${Object.entries(STEP).map(([k,v])=>`<label class="c"><input type="checkbox" id="${h.id}-${k}" data-h="${h.id}" data-s="${k}"${h[k]?" checked":""}><span>${esc(T(v))}</span></label>`).join("")}<label>${esc(T("Role card: purpose, main steps, who to call, common mistakes"))}<textarea id="${h.id}-card" data-h="${h.id}" maxlength="3000">${esc(h.card)}</textarea></label><p class="soft">${esc(T("Leave out evacuee names, faces and lists."))}</p><div class="row" style="margin-top:8px"><button data-hp="${h.id}">${esc(T("Print role card"))}</button>${f&&isAdult(f)&&!f.reserve?`<button data-hr="${h.id}">${esc(T("Add leaver to the reserve, if they agree"))}</button>`:""}<button class="txt danger" data-hx="${h.id}">${esc(T("Remove"))}</button></div></div>`}).join("");
  setSel("s-p",pOpts(all));setSel("s-k",opts(SKILL));
  const sk=latest().sort((x,y)=>due(x)<due(y)?-1:1),line=s=>{const e=due(s);return`<li><span><b>${esc(nm(s.p))}</b> · ${esc(T(SKILL[s.k]))}${s.by?`<small>${esc(T("Trainer"))}: ${esc(s.by)}</small>`:""}</span><span class="row"><span class="${e<=today?"bad":""}">${esc(e<=today?T("Expired {d}",{d:short(e)+" "+e.slice(0,4)}):T("Refresh by {d}",{d:short(e)+" "+e.slice(0,4)}))}</span><button data-sx="${s.id}">${esc(T("Remove"))}</button></span></li>`},near=sk.filter(s=>due(s)<=plus(today,60));
  $("sdue").innerHTML=near.map(line).join("")||`<li>${esc(T("No refreshers due in the next 60 days"))}</li>`;
  const rest=sk.filter(s=>!near.includes(s));$("slist").innerHTML=rest.length?`<h2>${esc(T("Up to date"))}</h2><ul class="list">${rest.map(line).join("")}</ul>`:"";
    $("psum").textContent=T("{n} of {t} people have every paper.",{n:S.people.filter(full).length,t:S.people.length});
  const prow=p=>`<li><span><b>${esc(p.name)}</b>${need(p)?`<br><span class="bad">${esc(T("Needs parental consent"))}</span>`:""}</span><span class="row">${need({...p,consent:false})?`<button id="pp-${p.id}-consent" data-pp="${p.id}" data-k="consent" aria-pressed="${p.consent}">${p.consent?"✓ ":""}${esc(T("Parental consent"))}</button>`:""}${papersFor(p).map(k=>`<button id="pp-${p.id}-${k}" data-pp="${p.id}" data-k="${k}" aria-pressed="${!!S.papers[p.id]?.[k]}">${S.papers[p.id]?.[k]?"✓ ":""}${esc(T(PAPER[k]))}</button>`).join("")}</span></li>`,a1=all.filter(p=>!filed.has(p.id)),a2=all.filter(p=>filed.has(p.id)),op=$("pdone")?.open;
  $("plist").innerHTML=a1.map(prow).join("")+(a2.length?`<details id="pdone"${op?" open":""}><summary>${esc(T("Complete: {n}",{n:a2.length}))}</summary><ul class="list">${a2.map(prow).join("")}</ul></details>`:"")}

// ---- records ----
const ready=ids=>{const ps=ids.map(who).filter(Boolean);return safe(ps,CREWS[2][1],Object.fromEntries(ps.map(p=>[p.id,"both"])),nowM()).every(Boolean)};
const H1=s=>`<h2>${esc(s)}</h2>`,tab=(h,r)=>r.length?`<table><thead><tr>${h.map(x=>`<th>${esc(T(x))}</th>`).join("")}</tr></thead><tbody>${r.map(x=>`<tr>${x.map(y=>`<td>${esc(y)}</td>`).join("")}</tr>`).join("")}</tbody></table>`:`<p>${esc(T("Nothing yet"))}</p>`;
const hrs=ms=>(ms/H).toFixed(1),done=f=>S.log.filter(l=>l.out&&f(l));
function report(){const m=MONTH.test($("r-m").value)?$("r-m").value:iso(new Date()).slice(0,7),by={},L1=done(l=>iso(new Date(l.in)).startsWith(m));L1.forEach(l=>{const o=by[l.p]??={n:0,h:0};o.n++;o.h+=l.out-l.in});
  const du=Object.entries(S.weeks).flatMap(([w,o])=>Object.entries(o).filter(([k,d])=>d.who&&plus(w,DUTY[k].days[0]).startsWith(m)).map(([k,d])=>[k,d])),hz=du.filter(([k])=>k.startsWith("mon")),dr=S.drills.filter(x=>x.d.startsWith(m)),f=S.skills.filter(s=>s.d.startsWith(m));
  return H1(T("Volunteer report: {m}",{m:label(ym(m))}))+`<p>${esc(T("Duties done: {a} of {b} assigned. Hazard monitoring: {c} of {d}.",{a:du.filter(x=>x[1].done).length,b:du.length,c:hz.filter(x=>x[1].done).length,d:hz.length}))}</p><p>${esc(T("Hours served: {h}, by {n} people. Training entries: {t}.",{h:hrs(L1.reduce((s,l)=>s+l.out-l.in,0)),n:Object.keys(by).length,t:f.length}))}</p><h3 style="margin-top:14px">${esc(T("Hours by person"))}</h3>${tab(["Name","Times","Hours"],Object.entries(by).sort((a,b)=>b[1].h-a[1].h).map(([i,o])=>[nm(i),o.n,hrs(o.h)]))}<h3 style="margin-top:14px">${esc(T("Drills and test calls"))}</h3>${tab(["Date","Type","People","Essential crew","To fix"],dr.map(x=>[short(x.d),T(DRILL[x.t]),x.came.length,T(x.ready?"Ready":"Not ready"),x.wrong?x.wrong+(x.fixed?" ("+T("fixed")+")":""):"–"]))}<p style="margin-top:18px">${esc(T("Prepared by"))}: ____________________ &nbsp; ${esc(T("Checked by"))}: ____________________</p>`}
function record(){const p=who($("v-p").value);if(!p)return`<p>${esc(T("Nothing yet"))}</p>`;const a=done(l=>l.p===p.id),by={};a.forEach(l=>by[l.act]=(by[l.act]??0)+l.out-l.in);
  return H1(T("Service record: {a}",{a:p.name}))+(a.length?`<p>${esc(T("From {a} to {b}",{a:clock(Math.min(...a.map(l=>l.in))).split(",")[0]+" "+new Date(Math.min(...a.map(l=>l.in))).getFullYear(),b:clock(Math.max(...a.map(l=>l.out))).split(",")[0]+" "+new Date(Math.max(...a.map(l=>l.out))).getFullYear()}))}</p>`:"")+tab(["Activity","Hours"],Object.entries(by).map(([k,v])=>[T(ACT[k]),hrs(v)]))+`<p style="margin-top:10px"><b>${esc(T("Total hours"))}: ${hrs(a.reduce((s,l)=>s+l.out-l.in,0))}</b></p><p>${esc(T("Thank you for serving your community."))}</p><p style="margin-top:22px">${esc(T("Checked and signed by"))}: ______________________________</p>`}
function drawRecords(){const c=S.drills.filter(x=>x.t==="call");$("dsum").textContent=c.length?T("Essential crew ready in {a} of {b} monthly test calls.",{a:c.filter(x=>x.ready).length,b:c.length}):T("No test calls yet. Hold one a month in typhoon season.");
  setSel("d-t",opts(DRILL));setSel("d-o",pOpts(names(()=>true),"No one"));$("d-who").innerHTML=names(()=>true).map(p=>`<button type="button" id="dw-${p.id}" data-id="${p.id}" aria-pressed="${picked.has(p.id)}">${esc(p.name)}</button>`).join("");
  $("drills").innerHTML=[...S.drills].sort((a,b)=>a.d<b.d?1:-1).map(x=>`<li><span><b>${short(x.d)} ${x.d.slice(0,4)} · ${esc(T(DRILL[x.t]))}</b><br>${esc(T(x.came.length===1?"1 person":"{n} people",{n:x.came.length}))} · <span class="${x.ready?"":"bad"}">${esc(T(x.ready?"Essential crew ready":"Essential crew not ready"))}</span>${x.wrong?`<br><small>${esc(x.wrong)}${x.owner?" · "+esc(nm(x.owner)):""}</small>`:""}</span><span class="row">${x.wrong?`<label class="c"><input type="checkbox" id="fx-${x.id}" data-fx="${x.id}"${x.fixed?" checked":""}><span>${esc(T("Fixed"))}</span></label>`:""}<button data-dx="${x.id}">${esc(T("Remove"))}</button></span></li>`).join("");
  setSel("v-p",pOpts(names(()=>true)));$("rep").innerHTML=report();$("srv").innerHTML=record()}

const DRAW={week:drawWeek,callout:drawFlood,people:drawPeople,birthdays:drawBirth,records:drawRecords};
const TITLE={week:"This week",callout:"Flood",people:"People",birthdays:"Turning 18",records:"Records"};
let tmsg="",tt=0;const toast=m=>{tmsg=m;clearTimeout(tt);tt=setTimeout(()=>{tmsg="";chrome_()},3500);chrome_()};
function chrome_(){$("title").textContent=T(TITLE[cur]);$("note").textContent=S.sample?"":T("Your team, saved only in this browser.");$("strip").hidden=!S.sample;$("undobar").hidden=!gone&&!tmsg;$("undo").hidden=!gone;const tx=tmsg||(gone?T(umsg):"");if($("toastt").textContent!==tx)$("toastt").textContent=tx;
  $("intro").hidden=!S.sample&&S.people.length>0;$("wnav").hidden=$("tbox").hidden=!S.people.length;if(!S.people.length)wsub="now";["now","duty","free","on"].forEach(x=>$("w-"+x).hidden=x!==wsub);document.querySelectorAll("#wnav button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.w===wsub));
  const t=Date.now(),kid=on().find(l=>who(l.p)&&!isAdult(who(l.p))&&(isNight(t)||S.flood.alert==="forced"||hours(l.p,t)>=MINOR_H)&&warning(l,t));
  const m=exposed()?T(ALARM):kid?nm(kid.p)+": "+warning(kid,t):damaged?T("Your saved team could not be read, so the sample is showing. A copy is in People, Data backup."):!saveOK?T("This browser is not saving changes. Save a backup file now."):"";$("banner").hidden=!m;if($("banner").textContent!==m)$("banner").textContent=m}
let wsub="now";// Opening a panel adds one history step, so the phone's Back button closes the panel and stays on the page
const hist=v=>history[history.state?.spent||/^#(?!week)/.test(location.hash)?"replaceState":"pushState"](null,"","#"+v),formNow=()=>JSON.stringify([...F,...C].map(k=>$("f-"+k).type==="checkbox"?$("f-"+k).checked:$("f-"+k).value));
let clean0="",warned=false;
const sheet=i=>{const d=$(i);if(!d.open){d.showModal();d.scrollTop=0;warned=false;if(i==="d-add")clean0=formNow();try{history[history.state?.spent?"replaceState":"pushState"]({sheet:1},"",location.hash||"#week")}catch(x){}}},shut=()=>document.querySelector("dialog[open]")?.close();
const askShut=()=>{const d=document.querySelector("dialog[open]");if(d?.id==="d-add"&&!warned&&formNow()!==clean0){warned=true;$("f-msg").textContent=T("You have unsaved changes. Close again to discard them.");$("f-msg").scrollIntoView({block:"center"});return false}shut();return true};
document.querySelectorAll("dialog").forEach(d=>{d.addEventListener("cancel",e=>{e.preventDefault();askShut()});d.addEventListener("close",()=>{if(history.state?.sheet)try{history.replaceState({spent:1},"",location.hash)}catch(x){}})});
addEventListener("popstate",()=>{if(document.querySelector("dialog[open]")&&!askShut())try{history.pushState({sheet:1},"",location.hash||"#week")}catch(x){}});

function draw(){const id=document.activeElement?.id,had=document.activeElement!==document.body;fields();drawFlood();if(cur!=="callout")DRAW[cur]();chrome_();
  if(had&&document.activeElement===document.body&&!document.querySelector("dialog[open]"))($(id)&&!$(id).disabled&&$(id).offsetParent?$(id):$("title"))?.focus({preventScroll:true})}
const commit=()=>{save();draw()};
let ut=0,umsg="Removed.";const undoFor=(b,m="Removed.")=>{gone=b;tmsg="";umsg=m;clearTimeout(ut);ut=setTimeout(()=>{gone=null;chrome_()},12e3)}; // undo stays for 12 seconds or until the next change
const undoable=(f,m)=>{const b=JSON.stringify(S);f();undoFor(b,m);save(true);draw();redraft()};

// ---- events ----
// a second tap within 0.6 s on a button that removes, clears or signs out is treated as an accident
let hit=-1e3;addEventListener("click",e=>{if(!e.target.closest?.("[data-out],[data-rm],[data-hx],[data-sx],[data-dx],#f-del,#own,#bempty,#bsample"))return;if(e.timeStamp-hit<600){e.stopPropagation();e.preventDefault();return}hit=e.timeStamp},true);
const VS=["week","callout","people","birthdays","records"];
const SUB=["team","hand","skill","paper","back"];let subv="team";
function sub(s){filed=new Set(S.people.filter(full).map(p=>p.id));if(s==="paper")drawPeople();subv=SUB.includes(s)?s:"team";SUB.forEach(x=>$("d-"+x).hidden=x!==subv);document.querySelectorAll("#subnav button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s===subv))}
function view(v){shut();allTodo=false;cur=VS.includes(v)?v:"week";note=null;disarm();["wmsg","in-m","crew-m","of-m","f-msg","h-msg","bmsg","d-m","rec-m"].forEach(i=>$(i).textContent="");VS.forEach(x=>$(x).hidden=x!==cur);document.querySelectorAll("nav button").forEach(b=>b.dataset.v===cur?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));draw()}
const open_=(v,s,to)=>{view(v);if(v==="people")sub(s);if(v==="week"&&s){wsub=s;week=monday(new Date());draw()}try{hist(v)}catch(x){}scrollTo(0,0);if(to)sheet(to);else $("title").focus({preventScroll:true})};
$("todo").onclick=e=>{const b=e.target.closest("button");if(b)open_(b.dataset.v,b.dataset.s,b.dataset.to)};$("more").onclick=()=>{allTodo=true;drawTodo()};
$("wnav").onclick=e=>{const w=e.target.dataset.w;if(w){wsub=w;note=null;draw();scrollTo(0,0)}};
$("tduty").onchange=e=>{const k=e.target.dataset.k;if(k){slot(monday(new Date()),k).done=e.target.checked;commit()}};$("tduty").onclick=e=>{const k=e.target.closest("button")?.dataset.k;if(k){week=monday(new Date());openPick(k,"who")}};
$("live").onclick=()=>{const s=S.flood.alert==="forced"?4:Object.keys(S.yes).length?3:2;open_("callout");goStep(s)};$("ahead").onclick=e=>{const w=e.target.closest("button")?.dataset.w;if(w){week=w;draw();scrollTo(0,0);$("fwk").focus({preventScroll:true})}};
$("subnav").onclick=e=>{const s=e.target.dataset.s;if(s)sub(s)};
$("steps").onclick=e=>{const n=e.target.dataset.n;if(n)goStep(+n)};$("next").onclick=e=>goStep(+e.target.dataset.n);$("b-stand").onclick=()=>{$("tpl").value="standby";draft();goStep(4)};
addEventListener("click",e=>{const b=e.target.closest?.("[data-sheet],[data-close]");if(b)b.dataset.sheet?sheet(b.dataset.sheet):askShut();else if(e.target.tagName==="DIALOG"&&e.clientY<e.target.getBoundingClientRect().top)askShut()});
$("gear").onclick=()=>sheet("d-set");$("b-back").onclick=()=>open_("people","back");$("b-add").onclick=()=>{stop();sheet("d-add")};$("d-add").addEventListener("close",stop);
$("pk-q").oninput=drawPick;$("pk-l").onclick=e=>{const b=e.target.closest("button");if(!b)return;const{k,r}=pk,d=slot(week,k);d[r]=b.dataset.to;if(!d.who)d.done=false;note=null;shut();commit()};
const accent=c=>{document.documentElement.dataset.accent=c;document.querySelectorAll("#sw button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.c===c))};$("sw").onclick=e=>{const c=e.target.dataset.c;if(c){accent(c);try{localStorage.setItem("pasabantay-accent",c)}catch(x){}}};
document.querySelector("nav").onclick=e=>{const v=e.target.dataset.v;if(v){view(v);scrollTo(0,0);try{hist(v)}catch(x){}}};addEventListener("hashchange",()=>{if(location.hash.slice(1)!==cur)view(location.hash.slice(1))});
$("lang").onclick=()=>{L=L==="en"?"fil":"en";note=null;try{localStorage.setItem("pasabantay-lang",L)}catch(e){}statics();theme(isDark());draw();draft();$("d-add-t").textContent=T("Add person")};
const copy=async(t,b)=>{const o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent=T("Copied")}catch(e){b.textContent=T("Select the text and copy it")}setTimeout(()=>b.textContent=o,2200)};
const print_=h=>{$("paper").innerHTML=h;print()};
const shiftWeek=n=>{note=null;week=plus(week,n);$("wmsg").textContent="";draw()};$("wprev").onclick=$("fprev").onclick=()=>shiftWeek(-7);$("wnext").onclick=$("fnext").onclick=()=>shiftWeek(7);
$("fill").onclick=()=>{const m=fill();commit();toast(m)};
$("duties").onchange=e=>{const{k,r}=e.target.dataset;if(!k)return;const d=slot(week,k);d[r]=r==="done"?e.target.checked:e.target.value;if(!d.who)d.done=false;note=null;commit()};
$("duties").onclick=e=>{const b=e.target.closest("[data-pick]");if(b)return openPick(b.dataset.pick,b.dataset.r);const k=e.target.dataset.swap;if(k){let m;undoable(()=>m=swap(k),"Duty changed.");note={k,w:week,m};draw();$("w-"+k+"-who").focus()}};
$("wprint").onclick=()=>print_(H1(T("Weekly duties")+": "+short(week)+" – "+short(plus(week,6)))+tab(["Duty","Person","Backup"],Object.keys(DUTY).map(k=>{const d=S.weeks[week]?.[k]??{};return[T(DUTY[k].n),d.who?nm(d.who):T("No one"),d.back?nm(d.back):"–"]})));
$("of-a").onchange=()=>{if($("of-b").value<$("of-a").value)$("of-b").value=$("of-a").value};
$("of").onsubmit=e=>{e.preventDefault();const a=$("of-a").value,b=$("of-b").value,r=$("of-r").value,v=$("of-p").value;$("of-m").className="bad";if(!v){$("of-m").textContent=T("Choose a person.");return}if(!DAY.test(a)||!DAY.test(b)||b<a||plus(a,92)<b){$("of-m").textContent=T("Choose an end date after the start, up to three months.");return}
  const ids=v==="*minors"?S.people.filter(p=>!isAdult(p)).map(p=>p.id):[v];ids.forEach(i=>{for(let d=a;d<=b;d=plus(d,1))if(r==="free")delete S.off[i]?.[d];else(S.off[i]??={})[d]=r});week=monday(day(a));commit();$("of-m").textContent="";shut();toast(T(ids.length===1?"Saved for 1 person.":"Saved for {n} people.",{n:ids.length}))};
$("cal").onclick=e=>{const{p,d}=e.target.dataset;if(!p)return;const o=S.off[p]??={},n={exam:"work",work:"away",away:null}[o[d]];if(!o[d])o[d]="exam";else if(n)o[d]=n;else delete o[d];commit()};
$("inf").onsubmit=e=>{e.preventDefault();const p=who($("in-p").value);const m=p?enter(p,$("in-a").value):T("Choose a person.");$("in-m").className="bad";$("in-m").textContent=m;if(!m){shut();$("in-p").value="";toast(p.name+": "+T("On duty"))}};
$("posts").onclick=e=>{const p=who(e.target.dataset.in);if(p)$("crew-m").textContent=enter(p,"flood",e.target.dataset.post)};
$("onduty").onclick=e=>{const l=S.log.find(x=>x.id===e.target.dataset.out);if(l){l.out=Math.max(l.in,Date.now());if(l.act==="flood")delete S.yes[l.p];commit();toast(nm(l.p)+": "+T("Signed out"))}};
$("recent").onclick=e=>{const f=S.log.find(x=>x.id===e.target.dataset.fix);if(f){const t=+new Date($("t-"+f.id).value),late=!(t>=f.in&&t<=Date.now()),over=S.log.some(x=>x!==f&&x.p===f.p&&x.in>=f.in&&x.in<t);if(!late&&!over)f.out=t;e.target.blur();commit();$("rec-m").textContent=late?T("The finish time must be after the start and not in the future."):over?T("That overlaps this person's next sign-in."):"";if(!late&&!over)toast(T("Finish time saved."));return}
  const i=e.target.dataset.rm;if(i){e.target.blur();undoable(()=>S.log=S.log.filter(x=>x.id!==i))}};
$("alert").onchange=e=>{S.flood.alert=e.target.value;commit();const v={red:"crew",forced:"forced"}[S.flood.alert]??"standby";if($("tpl").value===v)redraft();else{$("tpl").value=v;draft()}};$("tasks").onchange=e=>{const k=e.target.dataset.task;if(k){if(e.target.checked)S.flood.done[k]=true;else delete S.flood.done[k];commit()}};
$("who").onclick=e=>{const b=e.target.closest("button");if(!b)return;const i=b.dataset.id,kid=!isAdult(who(i)),n=kid?null:{both:"day",day:"night",night:null}[S.yes[i]];if(S.no[i])delete S.no[i];else if(!S.yes[i])S.yes[i]=kid?"day":"both";else if(n)S.yes[i]=n;else{delete S.yes[i];S.no[i]=true}commit();redraft()};
$("rf").onclick=e=>{const f=e.target.closest("button")?.dataset.f;if(f){setRf(f);draw()}};$("b-rem").onclick=()=>{$("tpl").value="remind";draft();goStep(4)};
$("clear").onclick=()=>{setRf("all");undoable(()=>{S.yes={};S.no={}},"Replies cleared.")};
$("tpl").onchange=()=>{draft();drawStep()};$("mcopy").onclick=async e=>{const b=e.target,m=$("msg").value.match(/\[(place|time|name|lugar|oras|pangalan)\]/);if(m){$("msg").focus();$("msg").setSelectionRange(m.index,m.index+m[0].length);$("m-m").textContent=T("Fill in the words in [brackets] first, then copy.");return}$("m-m").textContent="";copy($("msg").value,b)};
$("msms").onclick=()=>{location.href="sms:"+(/iPhone|iPad/.test(navigator.userAgent)?"&":"?")+"body="+encodeURIComponent($("msg").value)};
if(navigator.share){$("mshare").hidden=false;$("mshare").onclick=()=>navigator.share({text:$("msg").value}).catch(()=>{})}
const F=["name","birth","job","second","third","busy","leaves"],C=["trained","served","consent","reserve"];
function stop(){edit=null;$("f").reset();$("f-save").textContent=T("Add person");$("f-del").hidden=true;$("f-msg").textContent="";$("d-add-t").textContent=T("Add person")}
$("f").onsubmit=e=>{e.preventDefault();const p={id:edit??uid("p")};F.forEach(k=>p[k]=$("f-"+k).value.trim());C.forEach(k=>p[k]=$("f-"+k).checked);
  if(!p.name){$("f-msg").textContent=T("Enter a name.");return}
  if(S.people.some(x=>x.id!==edit&&fold(x.name)===fold(p.name))){$("f-msg").textContent=T("Someone already has this name. Add an initial.");return}
  if(p.job===p.second){$("f-msg").textContent=T("Choose an essential job different from their own job.");return}
  if(!valid([p])||!p.name||(p.leaves&&!MONTH.test(p.leaves))){$("f-msg").textContent=T("Use a birth month like 2009-08.");return}
  if(ym(p.birth)>nowM()){$("f-msg").textContent=T("The birth month cannot be in the future.");return}
  const i=S.people.findIndex(x=>x.id===edit);if(i>=0)S.people[i]=p;else S.people.push(p);shut();stop();commit();toast(T("{a} saved.",{a:p.name}));$("e-"+p.id)?.scrollIntoView({block:"center"})};
$("q").oninput=drawPeople;
// one person a line: name, birth month, own job, essential job. Lines with a problem stay in the box.
function month(s){let m;s=fold(s.trim());if(m=s.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?$/))return m[1]+"-"+two(+m[2]);if(m=s.match(/^(\d{1,2})[-/.](\d{4})$/))return m[2]+"-"+two(+m[1]);if(m=s.match(/^([a-z]{3})[a-z]*\.? +(\d{4})$/)){const i=Math.max(...["en","fil"].map(l=>MN[l].findIndex(x=>fold(x)===m[1])));if(i>=0)return m[2]+"-"+two(i+1)}return""}
const jobOf=s=>{const q=fold(s.trim());return q.length<3?"":Object.keys(JOB).find(k=>[JOB[k],T(JOB[k])].some(x=>fold(x)===q))??Object.keys(JOB).find(k=>[JOB[k],T(JOB[k])].some(x=>fold(x).startsWith(q)))??""};
function readMany(){const ok=[],bad=[],seen=new Set(S.people.map(p=>fold(p.name)));$("many").value.split(/\r?\n/).forEach((line,i)=>{if(!line.trim()||(!i&&!/\d/.test(line)))return;
  const[name="",b="",j="",s=""]=line.split(/[\t,;]/).map(x=>x.trim()),birth=month(b),job=j?jobOf(j):"info",second=s?jobOf(s):job==="reg"?"warn":"reg",no=m=>bad.push({line,m});
  if(!name||name.length>40)return no(T("Enter a name."));if(!MONTH.test(birth)||+birth.slice(0,4)<1950)return no(T("Use a birth month like 2009-08."));if(ym(birth)>nowM())return no(T("The birth month cannot be in the future."));
  if(!job||!second)return no(T("Job not recognised."));if(!ESS.includes(second)||second===job)return no(T("Choose an essential job different from their own job."));if(seen.has(fold(name)))return no(T("Someone already has this name. Add an initial."));
  seen.add(fold(name));ok.push({id:uid("p"),name,birth,job,second,third:"",busy:"",leaves:"",trained:false,served:false,consent:false,reserve:false})});return{ok,bad}}
function drawMany(){const{ok,bad}=readMany();$("many-go").disabled=!ok.length;$("many-go").textContent=ok.length===1?T("Add 1 person"):T("Add {n} people",{n:ok.length});$("many-l").innerHTML=bad.map(x=>`<li><span><b>${esc(x.line.slice(0,60))}</b><small class="bad">${esc(x.m)}</small></span></li>`).join("");$("many-l").hidden=!bad.length}
$("many").oninput=drawMany;$("b-many").onclick=()=>{drawMany();sheet("d-many")};
$("mf").onsubmit=e=>{e.preventDefault();const{ok,bad}=readMany();if(!ok.length)return;$("many").value=bad.map(x=>x.line).join("\n");if(!bad.length)shut();undoable(()=>S.people.push(...ok),"People added. Next, tick consent in Papers.");drawMany()};
$("tb").onclick=e=>{const d=e.target.closest("button")?.dataset;if(d?.e){const p=who(d.e);edit=p.id;F.forEach(k=>$("f-"+k).value=p[k]??"");C.forEach(k=>$("f-"+k).checked=!!p[k]);$("f-save").textContent=T("Save changes");$("f-del").hidden=false;$("d-add-t").textContent=p.name;sheet("d-add")}};
$("f-del").onclick=()=>{const i=edit;if(!i)return;shut();stop();picked.delete(i);undoable(()=>{S.people=S.people.filter(p=>p.id!==i);S.log.forEach(l=>{if(l.p===i&&!l.out)l.out=Math.max(l.in,Date.now())});S=clean(S)})};
$("undo").onclick=()=>{if(gone){S=JSON.parse(gone);commit();redraft()}};
$("hf").onsubmit=e=>{e.preventDefault();const a=$("h-from").value,b=$("h-to").value;if(!a||!b||a===b){$("h-msg").textContent=T("Choose two different people.");return}if(S.hand.some(h=>h.from===a)){$("h-msg").textContent=T("This leaver already has a handover.");return}S.hand.push({id:uid("h"),from:a,to:b,card:"",guide:false,video:false,shared:false,access:false});$("h-msg").textContent="";shut();commit();$(S.hand.at(-1).id+"-guide").closest(".card").scrollIntoView()};
$("hands").onchange=e=>{const h=S.hand.find(x=>x.id===e.target.dataset.h);if(!h)return;if(e.target.dataset.s)h[e.target.dataset.s]=e.target.checked;else h.card=e.target.value;commit()};
$("hands").oninput=e=>{const h=S.hand.find(x=>x.id===e.target.dataset.h);if(h&&!e.target.dataset.s){h.card=e.target.value;save()}};
$("hands").onclick=e=>{const d=e.target.dataset,h=S.hand.find(x=>x.id===(d.hp||d.hr||d.hx));if(!h)return;if(d.hp)print_(H1(T("Role card")+": "+T(JOB[who(h.from).job]))+`<p>${esc(nm(h.from))} → ${esc(nm(h.to))}</p><p style="white-space:pre-wrap;margin-top:12px">${esc(h.card)}</p>`);if(d.hr){who(h.from).reserve=true;commit()}if(d.hx)undoable(()=>S.hand=S.hand.filter(x=>x!==h))};
$("sf").onsubmit=e=>{e.preventDefault();if(!who($("s-p").value)||!DAY.test($("s-d").value))return;S.skills.push({id:uid("k"),p:$("s-p").value,k:$("s-k").value,d:$("s-d").value,m:Math.min(60,Math.max(1,Math.round(+$("s-m").value)||12)),by:$("s-by").value.trim()});shut();commit();toast(T("Skill saved."))};
$("d-skill").addEventListener("click",e=>{const i=e.target.dataset.sx;if(i)undoable(()=>S.skills=S.skills.filter(s=>s.id!==i))});
$("plist").onclick=e=>{const{pp,k}=e.target.dataset;if(pp&&k==="consent"){who(pp).consent=!who(pp).consent;commit();redraft();return}if(pp){const o=S.papers[pp]??={};if(o[k])delete o[k];else o[k]=true;commit()}};
$("d-who").onclick=e=>{const i=e.target.dataset.id;if(i){picked.has(i)?picked.delete(i):picked.add(i);e.target.setAttribute("aria-pressed",picked.has(i))}};
$("df").onsubmit=e=>{e.preventDefault();if(!DAY.test($("d-d").value))return;if(!picked.size){$("d-m").textContent=T("Tap at least one person.");return}const c=[...picked];S.drills.push({id:uid("d"),t:$("d-t").value,d:$("d-d").value,came:c,ready:ready(c),wrong:$("d-w").value.trim(),owner:$("d-o").value,fixed:false});picked.clear();$("d-w").value="";$("d-m").textContent="";shut();commit();toast(T("Drill saved."))};
$("drills").onclick=e=>{const i=e.target.dataset.dx;if(i)undoable(()=>S.drills=S.drills.filter(x=>x.id!==i))};$("drills").onchange=e=>{const x=S.drills.find(y=>y.id===e.target.dataset.fx);if(x){x.fixed=e.target.checked;commit()}};
$("r-m").onchange=drawRecords;$("v-p").onchange=drawRecords;$("rprint").onclick=()=>print_(report());$("vprint").onclick=()=>print_(record());
const backup=()=>{S.saved=Date.now();commit();return JSON.stringify(S)};
$("bcopy").onclick=e=>{const t=backup();$("bk").value=t;copy(t,e.target);$("bmsg").textContent=T("Backup copied. Keep it somewhere private.")};
$("bfile").onclick=()=>{const u=URL.createObjectURL(new Blob([backup()],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download="pasa-bantay-"+iso(new Date())+".json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1e4);$("bmsg").textContent=T("Backup file saved. Keep it somewhere private.")};
$("bprint").onclick=()=>print_(H1(T("Volunteer roster")+", "+short(iso(new Date())))+tab(["Name","Own job","Essential job","Status"],S.people.map(p=>[p.name,T(JOB[p.job]),T(JOB[p.second])+(p.third?", "+T(JOB[p.third]):""),T(isAdult(p)?(p.trained?"Adult":"Adult, not yet trained"):"Under 18")+(p.reserve?", "+T("Reserve"):"")])));
const replace=(o,m)=>{const b=JSON.stringify(S);S=o;picked.clear();stop();disarm();commit();undoFor(b);draw();$("bmsg").textContent=m;navigator.storage?.persist?.().catch?.(()=>{})};
const twice=(k,f,b)=>{if(armed===k)return f();armed=k;$("bmsg").textContent=T("This replaces the current team. Save a backup first, then press again: {b}",{b:T(b)})};
let pend=null;function load(t){let o=null;pend=null;$("bgo").hidden=true;try{o=clean(JSON.parse(t))}catch(e){}if(!o){$("bmsg").textContent=T("That is not a Pasa-Bantay backup. Nothing was changed.");return}
  $("bmsg").textContent="";pend=()=>{pend=null;$("bgo").hidden=true;replace(o,T(o.people.length===1?"1 person loaded.":"{n} people loaded.",{n:o.people.length}))};if(!S.people.length)return pend();$("bgo").textContent=T("Replace the current team with this backup ({n})",{n:o.people.length});$("bgo").hidden=false;$("bgo").scrollIntoView({block:"center"})}
$("bgo").onclick=()=>pend?.();
$("bload").onclick=()=>load($("bk").value);$("bin").onchange=async e=>{const f=e.target.files[0];if(!f)return;$("bk").value=await f.text();e.target.value="";load($("bk").value);};
$("bsample").onclick=()=>twice("sample",()=>replace(sample(),T("Sample team restored.")),"Reset to sample team");const fresh=()=>{const o=clean({people:[]});o.saved=Date.now();replace(o,T("Empty team ready."));open_("people","team");toast(T("Empty team ready."))};
$("bempty").onclick=()=>twice("empty",fresh,"Start with an empty team");let own=0;$("own").onclick=e=>{if(Date.now()-own<5e3){own=0;e.target.textContent=T("Start my own team");fresh()}else{own=Date.now();e.target.textContent=T("Tap again to clear the sample");setTimeout(()=>e.target.textContent=T("Start my own team"),5e3)}};
$("newflood").onclick=()=>{if(on().some(l=>l.act==="flood"))return toast(T("People are still on flood duty. Sign them out first."));undoable(()=>{S.flood={alert:"none",done:{}};S.yes={};S.no={}},"New flood started.");$("tpl").value="standby";draft();goStep(1)};
const theme=d=>{document.documentElement.dataset.theme=d?"dark":"light";document.querySelector("meta[name=theme-color]").content=d?"#0e1012":"#f3f4f5";$("theme").textContent=T(d?"Use bright colours":"Use dark colours")},isDark=()=>document.documentElement.dataset.theme==="dark";
$("theme").onclick=()=>{theme(!isDark());try{localStorage.setItem("pasabantay-theme",isDark()?"dark":"light")}catch(e){}};
let prompt_=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();prompt_=e;$("insrow").hidden=false});$("install").onclick=async()=>{if(prompt_){prompt_.prompt();prompt_=null;$("insrow").hidden=true}};
if("serviceWorker"in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("sw.js").catch(()=>{});
// another tab changed the team: load its version instead of overwriting it
const sync=()=>{if(!saveOK)return;try{const o=clean(JSON.parse(localStorage.getItem(KEY)));if(o&&JSON.stringify(o)!==JSON.stringify(clean(S))){S=o;gone=null;draw()}}catch(e){}};
addEventListener("storage",e=>{if(e.key===KEY)sync()});
let dayNow=iso(new Date());
const tick=()=>{if(document.hidden)return;sync();const nd=iso(new Date());
  if(nd!==dayNow&&!document.querySelector("dialog[open]")){if(week===monday(day(dayNow)))week=monday(new Date());["of-a","of-b","s-d","d-d"].forEach(i=>{if($(i).value===dayNow)$(i).value=nd});$("s-d").max=$("d-d").max=nd;$("f-birth").max=nd.slice(0,7);dayNow=nd;draw()}
  chrome_();if(cur==="week"&&!document.querySelector("dialog[open]")){const i=document.activeElement?.id;drawLive();drawTodo();drawDuty();if(i&&document.activeElement===document.body)$(i)?.focus({preventScroll:true})}};
new ResizeObserver(()=>document.documentElement.style.setProperty("--nav",document.querySelector("nav").offsetHeight+"px")).observe(document.querySelector("nav"));
setInterval(tick,6e4);document.addEventListener("visibilitychange",tick);
function fields(){setSel("f-job",opts(JOB));setSel("f-second",ESS.map(k=>`<option value="${k}">${esc(T(JOB[k]))}</option>`).join(""));setSel("f-third",`<option value="">${esc(T("None"))}</option><option value="aid">${esc(T("First aid"))}</option><option value="evac">${esc(T("Evacuation"))}</option>`)}
const today=iso(new Date());$("s-d").max=$("d-d").max=today;$("f-birth").max=today.slice(0,7);["of-a","of-b","s-d","d-d"].forEach(i=>$(i).value=today);$("r-m").value=today.slice(0,7);
statics();{let d=false;try{d=localStorage.getItem("pasabantay-theme")==="dark"}catch(e){}theme(d)}{let c="green";try{c=localStorage.getItem("pasabantay-accent")||c}catch(e){}accent(["green","violet","orange","black"].includes(c)?c:"green")}sub("team");view(location.hash.slice(1));if(damaged)$("bk").value=damaged;
}
