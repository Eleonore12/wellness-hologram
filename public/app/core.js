/* Wellness Hologram — données, utilitaires, moteur d'impact et recommandations. Scripts classiques chargés dans l'ordre : core.js puis ui.js. */
'use strict';
/* ---------- langue ---------- */
let LG='fr';try{const l=localStorage.getItem('holo-lang');if(l==='en'||l==='fr')LG=l}catch(e){}
const T=(f,e)=>LG==='en'?e:f;
/* ---------- données de référence ---------- */
const SYSB=[
 ['cer',['Cerveau','Brain'],['vigilance · cognition · humeur','alertness · cognition · mood'],null],
 ['coe',['Cœur et vaisseaux','Heart and vessels'],['rythme · artères · endurance','rhythm · arteries · endurance'],['FC au repos, VO2 max, âge cardiovasculaire','resting HR, VO2 max, cardiovascular age']],
 ['res',['Respiratoire','Respiratory'],['capacité aérobie','aerobic capacity'],['fréquence respiratoire de nuit','nightly respiratory rate']],
 ['mus',['Muscles','Muscles'],['force · masse · récupération','strength · mass · recovery'],['séances et charge','sessions and load']],
 ['os',['Os et articulations','Bones and joints'],['densité · mobilité','density · mobility'],null],
 ['met',['Métabolisme','Metabolism'],['glycémie · foie · poids','glucose · liver · weight'],['activité, calories dépensées, poids','activity, calories burned, weight']],
 ['int',['Intestin','Gut'],['microbiome · digestion','microbiome · digestion'],null],
 ['imm',['Immunité et inflammation','Immunity and inflammation'],['défenses · inflammation','defences · inflammation'],['écart de température corporelle','body temperature deviation']],
 ['ner',['Système nerveux','Nervous system'],['stress · récupération','stress · recovery'],['HRV, readiness, stress de journée','HRV, readiness, daytime stress']],
 ['hor',['Hormones','Hormones'],['thyroïde · rythme jour/nuit · mélatonine','thyroid · day/night rhythm · melatonin'],['régularité du sommeil','sleep regularity']]];
const SYS=SYSB.map(s=>({id:s[0]}));
let SN={},STL={},WD=[],MO=[];
const P={
 d3k2:{n:['Vitamine D3 + K2','Vitamin D3 + K2'],def:3,max:6,grp:'matin',nut:{vitD:25,k2:12.5},d:['75 µg de D3 (3 000 UI) + 37,5 µg de K2','75 µg D3 (3,000 IU) + 37.5 µg K2']},
 vitc:{n:['Vitamine C liposomale','Liposomal vitamin C'],def:8,min:5,max:10,grp:'matin',nut:{vitC:66.7},d:['≈ 67 mg par goutte, à jeun','≈ 67 mg per drop, fasted']},
 crea:{n:['Créatine','Creatine'],def:5,max:5,grp:'matin',nut:{crea:600},d:['3 g de créatine','3 g creatine']},
 omega:{n:['Oméga-3','Omega-3'],def:3,max:3,grp:'matin',nut:{epa:155,dha:115},d:['810 mg EPA + DHA, idéalement au repas','810 mg EPA + DHA, ideally with a meal']},
 bresil:{n:['Noix du Brésil','Brazil nuts'],def:2,max:2,grp:'matin',nut:{},d:['sélénium','selenium']},
 mct:{n:['Huile MCT C8 dans le café','C8 MCT oil in coffee'],def:5,max:20,grp:'freq',target:5,nut:{fat:.95,kcal:8.6},d:['≈ 43 kcal pour 5 ml','≈ 43 kcal per 5 ml']},
 qualia:{n:['Qualia Mind','Qualia Mind'],def:6,max:6,grp:'freq',target:3,nut:{caf:16.67,b6:.333,vitD:2.5,vitC:7.5},d:['100 mg de caféine, 600 UI de D3','100 mg caffeine, 600 IU D3']},
 mag:{n:['Magnésium Copmed','Copmed magnesium'],def:1,max:2,grp:'soir',nut:{mg:180},d:['180 mg par stick · 1 ou 2 à confirmer','180 mg per stick · 1 or 2 to confirm']},
 mela:{n:['Mélatonine','Melatonin'],def:1,max:1,grp:'soir',nut:{mela:1.7,b6:2.8},d:['1,7 mg, 30 à 60 min avant le coucher','1.7 mg, 30 to 60 min before bed']},
 elec:{n:['Électrolytes','Electrolytes'],def:2,max:5,grp:'trig',trig:'heat',nut:{k:150,na:58,mg:32.5,zn:1},d:['potassium surtout, peu de sodium','mostly potassium, little sodium']},
 shake:{n:['Shake whey + lait d’amande','Whey + almond milk shake'],def:1,max:2,grp:'trig',trig:'muscu',nut:{prot:22,leu:2.1,kcal:171},d:['≈ 22 g de protéines, 2,1 g de leucine','≈ 22 g protein, 2.1 g leucine']}};
