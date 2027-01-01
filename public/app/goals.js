/* Objectifs. Semaine (lundi → dimanche) : 3 séances de sport d'au moins 15 min (marche exclue) et 2 saunas,
   remplis par Oura et Garmin. Jour : luminothérapie et marche après le déjeuner, cochés à la main.
   Le bilan de la semaine s'affiche en haut de Corps le dimanche à partir de 21 h 35, jusqu'à ce qu'il soit lu. */
const GOAL={sport:3,sauna:2,min:15,days:5,at:21*60+35},GWK0='2026-12-28',GD0='2027-01-01';
const gDay0=()=>MODE==='demo'?'2000-01-01':GD0,gWk0=()=>MODE==='demo'?'2000-01-01':GWK0;
const gMon=k=>{const d=fromKey(k);return key(addD(d,-((d.getDay()+6)%7)))};
const gDays=mon=>[...Array(7)].map((_,i)=>key(addD(fromKey(mon),i)));
/** Objectif du jour coché ? En démo, une régularité fictive mais stable d'un chargement à l'autre. */
function gOn(d,k){if(!d)return false;if(d.goals&&d.goals[k]!==undefined)return!!d.goals[k];if(MODE!=='demo')return false;
 if(d.date===TK)return k==='light';let h=k==='light'?7:3;for(const c of d.date)h=(h*31+c.charCodeAt(0))%997;return h%100<(k==='light'?86:76)}
const gSport=d=>!d?0:d.sportN!==undefined?d.sportN:d.sessions.filter(s=>s.min>=GOAL.min).length;
const gSauna=d=>!!d&&!!d.sauna;
/** Semaine commençant le lundi donné : détail par jour, totaux, et ce qui est tenu. */
function gWeek(mon){const ks=gDays(mon),ds=ks.map(k=>DAYS[k]),tr=ks.filter(k=>k>=gDay0()).length,cnt=k=>ds.filter((d,i)=>ks[i]>=gDay0()&&gOn(d,k)).length;
 const w={mon,ks,ds,tr,need:Math.ceil(tr*GOAL.days/7),sport:ds.reduce((s,d)=>s+gSport(d),0),sauna:ds.filter(gSauna).length,light:cnt('light'),walk:cnt('walk')};
 w.ok={sport:w.sport>=GOAL.sport,sauna:w.sauna>=GOAL.sauna,light:tr>0&&w.light>=w.need,walk:tr>0&&w.walk>=w.need};return w}
const gTick='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const gName={sport:['Sport','Sport'],sauna:['Sauna','Sauna'],light:['Lumière','Light'],walk:['Marche','Walk']},gN=k=>T(gName[k][0],gName[k][1]);
const gDM=k=>{const d=fromKey(k);return LG==='en'?d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}):`${d.getDate()}/${pad(d.getMonth()+1)}`};
const gLong=k=>fromKey(k).toLocaleDateString(LG==='en'?'en-GB':'fr-FR',{weekday:'long',day:'numeric',month:'long'});
function gRow(w,k,warn){const auto=k==='sport'||k==='sauna',tot=auto?GOAL[k]:w.tr;
 return `<div class="gl-r"><b>${gN(k)}</b>${w.ks.map((dk,i)=>{const d=w.ds[i];
  if(auto){const n=k==='sport'?gSport(d):gSauna(d)?1:0;return n?`<i class="gl-c x">${n>1?n:gTick}</i>`:'<i class="gl-c n"></i>'}
  if(dk>TK||dk<gDay0()||!d)return'<i class="gl-c n"></i>';const on=gOn(d,k);
  return `<button class="gl-b" data-goal="${k}" data-day="${dk}" aria-pressed="${on}" aria-label="${gN(k)}, ${gLong(dk)}"><i class="gl-c ${on?'x':dk===TK?'t':'m'}">${on?gTick:''}</i></button>`}).join('')}<output class="${warn&&!w.ok[k]?'wn':''}">${w[k]}/${tot}</output></div>`}