const PN=id=>P[id].n[LG==='en'?1:0],PD=id=>P[id].d[LG==='en'?1:0];
const CAF=90;let WEIGHT=54,PT=[1.2*WEIGHT,1.6*WEIGHT],BIRTH=1995;
/* Objectifs du jour réglés dans Foodvisor (surchargés par le serveur) */
let FT={kcal:1800,prot:106,carbs:217,fat:64,fib:29};
let HRMAX=186; // FC max : réglée, observée en séance ou estimée selon l'âge (208 − 0,7 × âge)
const COL={pos:'#3df2c0',neu:'#7690a6',mix:'#ffc35c',neg:'#ff5f78'};
function setData(){const k=LG==='en'?1:0;
 SYSB.forEach((s,i)=>{SYS[i].n=s[1][k];SYS[i].sub=s[2][k];SYS[i].sig=s[3]?s[3][k]:null});
 SN=Object.fromEntries(SYS.map(s=>[s.id,s.n]));
 STL=k?{pos:'Positive',neu:'Neutral',mix:'Mixed',neg:'Negative'}:{pos:'Positif',neu:'Neutre',mix:'Mitigé',neg:'Négatif'};
 WD=k?['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']:['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
 MO=k?['January','February','March','April','May','June','July','August','September','October','November','December']:['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']}
setData();

/* ---------- utilitaires ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const fromKey=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const mins=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const hm=m=>{m=Math.round(m);return LG==='en'?pad(Math.floor(m/60))+':'+pad(m%60):Math.floor(m/60)+' h '+pad(m%60)};
const hdur=h=>{const m=Math.round(h*60);return LG==='en'?Math.floor(m/60)+'h '+pad(m%60):Math.floor(m/60)+' h '+pad(m%60)};
const hh=t=>LG==='en'?t:t.replace(':',' h ');
const fr=(n,d=0)=>n.toLocaleString(LG==='en'?'en-GB':'fr-FR',{maximumFractionDigits:d,minimumFractionDigits:d});
const nowHM=()=>{const n=new Date();return pad(n.getHours())+':'+pad(n.getMinutes())};
const rng=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}};
const sg=v=>(v>=0?'+':'−')+fr(Math.abs(v));
const P_=()=>LG==='en'?'%':' %';

/* ---------- historique de démo ---------- */
const TODAY=new Date();TODAY.setHours(0,0,0,0);
const TK=key(TODAY);
const DAYS={};let MODE='demo',LIVE=null;
/* Bilan sanguin : bilans enregistrés, et état de la vue Bilan (ouverte ? organe visé ?) lu par la scène 3D. */
let LABS=[],BIL={on:false,focus:null};
/* Cardio simulé pour la démo : FC moyenne, max et minutes par zone selon le type de séance */
function demoHr(s,r){const p={muscu:[.62,.82,[.25,.35,.25,.12,.03]],hiit:[.8,.96,[.1,.15,.2,.33,.22]],course:[.8,.92,[.05,.15,.45,.3,.05]],cardio:[.7,.85,[.1,.4,.4,.1,0]]}[s.type];if(!p)return{};
 const j=.95+r()*.1;return{avgHr:Math.round(HRMAX*p[0]*j),maxHr:Math.round(HRMAX*p[1]*j),zones:p[2].map(x=>Math.round(x*s.min*j*10)/10),src:s.type==='course'?'garmin':'oura',hrSrc:s.type==='course'?'garmin':'oura',te:s.type==='course'?Math.round((2.6+r())*10)/10:undefined}}
const TPL={0:[{type:'hiit',min:25,time:'10:30'}],1:[{type:'muscu',min:50,time:'18:45'}],2:[{type:'course',min:35,time:'18:30'}],3:[{type:'hiit',min:30,time:'19:00'}],4:[{type:'muscu',min:45,time:'12:30'}],5:[],6:[{type:'course',min:40,time:'10:00'}]};
function genDemo(){
 for(const k in DAYS)delete DAYS[k];
 let prev=null;const hrvH=[],rhrH=[];
 for(let i=60;i>=0;i--){
  const dt=addD(TODAY,-i),k=key(dt),r=rng(dt.getFullYear()*1000+dt.getMonth()*40+dt.getDate()),wd=dt.getDay();
  const ses=TPL[wd].filter(()=>r()>.12).map(s=>({...s,...demoHr(s,r)}));
  const sauna=(wd===2||wd===4||(wd===6&&r()>.6))&&r()>.15?{n:r()>.5?4:3,min:15,temp:80,time:'19:30'}:null;
  const cold=sauna&&r()>.45?{min:2,temp:10,time:'20:40'}:null;
  const late=r()<.4;
  const coffees=['08:05','11:30'].concat(late?['15:'+pad(Math.floor(r()*50))]:r()>.5?['13:10']:[]);
  const alcohol=(wd===5||wd===6)&&r()<.3?2:0;
  const n=()=>r()*2-1;
  const pl=prev||{late:false,sauna:null,alcohol:0};
  const dur=7.2+n()*.55-(pl.late?.35:0)+(pl.sauna?.18:0)-(pl.alcohol?.4:0);
  const deep=Math.round(70+n()*10+(pl.sauna?11:0)-(pl.late?8:0)-(pl.alcohol?10:0));
  const hrv=Math.round(50+n()*4-(pl.late?5:0)+(pl.sauna?4:0)-(pl.alcohol?8:0)+(dur-7)*3);
  const rhr=Math.round(56+n()*1.5-(pl.sauna?1:0)+(pl.alcohol?2:0));
  const avg=a=>a.length?a.slice(-30).reduce((x,y)=>x+y,0)/Math.min(30,a.length):null;
  const hrv30=Math.round(avg(hrvH)||50),rhr30=Math.round(avg(rhrH)||56);
  hrvH.push(hrv);rhrH.push(rhr);
  const t=(p,v)=>r()<p?v:0;
  const muscu=ses.some(s=>s.type==='muscu');
  const checks={d3k2:t(.94,3),vitc:t(.9,8),crea:t(.93,5),omega:t(.92,3),bresil:t(.9,2),mct:t(.72,5),qualia:(wd===2||wd===4||wd===6)?t(.9,6):0,mag:t(.95,1),mela:t(.96,1),elec:(sauna||ses.length)?t(.8,2):0,shake:muscu?t(.85,1):0};
  const readiness=Math.max(40,Math.min(95,Math.round(72+(hrv-hrv30)*1.3+(dur-7.2)*9-(pl.alcohol?8:0))));
  DAYS[k]={date:k,readiness,sleep:{dur,deep,hrv,hrv30,rhr,rhr30,temp:Math.round(n()*20)/100,bed:'23:'+pad(20+Math.floor(r()*30))},steps:Math.round(4500+r()*6500),sitMax:Math.round(40+r()*130),sessions:ses,sauna,cold,coffees,alcohol,nut:{prot:Math.round(40+r()*24),fiber:r()<.7,ultra:r()<.15,late:r()<.2},food:r()<.85?{kcal:Math.round(1450+r()*550),prot:Math.round(62+r()*40),carbs:Math.round(130+r()*90),fat:Math.round(45+r()*25),fib:Math.round(13+r()*15),src:'capture',at:null}:null,checks,times:{}};
  prev={late,sauna,alcohol};
 }
 const d=DAYS[TK];
 Object.assign(d,{readiness:74,sleep:{...d.sleep,dur:6.87,deep:58,hrv:58,rhr:54,temp:.08,bed:'23:40'},steps:6240,sitMax:135,sessions:[{type:'muscu',min:45,time:'12:30'}],sauna:{n:4,min:15,temp:80,time:'18:15'},cold:{min:2,temp:10,time:'19:20'},coffees:['08:05','11:40','15:10'],alcohol:0,nut:{prot:44,fiber:true,ultra:false,late:false},food:{kcal:1180,prot:64,carbs:118,fat:46,fib:14,src:'capture',at:null},checks:{d3k2:3,vitc:8,crea:5,omega:3,bresil:2,mct:5,qualia:6,mag:0,mela:0,elec:0,shake:1},times:{d3k2:'08:12',vitc:'08:12',crea:'08:12',omega:'08:12',bresil:'08:12',mct:'08:05',qualia:'08:20',shake:'13:25'}});
}

/* ---------- données réelles (API de l'app) ---------- */
let state={cur:TK,edits:{}};
const bedOf=d=>(d&&d.sleep&&d.sleep.bed)||'23:30';
/* Oura n'a pas de type « sauna » : elle enregistre « Other » et renomme ensuite (« Sauna », « Sauna et bain froid »). Un « Other » d'Oura sans nom est donc un sauna. */
const wName=w=>/^other$/i.test(w.label)&&w.name?w.name:w.label;
const isCold=w=>/froid|\bcold\b|ice bath|plunge/i.test(w.label+' '+(w.name||''));
const isSauna=w=>/sauna|hammam/i.test(w.label+' '+(w.name||''))||(w.source==='oura'&&/^other$/i.test(w.label)&&!w.name);
const isHeat=w=>isSauna(w)||isCold(w);
const emptyDay=k=>({date:k,sleep:null,steps:0,sitMax:0,sessions:[],sauna:null,cold:null,coffees:[],alcohol:0,nut:{prot:null,fiber:null,ultra:false,late:false},food:null,checks:{},times:{},vo2:null,cva:null,real:false});
/** Transforme l'état renvoyé par /api/state en journées pour le moteur. */
function loadLive(S){LABS=Array.isArray(S.labs)?S.labs:[];if(typeof HPLAN!=='undefined')HPLAN=S.labPlan||null;
 for(const k in DAYS)delete DAYS[k];
 WEIGHT=S.profile?.weightKg||54;PT=[1.2*WEIGHT,1.6*WEIGHT];BIRTH=S.profile?.birthYear||1995;if(S.profile?.food)FT={...FT,...S.profile.food};
HRMAX=S.profile?.hrMax||Math.round(208-.7*(new Date().getFullYear()-BIRTH));
 const recs=Object.fromEntries((S.days||[]).map(r=>[r.day,r])),man=S.manual||{};
 const first=[...Object.keys(recs),...Object.keys(man)].sort()[0]||TK;
 let dt=fromKey(first<key(addD(TODAY,-120))?key(addD(TODAY,-120)):first);
 const hrvH=[],rhrH=[],avg=a=>a.length?Math.round(a.slice(-30).reduce((x,y)=>x+y,0)/Math.min(30,a.length)):null;
 while(dt<=TODAY){const k=key(dt),r=recs[k],m=man[k]||{},d=emptyDay(k);
  if(r){d.real=true;
   if(r.sleepMin){d.sleep={dur:r.sleepMin/60,deep:r.deepMin??null,hrv:r.hrvMs??null,rhr:r.restingHr??null,temp:r.tempDev??0,bed:r.bedtime||'23:30',resp:r.respRate??null,hrv30:avg(hrvH),rhr30:avg(rhrH)};if(r.hrvMs!=null)hrvH.push(r.hrvMs);if(r.restingHr!=null)rhrH.push(r.restingHr)}
   d.steps=r.steps??0;d.sitMax=r.sitMaxMin??0;d.vo2=r.vo2max??null;d.cva=r.vascularAge??null;d.readiness=r.readiness??null;
   d.sessions=(r.workouts||[]).filter(w=>w.kind!=='other'&&w.minutes>=5).map(w=>({type:w.kind,min:w.minutes,time:w.time,label:w.label,src:w.source,avgHr:w.avgHr,maxHr:w.maxHr,zones:w.zones,kcal:w.kcal,te:w.te,teAn:w.teAn,load:w.load,intensity:w.intensity,hrSrc:w.hrSrc}));
   {const sw=(r.workouts||[]).find(w=>isSauna(w)&&w.maxHr);d.saunaHr=sw?{avg:sw.avgHr,max:sw.maxHr,src:sw.hrSrc}:null}
   // Sport : ni marche, ni sauna ou bain froid, ni tâches ménagères. Le sauna a son propre objectif et son propre effet sur le corps.
   const sp=(r.workouts||[]).filter(w=>!isHeat(w)&&!/walk|marche|balade|house|clean|garden|m[eé]nage|jardin|meditat|breath/i.test(wName(w)));
   d.sportN=sp.filter(w=>w.minutes>=15&&!/^other$/i.test(wName(w))).length;
   // Séances proposées dans Activités. nogoal : trop vague pour compter seule dans l'objectif.
   d.acts=sp.filter(w=>w.minutes>=5).map(w=>({type:w.kind,min:w.minutes,time:w.time,label:wName(w),src:w.source,avgHr:w.avgHr,maxHr:w.maxHr,zones:w.zones,kcal:w.kcal,hrSrc:w.hrSrc,...(/^other$/i.test(wName(w))?{nogoal:true}:{})}));
   // Toutes les activités avec zones (marche comprise, sauna exclu) : c'est ce que compte Oura dans ses minutes par zone.
   d.zoneActs=(r.workouts||[]).filter(w=>w.zones&&w.zones.some(v=>v>0)&&!isHeat(w)).map(w=>({zones:w.zones,label:w.label,min:w.minutes}));
   const tags=r.tags||[],tg=k=>tags.filter(t=>t.kind===k);
   if(tg('sauna').length)d.sauna={n:3,min:15,temp:80,time:tg('sauna')[0].time};
   // Sauna enregistré comme activité : durée réelle, sans température ni nombre de passages. Il prime sur le tag.
   {const ws=(r.workouts||[]).filter(isSauna).sort((a,b)=>a.time<b.time?-1:1);
    if(ws.length)d.sauna={n:1,min:Math.round(ws.reduce((s,w)=>s+w.minutes,0)),time:ws[0].time,act:ws[0].source==='garmin'?'Garmin':'Oura'}}
   if(tg('cold').length)d.cold={min:2,temp:10,time:tg('cold')[0].time};
   // « Sauna et bain froid » : le bain suit le sauna, durée et température estimées. « Bain froid » seul : durée réelle.
   else{const cw=(r.workouts||[]).find(isCold);if(cw)d.cold=isSauna(cw)?{min:2,temp:10,time:hmc(mins(cw.time)+cw.minutes),est:1}:{min:Math.max(1,Math.round(cw.minutes)),temp:10,time:cw.time}}
   d.coffees=tg('coffee').map(t=>t.time).sort();d.alcohol=tg('alcohol').length}
  // Une saisie vide n'efface un tag Oura que si ce tag était visible quand elle l'a retiré (m.off).
  d.tagged=Object.fromEntries(TAGF.map(f=>[f,!noVal(d[f])]));
  const keep=f=>m[f]!==undefined&&!(noVal(m[f])&&d.tagged[f]&&!(m.off&&m.off[f]));
  if(keep('sauna'))d.sauna=m.sauna;if(keep('cold'))d.cold=m.cold;if(keep('coffees'))d.coffees=[...(m.coffees||[])];if(keep('alcohol'))d.alcohol=m.alcohol||0;if(m.prot!==undefined)d.nut.prot=m.prot;if(m.food!==undefined)d.food=m.food;
  d.goals={...(m.goals||{})};d.checks={...(m.checks||{})};d.times={...(m.times||{})};d.saved=snap(d);
  DAYS[k]=d;dt=addD(dt,1)}
 // VO2 max et âge cardiovasculaire : historique d'un an, posé sur les jours connus
 for(const x of S.heart?.vo2||[])if(DAYS[x.day])DAYS[x.day].vo2=x.v;
 for(const x of S.heart?.cva||[])if(DAYS[x.day])DAYS[x.day].cva=x.v;
 if(typeof applySport==='function'){SPORT={sessions:[],types:[],zones:[],mus:{},...(S.sport||{})};applySport()}
 if(typeof nuLoad==='function')nuLoad(S.nutrition);
}
const demoSave=()=>{try{localStorage.setItem('holo-demo',JSON.stringify(state.edits))}catch(e){}};
function applyDemoEdits(){try{state.edits=JSON.parse(localStorage.getItem('holo-demo')||'{}')||{}}catch(e){state.edits={}}
 for(const k in state.edits)if(DAYS[k])Object.assign(DAYS[k],state.edits[k])}
const patchOf=d=>({checks:d.checks,times:d.times,coffees:d.coffees,sauna:d.sauna,cold:d.cold,alcohol:d.alcohol,prot:d.nut.prot,food:d.food||null});
const TAGF=['sauna','cold','coffees','alcohol'],noVal=v=>v==null||v===0||(Array.isArray(v)&&!v.length);
const snap=d=>Object.fromEntries(Object.entries(patchOf(d)).map(([f,v])=>[f,JSON.stringify(v)]));
/** Seulement ce qui a changé depuis le dernier enregistrement : un tag Oura arrivé plus tard reste visible. */
function changesOf(d){const sv=d.saved||{},p=Object.fromEntries(Object.entries(patchOf(d)).filter(([f,v])=>JSON.stringify(v)!==sv[f]));
 const off=TAGF.filter(f=>f in p).map(f=>[f,noVal(p[f])&&!!(d.tagged&&d.tagged[f])]);if(off.length)p.off=Object.fromEntries(off);return p}

/* ---------- moteur d'impact ---------- */
const weekCount=(k,id)=>{let c=0;for(let i=0;i<7;i++){const d=DAYS[key(addD(fromKey(k),-i))];if(d&&d.checks[id])c++}return c};
const satCount=(k,id)=>{let c=0;for(let i=0;i<28;i++){const d=DAYS[key(addD(fromKey(k),-i))];if(d&&d.checks[id])c++}return c};
function nutrients(d){
 const t={};for(const id in P){const q=d.checks[id]||0;for(const n in P[id].nut)t[n]=(t[n]||0)+P[id].nut[n]*q}
 t.caf=(t.caf||0)+d.coffees.length*CAF;
 // Les totaux Foodvisor font foi : le shake y est déjà noté. Sans eux, estimation des repas + shake de la checklist.
 t.protTot=d.food?d.food.prot:(d.nut.prot||0)+(t.prot||0);return t}
function caffeineAtBed(d){
 const b=bedOf(d),bed=mins(b)+(mins(b)<600?1440:0);
 let r=d.coffees.reduce((a,t)=>a+CAF*Math.pow(.5,Math.max(0,bed-mins(t))/300),0);
 if(d.checks.qualia)r+=P.qualia.nut.caf*d.checks.qualia*Math.pow(.5,(bed-mins(d.times.qualia||'08:20'))/300);
 return r}
const I=(sys,v,kind,grade,text,ref)=>({sys,v,kind,grade,text,ref});
function actions(d){
 const A=[],s=d.sleep,nt=nutrients(d),bed=bedOf(d),pc=P_();
 // sommeil
 if(s){const im=[],r=s.hrv!=null&&s.hrv30?s.hrv/s.hrv30:1,dv=(r>=1?'+':'')+fr((r-1)*100)+pc;
  if(s.hrv!=null&&s.hrv30)im.push(I('ner',r>1.08?2:r<.92?-1:0,'Mesuré','A',T(`HRV nocturne (RMSSD) ${s.hrv} ms, ${dv} par rapport à ta ligne de base sur 30 jours (${s.hrv30} ms). Reflet du tonus vagal, donc de l’équilibre entre activité parasympathique et sympathique.`,`Nightly HRV (RMSSD) ${s.hrv} ms, ${dv} versus your 30-day baseline (${s.hrv30} ms). It reflects vagal tone, the balance between parasympathetic and sympathetic activity.`),'hrv'));
  if(s.rhr!=null&&s.rhr30)im.push(I('coe',s.rhr<=s.rhr30-1?1:s.rhr>s.rhr30+2?-1:0,'Mesuré','A',T(`FC au repos ${s.rhr} bpm (ligne de base : ${s.rhr30}). Une hausse de plus de 3 bpm traduit souvent une charge allostatique : stress, infection débutante, alcool ou surcharge d’entraînement.`,`Resting HR ${s.rhr} bpm (baseline: ${s.rhr30}). A rise of more than 3 bpm often signals allostatic load: stress, an early infection, alcohol or training overload.`)));
  const tv=(s.temp>=0?'+':'')+fr(s.temp,2),hot=Math.abs(s.temp)>.5;
  im.push(I('imm',hot?-1:0,'Mesuré','B',T(`Écart de température ${tv} °C : ${hot?'à surveiller, possible fatigue ou début d’infection':'dans ta normale'}.`,`Temperature deviation ${tv} °C: ${hot?'worth watching, possible fatigue or early infection':'within your normal range'}.`)));
  const v=s.dur>=7.5?2:s.dur>=7?1:s.dur>=6.5?0:-2;
  im.push(I('cer',v,'Attendu','A',s.dur>=7?T('Durée suffisante : le sommeil lent profond (N3) soutient la consolidation mnésique et la clairance glymphatique des déchets métaboliques, dont la β-amyloïde.','Enough sleep: deep slow-wave sleep (N3) supports memory consolidation and glymphatic clearance of metabolic waste, including β-amyloid.'):T(`${hdur(s.dur)} : sous ta cible de 7 h 30. La restriction répétée s’accumule : 6 h par nuit pendant 14 jours dégradent l’attention soutenue autant qu’une nuit blanche.`,`${hdur(s.dur)}: below your 7h 30 target. Repeated restriction adds up: 6 hours a night for 14 days impairs sustained attention as much as a night without sleep.`),s.dur>=7?'xie':'debt'));
  im.push(I('met',s.dur<6.5?-1:0,'Attendu','A',s.dur<6.5?T('Une nuit courte réduit la sensibilité à l’insuline et la tolérance au glucose le lendemain, avec un cortisol vespéral plus élevé.','A short night lowers insulin sensitivity and glucose tolerance the next day, with higher evening cortisol.'):T('Durée compatible avec une sensibilité à l’insuline normale le lendemain.','Duration compatible with normal insulin sensitivity the next day.'),'spiegel'));
  im.push(I('hor',v>0?1:0,'Attendu','B',T(`Coucher à ${hh(bed)}. La régularité des horaires synchronise l’horloge centrale (noyau suprachiasmatique) ; dans la UK Biobank, elle prédit la mortalité mieux que la durée de sommeil.`,`In bed at ${hh(bed)}. Regular timing entrains the central clock (suprachiasmatic nucleus); in the UK Biobank it predicted mortality better than sleep duration.`),'reg'));
  const need=Math.max(0,7.5-s.dur)*60;
  A.push({id:'sleep',l:T('Sommeil','Sleep'),sub:hdur(s.dur)+(s.hrv!=null?` · HRV ${s.hrv}`:''),im,q:T(`${hdur(s.dur)} de sommeil${s.deep!=null?` · ${s.deep} min de sommeil profond`:''} · coucher ${hh(bed)}`,`${hdur(s.dur)} of sleep${s.deep!=null?` · ${s.deep} min deep sleep`:''} · bedtime ${hh(bed)}`),reco:need>5?T(`Il te manque ${Math.round(need)} min pour atteindre 7 h 30 : vise un coucher vers ${hm(mins(bed)-need)} ce soir.`,`You are ${Math.round(need)} min short of 7h 30: aim for bed around ${hm(mins(bed)-need)} tonight.`):T('Ta cible de 7 h 30 est atteinte : garde la même heure de coucher.','You reached your 7h 30 target: keep the same bedtime.')})}
 // café
 if(d.coffees.length){const last=d.coffees[d.coffees.length-1],lm=mins(last),cb=caffeineAtBed(d),q=d.checks.qualia?100:0,n=d.coffees.length;
  const im=[I('cer',1,'Attendu','A',T('Antagoniste des récepteurs à l’adénosine A1 et A2A : vigilance et temps de réaction améliorés pendant la demi-vie, d’environ 5 h (très variable selon le génotype CYP1A2).','Adenosine A1 and A2A receptor antagonist: better alertness and reaction time over its half-life of about 5 hours (highly variable with CYP1A2 genotype).')),
   I('coe',nt.caf>400?-1:0,'Attendu','B',nt.caf>400?T(`${fr(nt.caf)} mg : au-dessus du repère EFSA de 400 mg.`,`${fr(nt.caf)} mg: above the EFSA 400 mg reference.`):T('Jusqu’à 400 mg par jour, aucun risque cardiovasculaire établi chez l’adulte en bonne santé.','Up to 400 mg a day, no established cardiovascular risk in healthy adults.'),'efsa')];
  if(lm>=840){im.push(I('ner',-1,'Attendu','A',T(`Dernier café à ${hh(last)} : il restera environ ${fr(cb)} mg de caféine à ton coucher (demi-vie ≈ 5 h). La caféine réduit le sommeil lent profond et allonge la latence d’endormissement : prise 6 h avant le coucher, elle retire encore plus d’une heure de sommeil.`,`Last coffee at ${hh(last)}: about ${fr(cb)} mg of caffeine will remain at bedtime (half-life ≈ 5 h). Caffeine reduces slow-wave sleep and lengthens sleep latency: taken 6 hours before bed, it still costs more than an hour of sleep.`),'caf'));im.push(I('hor',-1,'Attendu','B',T('Prise le soir, la caféine retarde la phase de mélatonine (DLMO) d’environ 40 minutes.','Taken in the evening, caffeine delays the melatonin phase (DLMO) by about 40 minutes.'),'burke'))}
  A.push({id:'cafe',l:T(`Café × ${n}`,`Coffee × ${n}`),sub:T(`dernier ${hh(last)}`,`last ${last}`),im,q:T(`Total caféine : ${fr(nt.caf)} mg (${n} café${n>1?"s":""} ≈ ${n*CAF} mg${q?' + Qualia Mind 100 mg':''}) · repère EFSA 400 mg/jour`,`Total caffeine: ${fr(nt.caf)} mg (${n} coffee${n>1?"s":""} ≈ ${n*CAF} mg${q?' + Qualia Mind 100 mg':''}) · EFSA reference 400 mg/day`),reco:lm>=840?T('Demain, dernier café avant 14 h. Ce soir, une routine calme et ta gomme de mélatonine 30 à 60 min avant le coucher limitent l’effet.','Tomorrow, last coffee before 14:00. Tonight, a calm routine and your melatonin gummy 30 to 60 min before bed limit the effect.'):T('Horaires de café sans impact attendu sur ta nuit.','Coffee timing with no expected impact on your night.')})}
 // compléments matin
 {const c=d.checks,ids=['d3k2','vitc','crea','omega','bresil'],done=ids.filter(i=>c[i]).length,im=[],sc=satCount(d.date,'crea');
  im.push(I('os',c.d3k2?1:0,'Attendu','A',c.d3k2?T(`Vitamine D3 ${fr(nt.vitD||0)} µg aujourd’hui : sa forme active (calcitriol) augmente l’absorption intestinale du calcium, la K2 (MK-7) active l’ostéocalcine par carboxylation.`,`Vitamin D3 ${fr(nt.vitD||0)} µg today: its active form (calcitriol) increases intestinal calcium absorption, and K2 (MK-7) activates osteocalcin through carboxylation.`):T('Vitamine D3 + K2 pas encore prise.','Vitamin D3 + K2 not taken yet.')));
  im.push(I('imm',(c.d3k2||c.vitc)?1:0,'Attendu','B',T(`Vitamine D, vitamine C (${fr(nt.vitC||0)} mg) et sélénium soutiennent les défenses ; effet sur des semaines, pas sur la journée.`,`Vitamin D, vitamin C (${fr(nt.vitC||0)} mg) and selenium support immune defences; the effect builds over weeks, not within a day.`)));
  im.push(I('coe',c.omega?1:0,'Attendu','B',c.omega?T('810 mg d’EPA + DHA : intégration aux membranes cellulaires et précurseurs des résolvines, médiateurs de la résolution de l’inflammation. Un effet sur les triglycérides demande 2 à 4 g par jour.','810 mg EPA + DHA: incorporated into cell membranes and precursors of resolvins, mediators of inflammation resolution. Lowering triglycerides takes 2 to 4 g a day.'):T('Oméga-3 pas encore pris.','Omega-3 not taken yet.'),'omega'));
  im.push(I('mus',c.crea?1:0,'Attendu','A',T(`Créatine : ${sc} jours sur 28, saturation musculaire ${sc>=24?'atteinte':'en cours'}. Le pool de phosphocréatine musculaire augmente d’environ 20 %, ce qui accélère la resynthèse d’ATP lors des efforts brefs et intenses.`,`Creatine: ${sc} of 28 days, muscle saturation ${sc>=24?'reached':'in progress'}. The muscle phosphocreatine pool rises by about 20%, speeding ATP resynthesis during short, intense efforts.`),'crea'));
  im.push(I('cer',(c.omega||c.crea||c.qualia)?1:0,'Attendu','C',T('Oméga-3, créatine et Qualia Mind : effets cognitifs possibles, preuves encore limitées.','Omega-3, creatine and Qualia Mind: possible cognitive effects, evidence still limited.')));
  im.push(I('hor',c.bresil?1:0,'Attendu','B',T('Deux noix du Brésil couvrent le sélénium, cofacteur des désiodases qui convertissent la T4 en T3 active ; au-delà, risque d’excès (sélénose).','Two Brazil nuts cover selenium, a cofactor of the deiodinases that convert T4 into active T3; more risks excess (selenosis).'),'selen'));
  if(c.mct)im.push(I('met',0,'Attendu','C',T(`${c.mct} ml de MCT : ≈ ${fr(c.mct*8.6)} kcal, transformés en partie en cétones ; effet sur le cholestérol peu clair.`,`${c.mct} ml of MCT: ≈ ${fr(c.mct*8.6)} kcal, partly converted into ketones; effect on cholesterol unclear.`)));
  const wq=weekCount(d.date,'qualia'),wm=weekCount(d.date,'mct');
  A.push({id:'matin',l:T('Compléments matin','Morning supplements'),sub:`${done}/5${c.qualia?' · Qualia':''}${c.mct?' · MCT':''}`,im,q:T(`${done} sur 5 produits du matin · Qualia ${wq}/3 et MCT ${wm}/5 cette semaine`,`${done} of 5 morning products · Qualia ${wq}/3 and MCT ${wm}/5 this week`),reco:(nt.vitD||0)>=90?T(`Vitamine D à ${fr(nt.vitD)} µg aujourd’hui avec Qualia : 90 % de la limite EFSA (100 µg). Rien à changer, mais pas de vitamine D en plus.`,`Vitamin D at ${fr(nt.vitD)} µg today with Qualia: 90% of the EFSA upper limit (100 µg). Nothing to change, but no extra vitamin D.`):T('Prends les oméga-3 avec ton premier repas : ils s’absorbent mieux avec du gras.','Take the omega-3 with your first meal: they absorb better with fat.')})}
 // séances
 d.sessions.forEach((se,si)=>{const m={muscu:{l:T('Musculation','Strength training'),im:[I('mus',2,'Attendu','A',T('Tension mécanique : activation de la voie mTORC1 et synthèse protéique myofibrillaire élevée pendant 24 à 48 h.','Mechanical tension: mTORC1 activation and elevated myofibrillar protein synthesis for 24 to 48 hours.'),'strength'),I('os',1,'Attendu','A',T('La charge mécanique entretient la densité osseuse.','Mechanical loading maintains bone density.')),I('met',1,'Attendu','A',T('Contraction musculaire : translocation des transporteurs GLUT4, sensibilité à l’insuline accrue pendant 24 à 48 h.','Muscle contraction: GLUT4 transporter translocation, higher insulin sensitivity for 24 to 48 hours.')),I('cer',1,'Attendu','B',T('Humeur et fonctions exécutives soutenues.','Supports mood and executive function.'))]},
   course:{l:T('Course','Run'),im:[I('coe',2,'Attendu','A',T('Travail aérobie : biogenèse mitochondriale (PGC-1α) et volume d’éjection systolique accru. La VO2 max est l’un des meilleurs prédicteurs de mortalité toutes causes.','Aerobic work: mitochondrial biogenesis (PGC-1α) and larger stroke volume. VO2 max is one of the strongest predictors of all-cause mortality.'),'vo2'),I('res',1,'Attendu','A',T('Capacité aérobie entretenue.','Maintains aerobic capacity.')),I('os',1,'Attendu','B',T('Les impacts renforcent l’os des jambes.','Impact loading strengthens leg bones.')),I('cer',1,'Attendu','B',T('Effet favorable sur l’humeur.','Positive effect on mood.'))]},
   cardio:{l:T('Cardio','Cardio')+(se.label?' · '+se.label.replace(/_/g,' '):''),im:[I('coe',2,'Attendu','A',T('Travail aérobie : biogenèse mitochondriale (PGC-1α) et volume d’éjection systolique accru.','Aerobic work: mitochondrial biogenesis (PGC-1α) and larger stroke volume.'),'vo2'),I('res',1,'Attendu','A',T('Capacité aérobie entretenue.','Maintains aerobic capacity.')),I('cer',1,'Attendu','B',T('Effet favorable sur l’humeur.','Positive effect on mood.'))]},
   hiit:{l:'HIIT',im:[I('coe',2,'Attendu','A',T('Intervalles à haute intensité : gain de VO2 max supérieur à l’endurance continue, à durée égale.','High-intensity intervals: larger VO2 max gains than continuous endurance for the same time.'),'hiit'),I('met',2,'Attendu','A',T('Glycémie et sensibilité à l’insuline améliorées.','Better blood glucose and insulin sensitivity.')),I('mus',1,'Attendu','B',T('Gainage et renforcement au poids du corps.','Core and bodyweight strengthening.'))]}}[se.type];
  const sh=d.checks.shake,cz=cardioOf(se);
  if(cz)m.im.unshift(cz.im);
  A.push({id:'ses-'+si,at:se.time,kind:se.type,l:m.l,sub:`${se.min} min · ${hh(se.time)}`+(se.avgHr?` · ${se.avgHr} bpm`:'')+(se.src==='garmin'?' · Garmin':''),im:m.im,q:T(`${se.min} min à ${hh(se.time)} · ${se.zl?se.zl+' · ':''}séance ${se.zl?'notée':'détectée'}`,`${se.min} min at ${se.time} · ${se.zl?se.zl+' · ':''}session ${se.zl?'logged':'detected'}`)+(cz?' · '+cz.q:''),reco:se.type==='muscu'?(sh?T('Shake pris : ≈ 22 g de protéines et 2,1 g de leucine, le bas du repère de 2 à 3 g. 30 g de whey donneraient ≈ 2,4 g.','Shake taken: ≈ 22 g protein and 2.1 g leucine, the low end of the 2 to 3 g reference. 30 g of whey would give ≈ 2.4 g.'):T('Pense au shake : ≈ 22 g de protéines dans l’heure qui suit.','Remember the shake: ≈ 22 g protein within the hour.')):T('Récupération : hydratation et un repas avec des protéines dans les 2 heures.','Recovery: fluids and a protein-rich meal within 2 hours.')})});
 // sauna
 if(d.sauna){const sa=d.sauna,tot=sa.n*sa.min,wk=[...Array(7)].filter((_,i)=>{const x=DAYS[key(addD(fromKey(d.date),-i))];return x&&x.sauna}).length;
  const sh=d.saunaHr,shTxt=sh?T(` · FC ${sh.avg?sh.avg+' bpm en moyenne, ':''}jusqu’à ${sh.max} bpm`,` · HR ${sh.avg?sh.avg+' bpm on average, ':''}up to ${sh.max} bpm`):'';
  A.push({id:'sauna',l:'Sauna',sub:(sa.act?`${sa.min} min · ${hh(sa.time)}`:`${sa.n} × ${sa.min} min · ${sa.temp} °C`)+(sh?` · ${sh.max} bpm`:''),q:T(`${sa.act?`${tot} min`:`${sa.n} × ${sa.min} min à ${sa.temp} °C (${tot} min)`} à ${hh(sa.time)}${sa.act?` · activité ${sa.act}`:''} · ${wk} séance${wk>1?'s':''} sur 7 jours`,`${sa.act?`${tot} min`:`${sa.n} × ${sa.min} min at ${sa.temp} °C (${tot} min)`} at ${sa.time}${sa.act?` · ${sa.act} activity`:''} · ${wk} session${wk>1?'s':''} in 7 days`)+shTxt,
   im:[I('coe',2,'Attendu','B',T('Le stress thermique fait monter la fréquence cardiaque comme un effort modéré. Dans la cohorte finlandaise KIHD, 4 à 7 séances par semaine sont associées à 50 % de mortalité cardiovasculaire en moins qu’une seule (étude observationnelle). Mécanismes : vasodilatation, baisse de la rigidité artérielle, induction des protéines de choc thermique (HSP70).','Heat stress raises heart rate like moderate exercise. In the Finnish KIHD cohort, 4 to 7 sessions a week were associated with 50% lower cardiovascular mortality than one (observational study). Mechanisms: vasodilation, lower arterial stiffness, induction of heat shock proteins (HSP70).'),'sauna'),
    ...(sh?[I('coe',1,sh.src==='garmin'?'Garmin':'Mesuré','B',T(`Ta FC est montée jusqu’à ${sh.max} bpm, soit ${Math.round(sh.max/HRMAX*100)} % de ta FC max : la charge cardiaque d’un effort ${sh.max/HRMAX>=.7?'modéré à soutenu':'léger à modéré'}, sans contrainte mécanique.`,`Your HR rose to ${sh.max} bpm, ${Math.round(sh.max/HRMAX*100)} % of your max: the cardiac load of ${sh.max/HRMAX>=.7?'moderate to vigorous':'light to moderate'} exercise, with no mechanical strain.`),'sauna')]:[]),
    I('ner',1,'Attendu','B',T('Activation sympathique pendant la séance, puis rebond parasympathique ; ta HRV de la nuit dira si c’est le cas chez toi.','Sympathetic activation during the session, then a parasympathetic rebound; tonight’s HRV will show whether that holds for you.'),'saunaRev'),
    I('mus',1,'Attendu','C',T('Récupération musculaire possible, preuves limitées.','Possible muscle recovery, limited evidence.')),
    I('imm',0,'Attendu','C',T('Effet sur l’immunité suggéré, pas démontré.','Effect on immunity suggested, not demonstrated.'))],
   reco:T(`Bois environ 0,5 à 1 L d’eau dans l’heure (ordre de grandeur pour ${tot} min de sauna ; pèse-toi avant et après pour affiner). ${d.checks.elec?'Électrolytes pris :':'Électrolytes pas encore cochés.'} Ils apportent surtout du potassium ; un repas salé compense mieux le sodium perdu par la sueur.`,`Drink about 0.5 to 1 L of water within the hour (a rough figure for ${tot} min of sauna; weigh yourself before and after to refine it). ${d.checks.elec?'Electrolytes taken:':'Electrolytes not ticked yet.'} They mostly provide potassium; a salty meal replaces the sodium lost in sweat better.`)})}
 // bain froid
 if(d.cold){const co=d.cold,mu=d.sessions.find(x=>x.type==='muscu'),gap=mu?(mins(co.time)-mins(mu.time)-mu.min)/60:99;
  A.push({id:'cold',l:T('Bain froid','Cold plunge'),sub:co.est?T('après le sauna','after the sauna'):`${co.min} min · ${co.temp} °C`,q:co.est?T(`Après ton sauna, vers ${hh(co.time)} · durée et température estimées : ${co.min} min à ${co.temp} °C`,`After your sauna, around ${co.time} · estimated length and temperature: ${co.min} min at ${co.temp} °C`):T(`${co.min} min à ${co.temp} °C à ${hh(co.time)}`,`${co.min} min at ${co.temp} °C at ${co.time}`),
   im:[I('ner',1,'Attendu','B',T('Choc froid : forte libération de noradrénaline (jusqu’à 5 fois la valeur de repos lors d’immersions prolongées), d’où vigilance et humeur accrues pendant quelques heures.','Cold shock: a large noradrenaline release (up to 5 times resting levels in longer immersions), hence greater alertness and mood for a few hours.'),'coldNa'),I('imm',1,'Attendu','B',T('Inflammation et courbatures réduites après l’effort.','Less inflammation and soreness after exercise.')),
    I('mus',gap<6?-1:0,'Attendu','B',gap<6?T(`Moins de 6 h après ta muscu (${fr(gap,1)} h) : le froid atténue la signalisation anabolique (p70S6K) et les gains d’hypertrophie à long terme.`,`Less than 6 hours after your strength session (${fr(gap,1)} h): cold blunts anabolic signalling (p70S6K) and long-term hypertrophy gains.`):(mu?T(`${fr(gap,1)} h après ta muscu : aucun frein attendu sur la prise de muscle.`,`${fr(gap,1)} h after your strength session: no expected brake on muscle gain.`):T('Pas de séance de force aujourd’hui : aucun frein attendu sur la prise de muscle.','No strength session today: no expected brake on muscle gain.')),'cold')],
   reco:T('Entre progressivement, jamais seule dans l’eau très froide, et sors en cas de frissons incontrôlables ou d’engourdissement. Les jours de muscu, garde au moins 6 h d’écart.','Get in gradually, never alone in very cold water, and get out if you shiver uncontrollably or go numb. On strength days, keep at least 6 hours apart.')})}
 // pas
 {const st=d.steps,v=st>=8000?1:st<5000?-1:0;
  A.push({id:'pas',l:T('Pas','Steps'),sub:fr(st)+T(' pas',' steps'),q:T(`${fr(st)} pas aujourd’hui · donnée Oura`,`${fr(st)} steps today · Oura data`),im:[I('met',v,'Attendu','A',st>=8000?T('Dans une méta-analyse de 15 cohortes, la mortalité baisse jusqu’à un plateau vers 8 000 à 10 000 pas chez les moins de 60 ans.','In a meta-analysis of 15 cohorts, mortality falls until it plateaus around 8,000 to 10,000 steps in people under 60.'):T(`${fr(st)} pas : ${st<5000?'faible':'correct'} ; le bénéfice continue de grimper jusqu’à 8 000 à 10 000.`,`${fr(st)} steps: ${st<5000?'low':'fair'}; the benefit keeps rising up to 8,000 to 10,000.`)),I('coe',v,'Attendu','A',T('Relation dose-réponse entre pas quotidiens et santé cardiovasculaire.','Dose-response relationship between daily steps and cardiovascular health.'),'steps')],reco:st<8000?T(`Encore ${fr(8000-st)} pas pour 8 000 : environ ${Math.round((8000-st)/110)} min de marche.`,`${fr(8000-st)} more steps to 8,000: about ${Math.round((8000-st)/110)} min of walking.`):T('Objectif de pas atteint.','Step goal reached.')})}
 // sédentarité
 if(d.sitMax>=60){const v=d.sitMax>=120?-1:0;
  A.push({id:'sit',l:T('Assise','Sitting'),sub:T(`${hm(d.sitMax)} d’affilée`,`${hdur(d.sitMax/60)} straight`),q:T(`Plus longue période assise : ${hm(d.sitMax)} · alertes d’inactivité Oura`,`Longest sitting period: ${hdur(d.sitMax/60)} · Oura inactivity alerts`),im:[I('met',v,'Attendu','B',T('L’inactivité musculaire prolongée réduit l’activité de la lipoprotéine lipase et la captation du glucose ; des pauses actives toutes les 20 à 30 min abaissent glycémie et insulinémie post-prandiales.','Prolonged muscle inactivity reduces lipoprotein lipase activity and glucose uptake; active breaks every 20 to 30 min lower post-meal glucose and insulin.'),'sit'),I('coe',v,'Attendu','B',T('Circulation ralentie dans les jambes pendant l’immobilité prolongée.','Slower circulation in the legs during prolonged stillness.'))],reco:v<0?T('Lève-toi maintenant : 10 min de marche relancent la glycémie et la circulation. Ensuite, une pause debout toutes les 45 à 60 min.','Stand up now: 10 min of walking restarts glucose uptake and circulation. Then take a standing break every 45 to 60 min.'):T('Périodes assises raisonnables.','Reasonable sitting periods.')})}
 // nutrition : totaux Foodvisor (capture ou saisie) si présents, sinon l'estimation des protéines
 {const f=d.food,p=nt.protTot,known=!!f||d.nut.prot!=null,im=[],trained=d.sessions.some(s=>s.type!=='cardio'||s.min>=40);
  const now=new Date(),open=d.date===TK&&now.getHours()<20; // journée en cours : les totaux ne sont pas complets
  if(!known)im.push(I('mus',0,'Attendu','A',T(`Repas pas encore renseignés${p?` (shake : ${fr(p)} g)`:''}. Objectif Foodvisor : ${fr(FT.prot)} g de protéines, ${fr(FT.fib)} g de fibres, ${fr(FT.kcal)} kcal.`,`Meals not logged yet${p?` (shake: ${fr(p)} g)`:''}. Foodvisor goal: ${fr(FT.prot)} g protein, ${fr(FT.fib)} g fibre, ${fr(FT.kcal)} kcal.`),'prot'));
  else im.push(I('mus',p>=PT[0]?1:0,'Attendu','A',T(`${fr(p)} g de protéines pour un objectif de ${fr(FT.prot)} g. Repère scientifique : 1,2 à 1,6 g/kg, soit ${fr(PT[0])} à ${fr(PT[1])} g ; au-delà de 1,6 g/kg, le gain de masse maigre plafonne.`,`${fr(p)} g of protein against a ${fr(FT.prot)} g goal. Evidence range: 1.2 to 1.6 g/kg, i.e. ${fr(PT[0])} to ${fr(PT[1])} g; above 1.6 g/kg, lean mass gains plateau.`),'prot'));
  if(f){
   const fb=f.fib;
   im.push(I('int',fb>=FT.fib?1:fb>=15||open?0:-1,'Attendu','A',fb>=FT.fib?T(`${fr(fb)} g de fibres : objectif atteint. Les fibres fermentées par le microbiote produisent des acides gras à chaîne courte (butyrate), qui nourrissent la muqueuse du côlon et entretiennent la diversité bactérienne.`,`${fr(fb)} g of fibre: goal reached. Fibre fermented by the microbiota yields short-chain fatty acids (butyrate) that feed the colon lining and sustain bacterial diversity.`):T(`${fr(fb)} g de fibres sur ${fr(FT.fib)} g${open?' (journée en cours)':''}. Sous 15 g par jour, le microbiote manque de substrat fermentescible et produit moins de butyrate.`,`${fr(fb)} g of fibre out of ${fr(FT.fib)} g${open?' (day in progress)':''}. Below 15 g a day, the microbiota lacks fermentable substrate and produces less butyrate.`),'fibg'));
   if(fb>=25)im.push(I('coe',1,'Attendu','A',T(`Plus de 25 g de fibres : dans la méta-analyse du Lancet (185 cohortes, 58 essais), 25 à 29 g par jour sont associés à 15 à 30 % de mortalité cardiovasculaire et totale en moins, et à un LDL plus bas.`,`Over 25 g of fibre: in the Lancet meta-analysis (185 cohorts, 58 trials), 25 to 29 g a day is linked to 15 to 30 % lower cardiovascular and all-cause mortality, and lower LDL.`),'fib'));
   const ratio=f.kcal/FT.kcal;
   if(open)im.push(I('met',0,'Foodvisor','B',T(`${fr(f.kcal)} kcal à ce stade sur ${fr(FT.kcal)} : journée en cours, bilan ce soir.`,`${fr(f.kcal)} kcal so far out of ${fr(FT.kcal)}: day in progress, verdict tonight.`),'ebal'));
   else if(ratio>1.15)im.push(I('met',-1,'Foodvisor','B',T(`${fr(f.kcal)} kcal, soit ${fr(f.kcal-FT.kcal)} de plus que l’objectif. Un excédent ponctuel est sans effet ; répété, environ 7 700 kcal d’excédent font 1 kg de masse grasse.`,`${fr(f.kcal)} kcal, ${fr(f.kcal-FT.kcal)} above your goal. A one-off surplus is harmless; repeated, roughly 7,700 kcal of surplus adds 1 kg of fat mass.`),'ebal'));
   else if(ratio<.75&&trained)im.push(I('met',-1,'Foodvisor','A',T(`${fr(f.kcal)} kcal un jour d’entraînement, soit ${Math.round((1-ratio)*100)} % sous l’objectif : faible disponibilité énergétique, qui freine la récupération, la synthèse protéique et, si elle se répète, l’axe hormonal.`,`${fr(f.kcal)} kcal on a training day, ${Math.round((1-ratio)*100)} % below your goal: low energy availability, which slows recovery and protein synthesis and, if repeated, disturbs the hormonal axis.`),'lea'));
   else if(ratio<.75)im.push(I('met',0,'Foodvisor','B',T(`${fr(f.kcal)} kcal, bien sous l’objectif de ${fr(FT.kcal)} : sans conséquence un jour de repos, à surveiller s’il se répète.`,`${fr(f.kcal)} kcal, well under your ${fr(FT.kcal)} goal: no harm on a rest day, worth watching if it repeats.`),'lea'));
   else im.push(I('met',1,'Foodvisor','B',T(`${fr(f.kcal)} kcal pour un objectif de ${fr(FT.kcal)} : apport en phase avec ta dépense.`,`${fr(f.kcal)} kcal against a ${fr(FT.kcal)} goal: intake in step with your expenditure.`),'ebal'));
   if(trained&&!open&&f.carbs<FT.carbs*.5)im.push(I('mus',0,'Attendu','B',T(`${fr(f.carbs)} g de glucides un jour de séance : le glycogène musculaire se reconstitue moins vite, la séance suivante peut en pâtir.`,`${fr(f.carbs)} g of carbs on a training day: muscle glycogen refills more slowly, which can cost the next session.`),'gly'));
  }else if(d.nut.fiber!=null)im.push(I('int',d.nut.fiber?1:0,'Attendu','B',d.nut.fiber?T('Fibres et légumes aux repas : bon pour le microbiome.','Fibre and vegetables at meals: good for the microbiome.'):T('Peu de fibres aujourd’hui.','Little fibre today.')));
  if(d.nut.ultra)im.push(I('met',-1,'Attendu','B',T('Aliments ultra-transformés notés dans Foodvisor.','Ultra-processed foods logged in Foodvisor.')));
  if(d.nut.late)im.push(I('hor',-1,'Attendu','C',T('Repas tardif : peut retarder l’endormissement.','Late meal: may delay sleep onset.')));
  const src=f?(f.src==='capture'?T('capture Foodvisor','Foodvisor screenshot'):f.src==='holo'?T('repas notés avec Claude','meals logged with Claude'):T('saisie','manual entry'))+(f.at?' · '+hh(new Date(f.at).toTimeString().slice(0,5)):''):'';
  const gaps=[];if(f){if(p<FT.prot)gaps.push(T(`${fr(FT.prot-p)} g de protéines (deux œufs ≈ 13 g, 150 g de yaourt grec ≈ 15 g)`,`${fr(FT.prot-p)} g of protein (two eggs ≈ 13 g, 150 g of Greek yoghurt ≈ 15 g)`));if(f.fib<FT.fib)gaps.push(T(`${fr(FT.fib-f.fib)} g de fibres (150 g de lentilles cuites ≈ 12 g, 125 g de framboises ≈ 8 g, 1 c. à s. de chia ≈ 4 g)`,`${fr(FT.fib-f.fib)} g of fibre (150 g of cooked lentils ≈ 12 g, 125 g of raspberries ≈ 8 g, 1 tbsp of chia ≈ 4 g)`))}
  const reco=!known?T('Note tes repas dans l’onglet Nutrition, ou importe ta capture Foodvisor dans la checklist.','Log your meals in the Nutrition tab, or import your Foodvisor screenshot in the checklist.')
   :f?(gaps.length?T(`${open?'D’ici ce soir, il te reste':'Il t’a manqué'} ${gaps.join(T(' et ',' and '))}.`,`${open?'Still to go tonight:':'You were short of'} ${gaps.join(' and ')}.`)+(open&&f.kcal<FT.kcal?T(` Budget restant : ≈ ${fr(FT.kcal-f.kcal)} kcal.`,` Remaining budget: ≈ ${fr(FT.kcal-f.kcal)} kcal.`):''):T('Protéines et fibres au rendez-vous.','Protein and fibre both on target.'))
   :p<PT[0]?T(`Il te manque ≈ ${fr(PT[0]-p)} g de protéines : un yaourt grec ou deux œufs au dîner suffisent.`,`You are ≈ ${fr(PT[0]-p)} g of protein short: a Greek yoghurt or two eggs at dinner will do.`):T('Cible de protéines atteinte.','Protein target reached.');
  A.push({id:'nut',l:'Nutrition',sub:f?`${fr(f.kcal)} kcal · ${fr(p)} g ${T('prot.','prot.')} · ${fr(f.fib)} g ${T('fibres','fibre')}`:known?T(`${fr(p)} g de protéines`,`${fr(p)} g protein`):T('repas à noter','meals to log'),
   q:f?T(`Calories ${fr(f.kcal)} / ${fr(FT.kcal)} · protéines ${fr(p)} / ${fr(FT.prot)} g · glucides ${fr(f.carbs)} / ${fr(FT.carbs)} g · lipides ${fr(f.fat)} / ${fr(FT.fat)} g · fibres ${fr(f.fib)} / ${fr(FT.fib)} g · ${src}`,`Calories ${fr(f.kcal)} / ${fr(FT.kcal)} · protein ${fr(p)} / ${fr(FT.prot)} g · carbs ${fr(f.carbs)} / ${fr(FT.carbs)} g · fat ${fr(f.fat)} / ${fr(FT.fat)} g · fibre ${fr(f.fib)} / ${fr(FT.fib)} g · ${src}`)
    :known?T(`Repas ${d.nut.prot} g${d.checks.shake?' + shake 22 g':''} de protéines`,`Meals ${d.nut.prot} g${d.checks.shake?' + shake 22 g':''} of protein`):T('Note tes repas dans l’onglet Nutrition.','Log your meals in the Nutrition tab.'),im,reco})}
 // compléments soir
 {const c=d.checks,done=(c.mag?1:0)+(c.mela?1:0);
  A.push({id:'soir',l:T('Compléments soir','Evening supplements'),sub:done?`${done}/2`:T('à venir','to come'),q:T(`Magnésium ${c.mag?fr(nt.mg||0)+' mg (avec électrolytes)':'à prendre'} · mélatonine ${c.mela?'1,7 mg prise':'à prendre'}`,`Magnesium ${c.mag?fr(nt.mg||0)+' mg (with electrolytes)':'to take'} · melatonin ${c.mela?'1.7 mg taken':'to take'}`),
   im:[I('ner',c.mag?1:0,'Attendu','C',c.mag?T('Magnésium : détente possible ; pris tous les soirs, son effet ne peut pas être mesuré chez toi.','Magnesium: possible relaxation; taken every evening, its effect cannot be measured in you.'):T('Magnésium pas encore pris.','Magnesium not taken yet.')),I('hor',c.mela?1:0,'Attendu','B',c.mela?T('Mélatonine 1,7 mg : agoniste des récepteurs MT1 et MT2, elle raccourcit la latence d’endormissement d’environ 7 min en moyenne. Les plantes de la gomme sont à dose négligeable.','Melatonin 1.7 mg: an MT1 and MT2 receptor agonist that shortens sleep latency by about 7 min on average. The herbs in the gummy are at negligible doses.'):T('Mélatonine à prendre 30 à 60 min avant le coucher.','Take melatonin 30 to 60 min before bed.'),'mela')],
   reco:T(`Coucher prévu à ${hh(bed)} : gomme de mélatonine vers ${hm(mins(bed)-45)}.`,`Bedtime planned at ${bed}: melatonin gummy around ${hm(mins(bed)-45)}.`)+((nt.mg||0)>250?T(` Magnésium des compléments à ${fr(nt.mg)} mg : au-dessus du repère EFSA de 250 mg (confort digestif).`,` Supplemental magnesium at ${fr(nt.mg)} mg: above the EFSA 250 mg reference (digestive comfort).`):'')})}
 if(d.alcohol)A.push({id:'alc',l:T('Alcool','Alcohol'),sub:T(`${d.alcohol} verres`,`${d.alcohol} drinks`),q:T(`${d.alcohol} verres · tag Oura`,`${d.alcohol} drinks · Oura tag`),im:[I('ner',-2,'Attendu','A',T('L’alcool raccourcit l’endormissement mais fragmente la seconde moitié de nuit, supprime le sommeil paradoxal et fait chuter la HRV.','Alcohol speeds sleep onset but fragments the second half of the night, suppresses REM sleep and drops HRV.'),'alc'),I('met',-1,'Attendu','A',T('Charge pour le foie.','Load on the liver.')),I('hor',-1,'Attendu','B',T('Sommeil fragmenté en seconde partie de nuit.','Fragmented sleep in the second half of the night.'))],reco:T('Un grand verre d’eau par verre d’alcool, et pas d’alcool dans les 3 h avant le coucher.','A large glass of water per drink, and no alcohol in the 3 hours before bed.')});
 A.forEach(a=>{const s=a.im.reduce((x,y)=>x+y.v,0);a.st=s>0?'pos':s<0?'neg':a.im.some(i=>i.v)?'mix':'neu'});
 return A}
function sysStates(A){
 const o={};for(const s of SYS){const v=[];A.forEach(a=>a.im.forEach(i=>{if(i.sys===s.id)v.push(i.v)}));const sum=v.reduce((a,b)=>a+b,0),p=v.some(x=>x>0),n=v.some(x=>x<0);
  o[s.id]={sum,st:p&&n?(sum>=3?'pos':sum<=-2?'neg':'mix'):sum>0?'pos':sum<0?'neg':'neu'}}
 return o}
const dayScore=st=>{let t=0;for(const k in st)t+={pos:1,neu:0,mix:-.3,neg:-1}[st[k].st];return t};

/* ---------- science : références ---------- */
const REFS={
 hrv:['Shaffer et Ginsberg','Front Public Health, 2017','An overview of heart rate variability metrics and norms'],
 xie:['Xie et al.','Science, 2013','Sleep drives metabolite clearance from the adult brain'],
 debt:['Van Dongen et al.','Sleep, 2003','The cumulative cost of additional wakefulness: dose-response effects on neurobehavioral functions and sleep physiology from chronic sleep restriction and total sleep deprivation'],
 spiegel:['Spiegel, Leproult et Van Cauter','Lancet, 1999','Impact of sleep debt on metabolic and endocrine function'],
 reg:['Windred et al.','Sleep, 2024','Sleep regularity is a stronger predictor of mortality risk than sleep duration: a prospective cohort study'],
 efsa:['EFSA NDA Panel','EFSA Journal, 2015','Scientific Opinion on the safety of caffeine',1],
 caf:['Drake et al.','J Clin Sleep Med, 2013','Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed'],
 burke:['Burke et al.','Sci Transl Med, 2015','Effects of caffeine on the human circadian clock in vivo and in vitro'],
 omega:['Skulas-Ray et al.','Circulation, 2019','Omega-3 fatty acids for the management of hypertriglyceridemia: a science advisory from the American Heart Association'],
 crea:['Kreider et al.','J Int Soc Sports Nutr, 2017','International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine'],
 selen:['Rayman','Lancet, 2012','Selenium and human health'],
 strength:['Momma et al.','Br J Sports Med, 2022','Muscle-strengthening activities are associated with lower risk and mortality in major non-communicable diseases: a systematic review and meta-analysis of cohort studies'],
 who:['Bull et al.','Br J Sports Med, 2020','World Health Organization 2020 guidelines on physical activity and sedentary behaviour'],
 int44:['Helgerud et al.','Med Sci Sports Exerc, 2007','Aerobic high-intensity intervals improve VO2max more than moderate training'],
 vo2:['Mandsager et al.','JAMA Netw Open, 2018','Association of cardiorespiratory fitness with long-term mortality among adults undergoing exercise treadmill testing'],
 hiit:['Milanović et al.','Sports Med, 2015','Effectiveness of high-intensity interval training (HIT) and continuous endurance training for VO2max improvements: a systematic review and meta-analysis of controlled trials'],
 sauna:['Laukkanen et al.','JAMA Intern Med, 2015','Association between sauna bathing and fatal cardiovascular and all-cause mortality events'],
 saunaRev:['Laukkanen, Laukkanen et Kunutsor','Mayo Clin Proc, 2018','Cardiovascular and other health benefits of sauna bathing: a review of the evidence'],
 coldNa:['Šrámek et al.','Eur J Appl Physiol, 2000','Human physiological responses to immersion into water of different temperatures'],
 cold:['Roberts et al.','J Physiol, 2015','Post-exercise cold water immersion attenuates acute anabolic signalling and long-term adaptations in muscle to strength training'],
 steps:['Paluch et al.','Lancet Public Health, 2022','Daily steps and all-cause mortality: a meta-analysis of 15 international cohorts'],
 sit:['Dunstan et al.','Diabetes Care, 2012','Breaking up prolonged sitting reduces postprandial glucose and insulin responses'],
 fib:['Reynolds et al.','Lancet, 2019','Carbohydrate quality and human health: a series of systematic reviews and meta-analyses'],
 fibg:['Makki et al.','Cell Host Microbe, 2018','The impact of dietary fiber on gut microbiota in host health and disease'],
 lea:['Mountjoy et al.','Br J Sports Med, 2018','IOC consensus statement on relative energy deficiency in sport (RED-S): 2018 update'],
 ebal:['Hall et al.','Lancet, 2011','Quantification of the effect of energy imbalance on bodyweight'],
 gly:['Burke et al.','J Sports Sci, 2011','Carbohydrates for training and competition'],
 prot:['Morton et al.','Br J Sports Med, 2018','A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults'],
 meal:['Schoenfeld et Aragon','J Int Soc Sports Nutr, 2018','How much protein can the body use in a single meal for muscle-building? Implications for daily protein distribution'],
 leu:['Witard et al.','Am J Clin Nutr, 2014','Myofibrillar muscle protein synthesis rates subsequent to a meal in response to increasing doses of whey protein at rest and after resistance exercise'],
 mela:['Ferracioli-Oda et al.','PLoS One, 2013','Meta-analysis: melatonin for the treatment of primary sleep disorders'],
 alc:['Ebrahim et al.','Alcohol Clin Exp Res, 2013','Alcohol and sleep I: effects on normal sleep'],
 light:['Wright et al.','Curr Biol, 2013','Entrainment of the human circadian clock to the natural light-dark cycle'],
 circ:['Drust et al.','Chronobiol Int, 2005','Circadian rhythms in sports performance: an update'],
 srpe:['Foster et al.','J Strength Cond Res, 2001','A new approach to monitoring exercise training'],
 acwr:['Gabbett','Br J Sports Med, 2016','The training-injury prevention paradox: should athletes be training smarter and harder?'],
 antiox:['Ristow et al.','PNAS, 2009','Antioxidants prevent health-promoting effects of physical exercise in humans'],
 heatHyd:['Sawka et al.','Med Sci Sports Exerc, 2007','American College of Sports Medicine position stand: exercise and fluid replacement']};
const refUrl=k=>{const r=REFS[k];return r[3]?'https://scholar.google.com/scholar?q='+encodeURIComponent(r[2]):'https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(r[2]+'[Title]')};
const refA=k=>REFS[k]?`<a class="ref" href="${refUrl(k)}" target="_blank" rel="noopener" title="${esc(REFS[k][2])}">${esc(REFS[k][0])}, ${esc(REFS[k][1])}</a>`:'';
const deep=q=>`https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(q)}&filter=pubt.meta-analysis&filter=pubt.systematicreview`;

/* ---------- moteur « à favoriser » ---------- */
const PLANW={1:{l:['Salle : bas du corps et fessiers','Gym: lower body and glutes'],k:'force'},2:{l:['Course qualité : fractionné','Quality run: intervals'],k:'vo2'},3:{l:['HIIT maison : gainage et abdos','Home HIIT: core and abs'],k:'vo2'},4:{l:['Salle : haut du corps et abdos','Gym: upper body and abs'],k:'force'},5:{l:['Repos ou mobilité 20 min','Rest or 20 min mobility'],k:'repos'},6:{l:['Course facile ou allure cible','Easy run or target pace'],k:'endu'},0:{l:['HIIT léger ou repos','Light HIIT or rest'],k:'leger'}};
/* Charge d'une séance : TRIMP d'Edwards (minutes × numéro de zone) quand la FC est connue ;
   sinon minutes × zone moyenne typique du type de séance, sur la même échelle. */
const LOADF={muscu:2.2,hiit:3.4,course:3,cardio:2.6,other:1.8};
/* Lecture cardio d'une séance : impact mesuré sur le cœur et résumé chiffré */
function cardioOf(se){if(!se.avgHr)return null;
 const z=se.zones||[],z23=(z[1]||0)+(z[2]||0),z45=(z[3]||0)+(z[4]||0),pc=Math.round(se.avgHr/HRMAX*100),by=se.hrSrc==='garmin'?'Garmin':'Mesuré';
 const tel=v=>v>=5?T('surcharge','overreaching'):v>=4?T('très bénéfique','highly improving'):v>=3?T('bénéfique','improving'):v>=2?T('maintien','maintaining'):v>=1?T('léger','minor'):T('aucun','none');
 const zs=z.length?' · '+z.map((m,i)=>`Z${i+1} ${fr(m)}`).join(' · ')+' min':'';
 let txt=T(`FC moyenne ${se.avgHr} bpm (${pc} % de ta FC max de ${HRMAX})${se.maxHr?`, pic à ${se.maxHr}`:''}.`,`Average HR ${se.avgHr} bpm (${pc} % of your ${HRMAX} max)${se.maxHr?`, peak ${se.maxHr}`:''}.`),v=1,ref='vo2';
 if(se.type==='muscu'){txt+=T(` Séance de force : la charge cardiaque reste ${z45>=4?'soutenue par moments':'modérée'}, le stimulus principal est musculaire.`,` Strength session: cardiac load stays ${z45>=4?'high at times':'moderate'}; the main stimulus is muscular.`);ref='strength'}
 else if(z45>=4){txt+=T(` ${fr(z45)} min au-dessus de 80 % de la FC max : le stimulus qui fait progresser la VO2 max (intervalles longs type 4 × 4 min).`,` ${fr(z45)} min above 80 % of max HR: the stimulus that raises VO2 max (long intervals such as 4 × 4 min).`);v=2;ref='int44'}
 else if(z23>=15){txt+=T(` ${fr(z23)} min en zones 2–3 : endurance de base, densité mitochondriale et oxydation des graisses.`,` ${fr(z23)} min in zones 2–3: aerobic base, mitochondrial density and fat oxidation.`);v=2;ref='who'}
 else if(se.type!=='muscu')txt+=T(' Intensité surtout basse : utile pour récupérer, peu de stimulus cardio.',' Mostly low intensity: useful for recovery, little cardio stimulus.');
 if(se.te!=null)txt+=T(` Training Effect aérobie ${fr(se.te,1)} (${tel(se.te)})${se.teAn!=null?`, anaérobie ${fr(se.teAn,1)}`:''}.`,` Aerobic Training Effect ${fr(se.te,1)} (${tel(se.te)})${se.teAn!=null?`, anaerobic ${fr(se.teAn,1)}`:''}.`);
 return{im:I('coe',v,by,'A',txt,ref),q:`${se.avgHr} bpm ${T('moy.','avg')}${se.maxHr?' · max '+se.maxHr:''}${zs}${se.te!=null?' · TE '+fr(se.te,1):''}${se.kcal?' · '+se.kcal+' kcal':''} · ${T('charge','load')} ${fr(sesLoad(se))}`}}
const sesLoad=x=>x.zones&&x.zones.some(v=>v>0)?x.zones.reduce((s,m,i)=>s+m*(i+1),0):x.min*(LOADF[x.type]||1.8);
function ctxWindow(endKey,n){const o=[];for(let i=0;i<n;i++){const d=DAYS[key(addD(fromKey(endKey),-i))];if(d)o.push(d)}return o}
function signals(mode){
 const cur=state.cur,today=DAYS[cur];
 const sleepEnd=cur,actEnd=mode==='today'?key(addD(fromKey(cur),-1)):cur;
 const nights=ctxWindow(sleepEnd,7).filter(d=>d.sleep),n3=nights.filter(d=>d.sleep.hrv!=null).slice(0,3),n30=ctxWindow(sleepEnd,30).filter(d=>d.sleep&&d.sleep.hrv!=null);
 const avg=(a,f)=>a.length?a.reduce((s,x)=>s+f(x),0)/a.length:0;
 const base=avg(n30,d=>d.sleep.hrv),rbase=avg(n30.filter(d=>d.sleep.rhr!=null),d=>d.sleep.rhr),hasHrv=n3.length>0&&base>0;
 const au=d=>d.sessions.reduce((s,x)=>s+sesLoad(x),0);
 const w7=ctxWindow(actEnd,7),w28=ctxWindow(actEnd,28);
 const acute=w7.reduce((s,d)=>s+au(d),0),chronic=w28.reduce((s,d)=>s+au(d),0)/4;
 const lastOf=t=>{for(let i=0;i<14;i++){const d=DAYS[key(addD(fromKey(actEnd),-i))];if(d&&d.sessions.some(s=>s.type===t))return i}return 99};
 const ref=DAYS[actEnd],bm=avg(nights,x=>mins(x.sleep.bed));
 return{mode,ref,today,last:today.sleep,hasHrv,
  debt:nights.reduce((s,d)=>s+Math.max(0,7.5-d.sleep.dur),0),
  hrv3:avg(n3,d=>d.sleep.hrv),hrvD:hasHrv?(avg(n3,d=>d.sleep.hrv)/base-1)*100:0,base,
  rhrD:rbase?avg(n3.filter(d=>d.sleep.rhr!=null),d=>d.sleep.rhr)-rbase:0,temp:today.sleep?today.sleep.temp:0,
  acute,chronic,acwr:chronic?acute/chronic:1,
  sinceForce:lastOf('muscu'),
  lateCaf:w7.filter(d=>d.coffees.length&&mins(d.coffees[d.coffees.length-1])>=840).length,
  saunas:w7.filter(d=>d.sauna).length,alc:w7.filter(d=>d.alcohol).length,
  steps:avg(w7,d=>d.steps),sit:avg(w7,d=>d.sitMax),prot:avg(w7,d=>nutrients(d).protTot),
  ...(()=>{const zs=w7.flatMap(d=>d.zoneActs||d.sessions.filter(x=>x.zones&&x.zones.some(v=>v>0)));return{hrSes:zs.length,z23:zs.reduce((s,x)=>s+(x.zones[1]||0)+(x.zones[2]||0),0),z45:zs.reduce((s,x)=>s+(x.zones[3]||0)+(x.zones[4]||0),0)}})(),
  ...(()=>{const fd=w7.filter(d=>d.food&&d.date!==TK),tr=fd.filter(d=>d.sessions.some(s=>s.type!=='cardio'||s.min>=40));return{foodDays:fd.length,fib:avg(fd,d=>d.food.fib),kcal:avg(fd,d=>d.food.kcal),trainDays:tr.length,kcalTrain:avg(tr,d=>d.food.kcal)}})(),
  bedSd:Math.sqrt(avg(nights,d=>{const x=mins(d.sleep.bed)-bm;return x*x})),
  refLate:!!(ref&&ref.coffees.length&&mins(ref.coffees[ref.coffees.length-1])>=840),refAlc:ref&&ref.alcohol}}
const hmc=m=>{m=((Math.round(m)%1440)+1440)%1440;return pad(Math.floor(m/60))+':'+pad(m%60)};
function plan(mode){
 const S=signals(mode),tgt=mode==='today'?fromKey(state.cur):addD(fromKey(state.cur),1),wd=tgt.getDay(),pw=PLANW[wd],pwl=pw.l[LG==='en'?1:0],pc=P_();
 let sc=0;const why=[];
 if(S.hrvD<-7){sc-=2;why.push(T(`HRV moyenne des 3 dernières nuits à ${fr(S.hrv3)} ms, ${fr(S.hrvD)}${pc} sous ta ligne de base : retrait vagal, signe d’une récupération incomplète.`,`Average HRV over the last 3 nights at ${fr(S.hrv3)} ms, ${fr(S.hrvD)}${pc} below your baseline: vagal withdrawal, a sign of incomplete recovery.`))}
 else if(S.hrvD<-3){sc-=1;why.push(T(`HRV légèrement sous ta ligne de base (${fr(S.hrvD)}${pc} sur 3 nuits).`,`HRV slightly below your baseline (${fr(S.hrvD)}${pc} over 3 nights).`))}
 else if(S.hrvD>4){sc+=1;why.push(T(`HRV au-dessus de ta ligne de base (+${fr(S.hrvD)}${pc} sur 3 nuits) : tonus parasympathique élevé, bon terrain pour une charge intense.`,`HRV above your baseline (+${fr(S.hrvD)}${pc} over 3 nights): high parasympathetic tone, good ground for an intense load.`))}
 if(S.debt>4){sc-=2;why.push(T(`Dette de sommeil de ${hdur(S.debt)} sur 7 nuits par rapport à ta cible de 7 h 30.`,`Sleep debt of ${hdur(S.debt)} over 7 nights against your 7h 30 target.`))}else if(S.debt>2){sc-=1;why.push(T(`Dette de sommeil modérée : ${hdur(S.debt)} sur 7 nuits.`,`Moderate sleep debt: ${hdur(S.debt)} over 7 nights.`))}
 const tv=(S.temp>0?'+':'')+fr(S.temp,2);
 if(Math.abs(S.temp)>.4){sc-=2;why.push(T(`Écart de température de ${tv} °C : possible réponse inflammatoire.`,`Temperature deviation of ${tv} °C: possible inflammatory response.`))}
 if(S.rhrD>3){sc-=1;why.push(T(`FC de repos +${fr(S.rhrD,1)} bpm sur 3 nuits.`,`Resting HR +${fr(S.rhrD,1)} bpm over 3 nights.`))}
 if(S.acwr>1.4){sc-=1;why.push(T(`Ratio charge aiguë / chronique à ${fr(S.acwr,2)} : au-dessus de 1,3 à 1,5, le risque de blessure augmente.`,`Acute-to-chronic load ratio at ${fr(S.acwr,2)}: above 1.3 to 1.5, injury risk rises.`))}
 if(mode==='tomorrow'){if(S.refLate){sc-=1;why.push(T('Café pris après 14 h aujourd’hui : la nuit risque d’être moins réparatrice.','Coffee after 14:00 today: tonight’s sleep may be less restorative.'))}if(S.refAlc){sc-=1;why.push(T('Alcool aujourd’hui : chute de HRV attendue cette nuit.','Alcohol today: expect an HRV drop tonight.'))}}
 const st=sc>=1?'build':sc<=-2?'rest':'keep';
 const V={build:['pos',T('Construction','Build'),T('Ton système nerveux autonome et ton sommeil permettent une charge élevée.','Your autonomic nervous system and sleep can handle a high load.')],keep:['mix',T('Maintien','Maintain'),pw.k==='repos'?T('Jour de repos prévu : récupère activement, sans ajouter de charge.','Planned rest day: recover actively, without adding load.'):T('Garde la séance prévue, à intensité contrôlée.','Keep the planned session, at controlled intensity.')],rest:['neg',T('Récupération','Recover'),T('La priorité est de restaurer le tonus vagal et le sommeil, pas d’ajouter du stress.','The priority is restoring vagal tone and sleep, not adding stress.')]}[st];
 if(!S.hasHrv)why.push(T('Pas encore assez de nuits mesurées pour comparer ta HRV à ta ligne de base.','Not enough measured nights yet to compare your HRV with your baseline.'));
 if(!why.length)why.push(T(`HRV, FC de repos et sommeil dans ta zone habituelle (HRV ${fr(S.hrv3)} ms, ligne de base ${fr(S.base)} ms).`,`HRV, resting HR and sleep within your usual range (HRV ${fr(S.hrv3)} ms, baseline ${fr(S.base)} ms).`));
 const R=[],bedM=mins(bedOf(DAYS[state.cur])),wake=bedM+450-1440;
 // séance
 {let t,body,ref,g='A',q;
  if(st==='rest'&&pw.k!=='repos'){t=T(`Zone 2 à la place de « ${pwl} »`,`Zone 2 instead of “${pwl}”`);body=T('30 à 40 min à intensité conversationnelle (≈ 60 à 70 % de la FC max, environ 6′30″/km). Le travail en zone 2 entretient la densité mitochondriale et l’oxydation des lipides sans ajouter de stress sympathique notable, ce qui laisse le système nerveux autonome récupérer.','30 to 40 min at conversational intensity (≈ 60 to 70% of max HR, about 6′30″/km). Zone 2 work maintains mitochondrial density and fat oxidation without adding notable sympathetic stress, letting the autonomic nervous system recover.');ref='vo2';q='zone 2 training mitochondrial function heart rate variability recovery'}
  else if(pw.k==='force'){t=pwl+(st==='keep'?T(' · RPE 7 maximum',' · RPE 7 max'):'');body=(S.sinceForce<2?T('Ta dernière séance de force date de moins de 48 h : travaille les groupes musculaires non sollicités. ','Your last strength session was less than 48 hours ago: train the muscle groups you did not use. '):'')+T('Charge progressive sur 3 à 4 séries proches de l’échec (1 à 3 répétitions en réserve) : la tension mécanique active mTORC1 et la synthèse protéique myofibrillaire. En fin d’après-midi, température centrale et force maximale sont proches de leur pic circadien.','Progressive load over 3 to 4 sets close to failure (1 to 3 reps in reserve): mechanical tension activates mTORC1 and myofibrillar protein synthesis. In the late afternoon, core temperature and maximal strength are near their circadian peak.');ref='circ';q='resistance training proximity to failure hypertrophy';g='B'}
  else if(pw.k==='vo2'){t=pwl+(st==='keep'?T(' · volume réduit de 30 %',' · volume cut by 30%'):'');body=T('Intervalles de 2 à 4 min à 90 à 95 % de la FC max, récupération active égale : c’est le stimulus le plus efficace sur la VO2 max, via le volume d’éjection systolique et la capillarisation.','2 to 4 min intervals at 90 to 95% of max HR with equal active recovery: the most effective stimulus for VO2 max, through stroke volume and capillarisation.');ref='hiit';q='high intensity interval training VO2max women'}
  else if(pw.k==='endu'){t=pwl;body=T('Sortie aérobie : biogenèse mitochondriale (PGC-1α) et adaptations du volume plasmatique. Garde 80 % du temps en endurance fondamentale.','Aerobic run: mitochondrial biogenesis (PGC-1α) and plasma volume adaptations. Keep 80% of the time at easy endurance pace.');ref='vo2';q='polarized endurance training aerobic adaptations'}
  else{t=pwl;body=T('Mobilité et marche : l’activité de faible intensité accélère la récupération par le flux sanguin sans coût sympathique.','Mobility and walking: low-intensity activity speeds recovery through blood flow at no sympathetic cost.');ref='steps';q='active recovery low intensity exercise'}
  R.push({slot:'17:00 – 19:00',t,body,data:T(`Charge 7 j : ${fr(S.acute)} (TRIMP : minutes × zone cardiaque) · moyenne hebdo sur 28 j : ${fr(S.chronic)} · ratio ${fr(S.acwr,2)}`,`7-day load: ${fr(S.acute)} (TRIMP: minutes × heart-rate zone) · 28-day weekly average: ${fr(S.chronic)} · ratio ${fr(S.acwr,2)}`),ref,g,q,st:st==='rest'?'mix':'pos'})}
 // lumière
 R.push({slot:`${hmc(wake)} – ${hmc(wake+60)}`,t:T('10 à 20 min de lumière du jour dès le réveil','10 to 20 min of daylight soon after waking'),body:T('La lumière matinale (même par temps couvert, plus de 1 000 lux contre 100 à 300 en intérieur) stimule les cellules ganglionnaires à mélanopsine de la rétine, recale le noyau suprachiasmatique et avance la sécrétion de mélatonine du soir : endormissement plus facile.','Morning light (over 1,000 lux even when overcast, versus 100 to 300 indoors) stimulates melanopsin-containing retinal ganglion cells, entrains the suprachiasmatic nucleus and advances evening melatonin secretion: easier sleep onset.'),data:T(`Variabilité de ton heure de coucher sur 7 nuits : ±${fr(S.bedSd)} min`,`Bedtime variability over 7 nights: ±${fr(S.bedSd)} min`),ref:'light',g:'B',q:'morning light exposure circadian phase melatonin',st:'pos'});
 // caféine
 {const cut=hmc(bedM-8*60),qd=[2,4,6].includes(wd);
  R.push({slot:T('Avant ','Before ')+cut,t:T(`Dernière caféine avant ${cut}`,`Last caffeine before ${cut}`)+(qd?T(' (jour Qualia : +100 mg le matin)',' (Qualia day: +100 mg in the morning)'):''),body:T('La caféine bloque les récepteurs A2A de l’adénosine, signal de pression de sommeil. Avec une demi-vie d’environ 5 h, un café à 15 h laisse encore un quart de la dose au coucher : moins de sommeil lent profond, latence allongée, phase de mélatonine retardée.','Caffeine blocks adenosine A2A receptors, the sleep-pressure signal. With a half-life of about 5 hours, a coffee at 15:00 still leaves a quarter of the dose at bedtime: less slow-wave sleep, longer latency, delayed melatonin phase.'),data:T(`Café après 14 h : ${S.lateCaf} jour${S.lateCaf>1?'s':''} sur les 7 derniers`,`Coffee after 14:00: ${S.lateCaf} of the last 7 days`),ref:'caf',g:'A',q:'caffeine timing sleep architecture slow wave',st:S.lateCaf>=2?'neg':'pos'})}
 // protéines
 {const per=Math.round(.4*WEIGHT),hi=Math.round(.55*WEIGHT);
  R.push({slot:T('Tes 2 repas + shake','Your 2 meals + shake'),t:T(`Au moins ${per} à ${hi} g de protéines par repas`,`At least ${per} to ${hi} g of protein per meal`),body:T(`Avec 2 repas par jour, la répartition compte : environ 0,4 g/kg par prise (≈ ${per} g) maximise la synthèse protéique, avec 2 à 3 g de leucine pour franchir le seuil d’activation de mTORC1. Pas besoin d’ajouter un petit-déjeuner ; charge davantage tes deux repas.`,`With 2 meals a day, distribution matters: about 0.4 g/kg per serving (≈ ${per} g) maximises protein synthesis, with 2 to 3 g of leucine to cross the mTORC1 activation threshold. No need to add breakfast; load up your two meals instead.`),data:T(`Moyenne 7 j : ${fr(S.prot)} g par jour pour une cible de ${fr(PT[0])} à ${fr(PT[1])} g`,`7-day average: ${fr(S.prot)} g a day against a ${fr(PT[0])} to ${fr(PT[1])} g target`),ref:'meal',g:'B',q:'protein distribution per meal muscle protein synthesis',st:S.prot<PT[0]?'mix':'pos'})}
 // semaine cardio : minutes par zone sur 7 jours (séances avec FC)
 if(S.hrSes){const low=S.z23<120,noInt=S.z45<10;
  R.push({slot:T('Cette semaine','This week'),t:low&&noInt?T('Remettre du cardio dans la semaine','Put some cardio back into the week'):low?T('Plus d’endurance douce (zone 2)','More easy endurance (zone 2)'):noInt?T('Une séance d’intervalles longs','One long-interval session'):T('Semaine cardio équilibrée','A balanced cardio week'),
   body:low?T(`L’OMS recommande 150 à 300 min d’activité modérée par semaine ; en pratique, la zone 2 (60 à 70 % de ta FC max, soit ${Math.round(HRMAX*.6)} à ${Math.round(HRMAX*.7)} bpm) construit la densité mitochondriale et l’oxydation des graisses sans peser sur la récupération. Deux sorties de 40 min à allure conversation suffisent à combler l’écart.`,`WHO recommends 150 to 300 min of moderate activity a week; in practice, zone 2 (60 to 70 % of your max HR, ${Math.round(HRMAX*.6)} to ${Math.round(HRMAX*.7)} bpm) builds mitochondrial density and fat oxidation without taxing recovery. Two 40-minute runs at conversation pace close the gap.`)
    :noInt?T(`Ton endurance de base est là, mais presque rien au-dessus de 80 % de ta FC max (${Math.round(HRMAX*.8)} bpm). Les intervalles longs (4 × 4 min à 85–95 %, 3 min de récupération) font progresser la VO2 max plus que l’endurance continue.`,`Your aerobic base is there, but almost nothing above 80 % of your max HR (${Math.round(HRMAX*.8)} bpm). Long intervals (4 × 4 min at 85–95 %, 3 min recovery) raise VO2 max more than continuous endurance.`)
    :T('Volume d’endurance et travail intense sont au rendez-vous : garde ce rapport, environ 80 % facile et 20 % intense.','Endurance volume and hard work are both there: keep that ratio, roughly 80 % easy and 20 % hard.'),
   data:T(`7 derniers jours : ${fr(S.z23)} min en zones 2–3 · ${fr(S.z45)} min en zones 4–5 (repères : 150 et 20 min) · ${S.hrSes} activité${S.hrSes>1?'s':''} avec FC · FC max ${HRMAX}`,`Last 7 days: ${fr(S.z23)} min in zones 2–3 · ${fr(S.z45)} min in zones 4–5 (benchmarks: 150 and 20 min) · ${S.hrSes} activit${S.hrSes>1?'ies':'y'} with HR · max HR ${HRMAX}`),
   ref:low?'who':'int44',g:'A',q:low?'zone 2 training mitochondrial adaptations':'4x4 interval training VO2max',st:low||noInt?'mix':'pos'})}
 // fibres (moyenne des jours renseignés dans Foodvisor, hors aujourd'hui)
 if(S.foodDays&&S.fib<FT.fib*.9)R.push({slot:T('Tes 2 repas','Your 2 meals'),t:T(`Monter à ${fr(FT.fib)} g de fibres`,`Get up to ${fr(FT.fib)} g of fibre`),body:T(`Les fibres fermentées par le microbiote donnent du butyrate, qui nourrit la muqueuse du côlon et calme l’inflammation ; les fibres visqueuses abaissent le LDL et lissent la glycémie après le repas. 25 à 29 g par jour est la zone associée au plus fort bénéfice. Le plus simple : une portion de légumineuses (150 g cuites ≈ 12 g), un fruit à baies et une cuillère de chia ou de lin.`,`Fibre fermented by the microbiota yields butyrate, which feeds the colon lining and dampens inflammation; viscous fibre lowers LDL and smooths post-meal glucose. 25 to 29 g a day is the range tied to the largest benefit. Easiest route: a serving of pulses (150 g cooked ≈ 12 g), a berry fruit and a spoon of chia or flax.`),data:T(`Moyenne : ${fr(S.fib)} g par jour sur ${S.foodDays} jour${S.foodDays>1?'s':''} renseigné${S.foodDays>1?'s':''} (objectif ${fr(FT.fib)} g)`,`Average: ${fr(S.fib)} g a day over ${S.foodDays} logged day${S.foodDays>1?'s':''} (goal ${fr(FT.fib)} g)`),ref:'fib',g:'A',q:'dietary fibre intake mortality cardiovascular meta-analysis',st:'mix'});
 // énergie les jours d'entraînement
 if(S.trainDays>=2&&S.kcalTrain<FT.kcal*.8)R.push({slot:T('Les jours de séance','On training days'),t:T('Manger à la hauteur de l’entraînement','Eat to match your training'),body:T(`Tes jours de séance tombent nettement sous ton objectif calorique. Une faible disponibilité énergétique, même modérée, ralentit la synthèse protéique et la récupération, et peut perturber l’axe hormonal si elle dure. Ajoute une collation glucides + protéines dans l’heure qui suit la séance.`,`Your training days land well below your calorie goal. Low energy availability, even moderate, slows protein synthesis and recovery, and can disturb the hormonal axis if it lasts. Add a carb + protein snack within an hour of the session.`),data:T(`Moyenne des jours de séance : ${fr(S.kcalTrain)} kcal sur ${fr(FT.kcal)} (${S.trainDays} jours)`,`Training-day average: ${fr(S.kcalTrain)} kcal out of ${fr(FT.kcal)} (${S.trainDays} days)`),ref:'lea',g:'A',q:'low energy availability RED-S recovery',st:'mix'});
 // froid / sauna
 if(pw.k==='force'&&st!=='rest')R.push({slot:T('Après la séance','After the session'),t:T('Pas de bain froid dans les 6 h après la musculation','No cold plunge within 6 hours of strength training'),body:T('L’immersion froide post-exercice réduit l’inflammation locale, mais atténue aussi la signalisation anabolique (p70S6K) et les gains de force et d’hypertrophie sur 12 semaines. Le sauna, lui, n’a pas cet effet.','Post-exercise cold immersion reduces local inflammation but also blunts anabolic signalling (p70S6K) and strength and hypertrophy gains over 12 weeks. Sauna does not have this effect.'),data:T('Séance de force prévue','Strength session planned'),ref:'cold',g:'B',q:'cold water immersion resistance training hypertrophy',st:'mix'});
 else if(st==='rest'&&Math.abs(S.temp)<=.4)R.push({slot:T('Matin','Morning'),t:T('Bain froid court (1 à 3 min) possible','A short cold plunge (1 to 3 min) is fine'),body:T('Un jour sans séance de force, le froid matinal augmente fortement la noradrénaline et la dopamine circulantes : vigilance et humeur sans coût sur l’hypertrophie.','On a day without strength training, morning cold sharply raises circulating noradrenaline and dopamine: alertness and mood with no cost to hypertrophy.'),data:T('Aucune séance de force prévue','No strength session planned'),ref:'coldNa',g:'B',q:'cold water immersion noradrenaline dopamine',st:'pos'});
 if(S.saunas<2&&Math.abs(S.temp)<=.4)R.push({slot:hmc(bedM-150)+' – '+hmc(bedM-90),t:T('Séance de sauna (3 à 4 × 15 min à 80 °C)','Sauna session (3 to 4 × 15 min at 80 °C)'),body:T('Le stress thermique répété améliore la fonction endothéliale et la compliance artérielle. Placé 1 à 2 h avant le coucher, il favorise le sommeil profond par la baisse de température centrale qui suit. Hydrate-toi : environ 0,5 à 1 L par séance.','Repeated heat stress improves endothelial function and arterial compliance. Placed 1 to 2 hours before bed, it promotes deep sleep through the drop in core temperature that follows. Hydrate: about 0.5 to 1 L per session.'),data:T(`${S.saunas} séance${S.saunas>1?'s':''} sur 7 jours ; la cohorte KIHD montre un effet dose-réponse`,`${S.saunas} session${S.saunas>1?'s':''} in 7 days; the KIHD cohort shows a dose-response effect`),ref:'sauna',g:'B',q:'sauna bathing endothelial function sleep',st:'pos'});
 // sommeil
 {const need=Math.min(45,Math.round(S.debt*60/4/5)*5),tb=hm(bedM-need);
  R.push({slot:need>=10?hmc(bedM-need):hmc(bedM),t:need>=10?T(`Coucher vers ${tb}, ${need} min plus tôt`,`Bed around ${tb}, ${need} min earlier`):T(`Coucher à ${hm(bedM)}, comme d’habitude`,`Bed at ${hm(bedM)}, as usual`),body:T(`La dette de sommeil se rembourse progressivement : ${need>=10?'avancer le coucher de 30 à 45 min sur quelques nuits':'garder un horaire stable'} est plus efficace qu’une grasse matinée, qui décale l’horloge circadienne. La régularité prédit la mortalité mieux que la durée.`,`Sleep debt is repaid gradually: ${need>=10?'moving bedtime 30 to 45 min earlier for a few nights':'keeping a stable schedule'} works better than sleeping in, which shifts the circadian clock. Regularity predicts mortality better than duration.`),data:S.last?T(`Dette 7 nuits : ${hdur(S.debt)} · dernière nuit : ${hdur(S.last.dur)}`+(S.last.deep!=null?`, dont ${S.last.deep} min de sommeil profond`:''),`7-night debt: ${hdur(S.debt)} · last night: ${hdur(S.last.dur)}`+(S.last.deep!=null?`, including ${S.last.deep} min of deep sleep`:'')):T(`Dette 7 nuits : ${hdur(S.debt)} · nuit pas encore synchronisée`,`7-night debt: ${hdur(S.debt)} · last night not synced yet`),ref:need>=10?'debt':'reg',g:'A',q:'sleep debt recovery sleep extension',st:need>=10?'mix':'pos'})}
 // sédentarité
 if(S.sit>90)R.push({slot:T('Toute la journée','All day'),t:T('Une pause active toutes les 45 min','An active break every 45 min'),body:T('Interrompre la position assise par 2 à 3 min de marche réduit la glycémie et l’insulinémie post-prandiales d’environ 25 % : les muscles en contraction captent le glucose indépendamment de l’insuline.','Breaking up sitting with 2 to 3 min of walking cuts post-meal glucose and insulin by about 25%: contracting muscles take up glucose independently of insulin.'),data:T(`Plus longue période assise : ${hdur(S.sit/60)} en moyenne sur 7 jours · ${fr(S.steps)} pas par jour`,`Longest sitting period: ${hdur(S.sit/60)} on average over 7 days · ${fr(S.steps)} steps a day`),ref:'sit',g:'B',q:'breaking up sedentary time postprandial glucose',st:'mix'});
 const avoid=[];
 if(st==='rest')avoid.push([T('Séance intense ou en charge maximale','Intense or maximal-load sessions'),'acwr']);
 if(S.alc||S.refAlc)avoid.push([T('Alcool : il supprime le sommeil paradoxal et fait chuter la HRV','Alcohol: it suppresses REM sleep and drops HRV'),'alc']);
 if(pw.k==='force')avoid.push([T('Mégadoses d’antioxydants autour de l’entraînement (1 g de vitamine C + vitamine E) : elles émoussent les adaptations. Ta dose de vitamine C est plus faible.','Megadoses of antioxidants around training (1 g vitamin C + vitamin E): they blunt adaptations. Your vitamin C dose is lower.'),'antiox']);
 return{S,tgt,V,why,R,avoid}}
let planMode=new Date().getHours()<15?'today':'tomorrow';
const dlong=d=>LG==='en'?`${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`:`${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`;
function renderPlan(){
 const p=plan(planMode),S=p.S,pc=P_();
 document.querySelectorAll('.seg button[data-pm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pm===planMode));
 $('ptarget').textContent=dlong(p.tgt);
 $('pctx').textContent=planMode==='today'?T('Calculé à partir de ta nuit, de la journée d’hier et des 7 derniers jours.','Based on last night, yesterday and the last 7 days.'):T('Calculé à partir de ta journée d’aujourd’hui et des 7 derniers jours.','Based on today and the last 7 days.');
 $('pverdict').className='verdict '+p.V[0];
 $('pverdict').innerHTML=`<span class="st"><i></i>${p.V[1]}</span><h3>${esc(p.V[2])}</h3><ul>${p.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`;
 const M=[[T('HRV 3 nuits','HRV, 3 nights'),S.hasHrv?fr(S.hrv3)+' ms':'—',S.hasHrv?(S.hrvD>=0?'+':'')+fr(S.hrvD)+pc+T(' vs base',' vs baseline'):T('ligne de base en cours','baseline building')],[T('Dette de sommeil','Sleep debt'),hdur(S.debt),T('sur 7 nuits','over 7 nights')],[T('FC de repos','Resting HR'),(S.rhrD>=0?'+':'')+fr(S.rhrD,1)+' bpm',T('vs base 30 j','vs 30-day baseline')],[T('Charge aiguë/chronique','Acute/chronic load'),fr(S.acwr,2),T('zone sûre 0,8 – 1,3','safe zone 0.8 – 1.3')],[T('Température','Temperature'),(S.temp>=0?'+':'')+fr(S.temp,2)+' °C',T('écart nocturne','nightly deviation')]];
 $('pmetrics').innerHTML=M.map(m=>`<div><span>${m[0]}</span><b>${m[1]}</b><small>${m[2]}</small></div>`).join('');
 $('precs').innerHTML=p.R.map(r=>`<li class="${r.st}"><time>${esc(r.slot)}</time><div><h4>${esc(r.t)}</h4><p>${esc(r.body)}</p><p class="why">${esc(r.data)}</p><div class="meta">${evM(r.g)}<span>${T('Preuve','Evidence')} ${r.g}</span>${refA(r.ref)}<a class="ref" href="${deep(r.q)}" target="_blank" rel="noopener">${T('Approfondir : méta-analyses PubMed','Go deeper: PubMed meta-analyses')}</a></div></div></li>`).join('');
 $('pavoid').innerHTML=p.avoid.map(([t,k])=>`<li>${esc(t)} ${refA(k)}</li>`).join('')||`<li>${T('Rien de particulier.','Nothing in particular.')}</li>`}