const gHead=(w,hot)=>`<div class="gl-r gl-h"><b></b>${w.ks.map(k=>`<span class="${k===hot?'on':''}">${WD[fromKey(k).getDay()].slice(0,1).toUpperCase()}</span>`).join('')}<output></output></div>`;
const gPl=(n,fr1,frn,en1,enn)=>`${n} ${n>1?T(frn,enn):T(fr1,en1)}`;
/** Ce qu'il reste à faire cette semaine ; affiché à partir du jeudi. */
function gNudge(w){const s=Math.max(0,GOAL.sport-w.sport),a=Math.max(0,GOAL.sauna-w.sauna),wd=TODAY.getDay();
 if(!s&&!a)return `<p class="gl-p">${T('Sport et sauna : objectifs de la semaine tenus.','Sport and sauna: weekly goals met.')}</p>`;
 if(wd>0&&wd<4)return'';const t=[s?gPl(s,'séance','séances','session','sessions'):'',a?gPl(a,'sauna','saunas','sauna','saunas'):''].filter(Boolean).join(T(' et ',' and '));
 return `<p class="gl-p wn">${wd===0?T(`Il reste ${t} : dernier jour de la semaine.`,`${t} to go: last day of the week.`):T(`Il reste ${t} à placer d’ici dimanche.`,`${t} to fit in by Sunday.`)}</p>`}
function goalsCard(){const mon=gMon(state.cur),w=gWeek(mon),now=mon===gMon(TK);
 return `<article class="bc bc-g"><header><h3>${T('Objectifs','Goals')}</h3><span class="pill">${now?esc(fromKey(state.cur).toLocaleDateString(LG==='en'?'en-GB':'fr-FR',{weekday:'long'}).replace(/^./,c=>c.toUpperCase())):T(`Semaine du ${gDM(mon)}`,`Week of ${gDM(mon)}`)}</span></header><div class="gl">${gHead(w,state.cur)}${w.tr?gRow(w,'light')+gRow(w,'walk')+'<hr>':''}<p class="gl-s">${T('Rempli par Oura, Garmin et Activités','Filled in by Oura, Garmin and Activities')}</p>${gRow(w,'sport')}${gRow(w,'sauna')}</div>${now?gNudge(w):''}</article>`}
/** Objectifs du jour dans la checklist. */
function goalsGroup(d){if(d.date<gDay0())return'';const r=(k,t,s)=>{const on=gOn(d,k);return `<button class="gl-k" data-goal="${k}" data-day="${d.date}" aria-pressed="${on}"><i class="gl-c ${on?'x':'t'}">${on?gTick:''}</i><span><b>${t}</b><small>${s}</small></span></button>`};
 return `<div class="grp"><h3>${T('Objectifs du jour','Today’s goals')}</h3>${r('light',T('Luminothérapie, 10 min','Light therapy, 10 min'),T('Après le réveil · 10 000 lux','After waking · 10,000 lux'))}${r('walk',T('Marche, 10 min','Walk, 10 min'),T('Juste après le déjeuner','Right after lunch'))}</div>`}

/* ----- bilan du dimanche soir ----- */
/** Lundi de la semaine à présenter : celle en cours le dimanche dès 21 h 35, sinon la précédente. Null si déjà lue ou avant le début du suivi. */
function recapWeek(now){const k=key(now),sun=now.getDay()===0&&now.getHours()*60+now.getMinutes()>=GOAL.at,mon=sun?gMon(k):key(addD(fromKey(gMon(k)),-7));
 if(mon<gWk0())return null;const s=DAYS[gDays(mon)[6]];return!s||(s.goals&&s.goals.read)?null:mon}
const gAvg=(ks,f)=>{const v=ks.map(k=>DAYS[k]).filter(d=>d&&d.sleep&&f(d)!=null).map(f);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
const gJoin=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+T(' et ',' and ')+a[a.length-1];
function gVerdict(w){const ks=['sport','sauna','light','walk'].filter(k=>k==='sport'||k==='sauna'||w.tr),ok=ks.filter(k=>w.ok[k]);
 if(ok.length===ks.length)return T('Tous tes objectifs sont tenus.','All your goals are met.');
 const ms=[];if(!w.ok.sport)ms.push(gPl(GOAL.sport-w.sport,'séance de sport','séances de sport','workout','workouts'));if(!w.ok.sauna)ms.push(gPl(GOAL.sauna-w.sauna,'sauna','saunas','sauna','saunas'));
 if(w.tr&&!w.ok.light)ms.push(gPl(w.need-w.light,'jour de lumière','jours de lumière','day of light','days of light'));if(w.tr&&!w.ok.walk)ms.push(gPl(w.need-w.walk,'marche','marches','walk','walks'));
 const nm=gJoin(ok.map(k=>gN(k).toLowerCase()));
 return (ok.length?T(`Tenu : ${nm}. `,`Met: ${nm}. `):'')+`<em>${T(`Il a manqué ${gJoin(ms)}.`,`Missing: ${gJoin(ms)}.`)}</em>`}
function gImpact(w){const it=(n,t,l)=>`<li><div><b>${n}</b><span>${l}</span></div><p>${t}</p></li>`,F=T('Favorable','Beneficial'),P=T('Partiel','Partial'),N=T('Manqué','Missed');
 const sp=gPl(w.sport,'séance','séances','session','sessions'),sa=gPl(w.sauna,'sauna','saunas','sauna','saunas'),both=w.sport&&w.sauna?sp+T(' et ',' and ')+sa:w.sport?sp:sa;
 let h=w.sport||w.sauna?it(T('Cœur et vaisseaux','Heart and vessels'),both+(w.ok.sport?T(' : le sport porte l’essentiel de l’effet.',': sport carries most of the effect.'):T(' : un effet plus limité, c’est la régularité du sport qui compte le plus.',': a smaller effect, regular sport is what matters most.')),w.ok.sport?F:P)
  :it(T('Cœur et vaisseaux','Heart and vessels'),T('Ni sport ni sauna cette semaine : repars en douceur.','No sport or sauna this week: ease back in.'),N);
 if(w.tr)h+=w.walk?it(T('Métabolisme','Metabolism'),gPl(w.walk,'marche après le déjeuner','marches après le déjeuner','walk after lunch','walks after lunch')+T(' : un pic de glycémie plus bas attendu après ces repas.',': a lower glucose peak expected after those meals.'),w.ok.walk?F:P):it(T('Métabolisme','Metabolism'),T('Aucune marche après le déjeuner cette semaine.','No walk after lunch this week.'),N);
 if(w.tr)h+=w.light?it(T('Rythme veille-sommeil','Body clock'),gPl(w.light,'matin de lumière','matins de lumière','morning of light','mornings of light')+T(' : un effet plausible, mais peu étudié à 10 min par jour.',': a plausible effect, but little studied at 10 min a day.'),T('À confirmer','To be confirmed')):it(T('Rythme veille-sommeil','Body clock'),T('Aucune séance de lumière cette semaine.','No light session this week.'),N);
 return `<ul class="gl-i">${h}</ul>`}
function gNumbers(w){const pv=[...Array(28)].map((_,i)=>key(addD(fromKey(w.mon),-1-i)));
 const c=(l,f,fm,df)=>{const a=gAvg(w.ks,f),b=gAvg(pv,f);return `<div><span>${l}</span><b>${a==null?'—':fm(a)}</b><small>${a==null||b==null?T('pas assez de nuits','not enough nights'):df(a-b)}</small></div>`},sg=v=>v>0?'+':v<0?'−':'±';
 return `<div class="gl-n">${c('HRV',d=>d.sleep.hrv,v=>`${Math.round(v)} <u>ms</u>`,v=>{const r=Math.round(v);return`${sg(r)}${Math.abs(r)} ms`})}${c(T('Sommeil','Sleep'),d=>d.sleep.dur,v=>hdur(v),v=>{const r=Math.round(v*60);return`${sg(r)}${Math.abs(r)} min`})}${c(T('FC de repos','Resting HR'),d=>d.sleep.rhr,v=>`${Math.round(v)} <u>bpm</u>`,v=>{const r=Math.round(v);return`${sg(r)}${Math.abs(r)} bpm`})}</div>`}
/** Jours suivis par objectif quotidien, avec la nuit qui a suivi. */
function gPairs(k){const on=[],off=[];for(const dk in DAYS){if(dk<gDay0()||dk>=TK||dk<key(addD(TODAY,-90)))continue;const n=DAYS[key(addD(fromKey(dk),1))];if(n&&n.sleep)(gOn(DAYS[dk],k)?on:off).push(n.sleep)}return{on,off,n:on.length+off.length}}
const gTracked=()=>Object.keys(DAYS).filter(k=>k>=gDay0()&&k<=TK).length,gWait=()=>Math.max(0,Math.ceil((28-gTracked())/7));
function renderRecap(){const el=$('recap');if(!el)return;const mon=recapWeek(new Date());if(!mon){el.innerHTML='';return}
 const w=gWeek(mon),wt=gWait();
 el.innerHTML=`<article class="bc gl-rc"><header><h3>${T('Bilan de la semaine','Your week in review')}</h3><span class="pill">${T(`${gDM(w.ks[0])} au ${gDM(w.ks[6])}`,`${gDM(w.ks[0])} to ${gDM(w.ks[6])}`)}</span></header><h2>${gVerdict(w)}</h2><div class="gl">${gHead(w)}${gRow(w,'sport',1)}${gRow(w,'sauna',1)}${w.tr?gRow(w,'light',1)+gRow(w,'walk',1):''}</div></article>`+
  `<article class="bc"><header><h3>${T('Effet attendu sur ton corps','Expected effect on your body')}</h3><span class="pill">${T('Études','Studies')}</span></header>${gImpact(w)}</article>`+
  `<article class="bc"><header><h3>${T('Ta semaine en chiffres','Your week in numbers')}</h3><span class="pill">${T('vs 4 semaines','vs 4 weeks')}</span></header>${gNumbers(w)}<p class="gl-s">${wt?T(`Trop tôt pour relier ces chiffres à tes objectifs : encore ${wt} semaine${wt>1?'s':''} de suivi.`,`Too early to link these numbers to your goals: ${wt} more week${wt>1?'s':''} of tracking.`):T('La comparaison entre jours tenus et jours manqués est dans Progression.','The comparison of days met and days missed is in Progress.')}</p><button class="btn" data-gread="${w.ks[6]}">${T('Bilan lu','Mark as read')}</button></article>`}

/* ----- historique dans Progression ----- */
function renderGoalHist(){const el=$('goalBox');if(!el)return;const cm=gMon(TK),ms=[...Array(6)].map((_,i)=>key(addD(fromKey(cm),-7*(5-i)))).filter(m=>m>=gWk0()&&DAYS[gDays(m)[0]]),ws=ms.map(gWeek);
 const full=ws.filter(w=>w.mon<cm&&Object.values(w.ok).every(Boolean)).length,past=ws.filter(w=>w.mon<cm).length;
 const row=k=>`<div class="gl-w"><b>${gN(k)}</b>${ws.map(w=>`<i class="${w.ok[k]?'x':w.mon<cm?'m':''}">${(k==='light'||k==='walk')&&!w.tr?'–':w[k]}</i>`).join('')}</div>`;
 const cmp=(t,k,f,fm,a,b)=>{const p=gPairs(k);if(p.n<28||p.on.length<5||p.off.length<5)return'';const m=x=>{const v=x.map(f).filter(y=>y!=null);return v.length?v.reduce((s,y)=>s+y,0)/v.length:null},A=m(p.on),B=m(p.off);if(A==null||B==null)return'';
  const mx=Math.max(A,B)*1.15,r=(l,n,v,c)=>`<div class="gl-q ${c}"><span>${l} <small>${n} ${T('j','d')}</small></span><i><u style="width:${v/mx*100}%"></u></i><output>${fm(v)}</output></div>`;return `<div class="gl-m"><h4>${t}</h4>${r(a,p.on.length,A,'')}${r(b,p.off.length,B,'of')}</div>`};
 const cs=cmp(T('Sommeil de la nuit suivant une marche','Sleep on the night after a walk'),'walk',s=>s.dur,hdur,T('Marche faite','Walk done'),T('Marche manquée','Walk missed'))+cmp(T('HRV de la nuit suivant une séance de lumière','HRV on the night after a light session'),'light',s=>s.hrv,v=>`${Math.round(v)} ms`,T('Lumière faite','Light done'),T('Lumière manquée','Light missed'));
 el.innerHTML=`<h3>${T('Objectifs, semaine par semaine','Goals, week by week')}${past?`<small>${T(`${full} semaine${full>1?'s':''} complète${full>1?'s':''} sur ${past}`,`${full} of ${past} complete`)}</small>`:''}</h3><div class="gl-g" style="--n:${ws.length}"><div class="gl-w gl-h"><b></b>${ws.map(w=>`<span>${gDM(w.mon).replace(' ','<br>')}</span>`).join('')}</div>${['sport','sauna','light','walk'].map(row).join('')}</div>`+
  `<p class="gl-s">${T('Plein : objectif tenu. Contour ambre : manqué. Un objectif quotidien est tenu à partir de 5 jours sur 7.','Filled: goal met. Amber outline: missed. A daily goal is met from 5 days out of 7.')}</p>`+
  (cs?cs+`<p class="gl-s">${T('Un lien, pas une preuve : les jours manqués sont souvent aussi les jours chargés ou les week-ends.','A link, not proof: missed days are often also busy days or weekends.')}</p>`:`<p class="gl-s">${T('La comparaison entre jours tenus et jours manqués s’affichera après 4 semaines de suivi, avec au moins 5 jours de chaque côté.','The comparison of days met and missed will appear after 4 weeks of tracking, with at least 5 days on each side.')}</p>`)}

/* ----- enregistrement ----- */
/** N'envoie que les objectifs : le reste de la journée (café, sauna, compléments) n'est pas touché. */
function setGoal(day,patch){const d=DAYS[day];if(!d)return;d.goals={...(d.goals||{}),...patch};
 if(MODE==='live')postLog(day,{goals:d.goals});else{state.edits[day]={...(state.edits[day]||{}),goals:d.goals};demoSave()}
 renderAll();renderGoalHist()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-goal],[data-gread]');if(!b)return;
 if(b.dataset.gread){setGoal(b.dataset.gread,{read:true});return}
 const day=b.dataset.day,k=b.dataset.goal,sel=`[data-goal="${k}"][data-day="${day}"]`,box=b.closest('#bento,#recap,#checklist');setGoal(day,{[k]:!gOn(DAYS[day],k)});
 const n=box&&box.isConnected&&box.querySelector(sel);if(n)n.focus({preventScroll:true})});
/* Le bilan apparaît à 21 h 35 même si l'app est déjà ouverte ; et au retour le lendemain, la page repart sur le bon jour. */
setInterval(()=>{if($('recap')&&!$('recap').innerHTML&&Object.keys(DAYS).length)renderRecap()},30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;
 if(key(new Date())!==TK&&!document.querySelector('dialog[open]')){location.reload();return}if(Object.keys(DAYS).length)renderRecap()});
