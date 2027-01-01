/* Wellness Hologram — interface, scène 3D, synchro et démarrage. Scripts classiques chargés dans l'ordre : core.js puis ui.js. */
'use strict';
/* ---------- rendu : interface ---------- */
let sel={t:'a',id:'sauna'},A=[],ST={};
const ic=(n,c)=>`<svg class="i${c?' '+c:''}"><use href="#i-${n}"/></svg>`;
const stOf=v=>v>0?'pos':v<0?'neg':'neu';
const evM=g=>{const n={A:3,B:2,C:1}[g]||1;return `<span class="ev" title="${T('Niveau de preuve','Evidence level')} ${g}">${[6,9,12].map((h,i)=>`<i style="height:${h}px" class="${i<n?'on':''}"></i>`).join('')}</span>`};
const swatch=(i)=>`<svg class="ln" viewBox="0 0 22 10"><path d="M1 5h20" stroke="var(--c)" stroke-width="2" ${i.kind!=='Attendu'?'':'stroke-dasharray="4 3"'} stroke-linecap="round"/></svg>`;
function timeOf(a,d){const id=a.id;if(a.at)return a.at;
 if(id==='sleep')return'07:00';if(id==='cafe')return d.coffees[0];if(id==='matin')return d.times.d3k2||'08:10';
 if(id==='sauna')return d.sauna.time;if(id==='cold')return d.cold.time;
 if(id==='nut')return'13:00';if(id==='soir')return hmc(mins(bedOf(d))-45);if(id==='alc')return'20:30';return null}
function gauge(lab,v,max,txt,cl,mark){const w=Math.min(100,v/max*100);return `<div class="g ${cl}"><span>${esc(lab)}</span><div class="bar"><s style="width:${w}%"></s>${mark!=null?`<u style="left:${Math.min(100,mark/max*100)}%"></u>`:''}</div><b>${esc(txt)}</b></div>`}
function renderTimeline(){
 const d=DAYS[state.cur];A.forEach(a=>{a.at=timeOf(a,d)});
 A.sort((x,y)=>(x.at?mins(x.at):2000+(x.id==='pas'?1:0))-(y.at?mins(y.at):2000+(y.id==='pas'?1:0)));
 $('rcount').textContent=A.length+' actions';
 const tl=$('tl');tl.innerHTML=A.map(a=>`<li><button class="${a.st}" data-a="${a.id}" aria-pressed="${sel.t==='a'&&sel.id===a.id}"><time>${a.at||T('jour','day')}</time><i class="node"></i><div><b>${esc(a.l)}</b><span>${esc(a.sub)}</span></div></button></li>`).join('');
 if(matchMedia('(max-width:759px)').matches){const b=tl.querySelector('[aria-pressed=true]');if(b)tl.scrollLeft=b.parentNode.offsetLeft-tl.clientWidth/2+b.parentNode.offsetWidth/2}}
function renderSys(){$('sys').innerHTML=SYS.map(s=>`<button class="${ST[s.id].st}" data-s="${s.id}" aria-pressed="${sel.t==='s'&&sel.id===s.id}"><b>${esc(s.n)}</b><s></s><small>${STL[ST[s.id].st]}</small></button>`).join('')}
const vLab=v=>v>1?T('Très positif','Very positive'):v>0?T('Positif','Positive'):v<-1?T('Très négatif','Very negative'):v<0?T('Négatif','Negative'):T('Neutre','Neutral');
const impLi=(i,lab,btn)=>`<li class="${stOf(i.v)}" data-sys="${i.sys}">${btn?`<button data-a="${btn}">`:''}${swatch(i)}<div class="t"><b>${esc(lab)}</b><em>${vLab(i.v)}</em></div><p>${esc(i.text)}</p><div class="meta"><span>${i.kind==='Mesuré'?T('Mesuré par Oura','Measured by Oura'):i.kind==='Garmin'?T('Mesuré par ta montre Garmin','Measured by your Garmin watch'):i.kind==='Foodvisor'?T('D’après ton journal Foodvisor','From your Foodvisor log'):T('Attendu selon la littérature','Expected from the literature')}</span>${evM(i.grade)}<span>${T('Preuve','Evidence')} ${i.grade}</span>${i.ref?refA(i.ref):''}</div>${btn?'</button>':''}</li>`;
function renderCard(){
 const d=DAYS[state.cur];let h='';
 if(sel.t==='a'){const a=A.find(x=>x.id===sel.id)||A[0];if(!a)return;sel.id=a.id;
  h=`<div class="ph ${a.st}"><span class="st"><i></i>${STL[a.st]}${a.at?' · '+hh(a.at):''}</span><h3>${esc(a.l)}</h3><p>${esc(a.q)}</p></div><div class="pb"><h4>${T('Impact sur le corps','Impact on the body')}</h4><ul class="imp">${a.im.map(i=>impLi(i,SN[i.sys])).join('')}</ul><div class="reco">${ic('go')}<h4>${T('À faire','To do')}</h4><p>${esc(a.reco)}</p></div>`;
  if(a.id==='matin')h+=`<h4 style="margin-top:20px">${T('Saturation sur 28 jours','Saturation over 28 days')}</h4><div class="gs" style="margin-top:10px">${['crea','omega','d3k2'].map(id=>{const c=satCount(d.date,id);return gauge(PN(id),c,28,c+'/28',c>=24?'pos':'mix')}).join('')}</div>`;
  h+='</div>'}
 else{const s=SYS.find(x=>x.id===sel.id),st=ST[s.id],rel=[];A.forEach(a=>a.im.forEach(i=>{if(i.sys===s.id)rel.push([a,i])}));
  const sl=d.sleep||{},tv=(sl.temp>=0?'+':'')+fr(sl.temp||0,2);
  const meas={ner:T(`HRV ${sl.hrv} ms, moyenne ${sl.hrv30}`,`HRV ${sl.hrv} ms, average ${sl.hrv30}`),coe:T(`FC au repos ${sl.rhr} bpm, moyenne ${sl.rhr30}`,`Resting HR ${sl.rhr} bpm, average ${sl.rhr30}`),imm:T(`Température ${tv} °C`,`Temperature ${tv} °C`),res:T('Fréquence respiratoire 14,6 par min','Respiratory rate 14.6 per min'),met:fr(d.steps)+T(' pas',' steps'),mus:d.sessions.length?d.sessions.map(x=>({muscu:T('musculation','strength'),hiit:'HIIT',course:T('course','run')}[x.type])).join(', '):T('aucune séance','no session'),hor:T(`Coucher à ${hh(bedOf(d))}`,`Bedtime ${bedOf(d)}`)}[s.id];
  const measOk=d.sleep||['met','mus'].includes(s.id);
  const neg=rel.filter(([,i])=>i.v<0),n=rel.length;
  h=`<div class="ph ${st.st}"><span class="st"><i></i>${STL[st.st]} ${T('aujourd’hui','today')}</span><h3>${esc(s.n)}</h3><p>${esc(s.sub)} · ${s.sig?esc(measOk&&meas?meas:s.sig):T('aucun signal mesuré, effets attendus seulement','no measured signal, expected effects only')}</p></div><div class="pb"><h4>${T(`${n} action${n>1?'s':''} aujourd’hui`,`${n} action${n>1?'s':''} today`)}</h4><ul class="imp">${rel.map(([a,i])=>impLi(i,a.l,a.id)).join('')||`<li class="neu"><span></span><p>${T('Aucune action ne touche ce système aujourd’hui.','No action affects this system today.')}</p></li>`}</ul>${neg.length?`<div class="reco">${ic('go')}<h4>${T('Levier','Lever')}</h4><p>${esc(neg.map(([a])=>a.reco).join(' '))}</p></div>`:''}</div>`}
 $('card').innerHTML=h}
const dayState=d=>{const sc=dayScore(sysStates(actions(d)));return sc>=4?'pos':sc>=1?'mix':'neg'};
let weekEnd=TODAY;
function renderHeader(){const d=fromKey(state.cur),c={pos:0,mix:0,neg:0,neu:0};for(const k in ST)c[ST[k].st]++;
 $('dtitle').textContent=LG==='en'?`${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`:`${WD[d.getDay()][0].toUpperCase()+WD[d.getDay()].slice(1)} ${d.getDate()} ${MO[d.getMonth()]}`;
 const lab=LG==='en'?{pos:'positive',mix:'mixed',neg:'negative',neu:'neutral'}:{pos:'en positif',mix:'mitigé'+(c.mix>1?'s':''),neg:'en négatif',neu:'neutre'+(c.neu>1?'s':'')};
 const parts=['pos','mix','neg','neu'].filter(k=>c[k]).map(k=>`<b>${c[k]}</b> ${lab[k]}`);
 $('dsum').innerHTML=parts.join(', ')+T(' sur 10 systèmes',' across 10 systems')+(state.cur===TK?T(' · aujourd’hui',' · today'):'');
 let h='';for(let i=6;i>=0;i--){const x=addD(weekEnd,-i),k=key(x),dd=DAYS[k];h+=`<button data-d="${k}" class="${dd?dayState(dd):''}" ${dd?'':'disabled'} ${k===state.cur?'aria-current="date"':''} aria-label="${x.getDate()} ${MO[x.getMonth()]}"><small>${WD[x.getDay()].slice(0,3)}</small><b>${x.getDate()}</b><u></u></button>`}
 $('days').innerHTML=h;$('wn').disabled=key(weekEnd)>=TK;$('wp').disabled=!DAYS[key(addD(weekEnd,-7))]}
function renderChecklist(){
 const d=DAYS[state.cur],c=d.checks,row=id=>{const p=P[id],q=c[id]||0,on=q>0;
  const trg=p.trig==='heat'?(d.sauna?T('Après le sauna de ','After the sauna at ')+hh(d.sauna.time):T('Après la séance','After the session')):T('Après la muscu','After strength training');
  const sub=p.grp==='freq'?`${weekCount(d.date,id)}/${p.target} ${T('cette semaine','this week')} · ${PD(id)}`:p.trig?`<em>${trg}</em> · ${PD(id)}`:PD(id);
  return `<div class="row"><button class="tick" data-t="${id}" aria-pressed="${on}" aria-label="${esc(PN(id))}"><i>${ic('ok')}</i></button><div><b>${esc(PN(id))}</b><span>${sub}${on&&d.times[id]?T(' · pris à ',' · taken at ')+hh(d.times[id]):''}</span></div><div class="stp"><button data-m="${id}" aria-label="${T('Moins','Less')}">${ic('min')}</button><output>${q||p.def}</output><button data-p="${id}" aria-label="${T('Plus','More')}">${ic('plus')}</button></div></div>`};
 const g=(t,ids,btn)=>ids.length?`<div class="grp"><h3>${t}${btn?`<button class="all" data-all="${btn}">${T('Tout cocher','Tick all')}</button>`:''}</h3>${ids.map(row).join('')}</div>`:'';
 const trig=Object.keys(P).filter(id=>P[id].grp==='trig'&&(P[id].trig==='heat'?(d.sauna||d.sessions.length):d.sessions.some(s=>s.type==='muscu')));
 const n=d.coffees.length;
 $('ck').innerHTML=goalsGroup(d)+foodGroup(d)+g(T('Matin','Morning'),['d3k2','vitc','crea','omega','bresil'],'matin')+g(T('À fréquence cible','Target frequency'),['mct','qualia'])+
  `<div class="grp"><h3>${T('Café','Coffee')}<span class="cfn">${n?T(`${n} · ≈ ${n*CAF} mg de caféine`,`${n} · ≈ ${n*CAF} mg caffeine`):''}</span></h3>${d.coffees.map((t,i)=>`<div class="cfr"><label for="cf${i}">${T('Café','Coffee')} ${i+1}</label><input type="time" id="cf${i}" data-cf="${i}" data-orig="${t}" value="${t}" step="300" required><button class="cfx" data-cx="${i}" aria-label="${T(`Retirer le café ${i+1}`,`Remove coffee ${i+1}`)}">${ic('min')}</button></div>`).join('')}<button class="cfa" data-cadd>${ic('plus')}<span>${T('Ajouter un café','Add a coffee')}</span></button><p class="cfh">${T('Règle l’heure à laquelle tu l’as bu : c’est elle qui compte pour le sommeil.','Set the time you drank it: that is what matters for sleep.')}</p></div>`+manualGroup(d)+
  g(T('Après l’effort','After exercise'),trig)+g(T('Soir','Evening'),['mag','mela'],'soir')}
function renderNutrients(){const n=nutrients(DAYS[state.cur]);
 const L=[[T('Vitamine D','Vitamin D'),n.vitD||0,100,fr(n.vitD||0)+' / 100 µg',(n.vitD||0)>=90?'mix':'pos',100],[T('Caféine','Caffeine'),n.caf,450,fr(n.caf)+' / 400 mg',n.caf>400?'neg':'pos',400],[T('Magnésium','Magnesium'),n.mg||0,300,fr(n.mg||0)+' / 250 mg',(n.mg||0)>250?'mix':'pos',250],[T('Vitamine B6','Vitamin B6'),n.b6||0,12,fr(n.b6||0,1)+' / 12 mg','pos',12],[T('Protéines','Protein'),n.protTot,FT.prot*1.2,fr(n.protTot)+' / '+fr(FT.prot)+' g',n.protTot>=PT[0]?'pos':'mix',FT.prot],[T('Vitamine C','Vitamin C'),n.vitC||0,800,fr(n.vitC||0)+' mg','pos',null],['EPA + DHA',(n.epa||0)+(n.dha||0),1000,fr((n.epa||0)+(n.dha||0))+' mg','pos',null],['Sodium',n.na||0,600,fr(n.na||0)+' mg','neu',null]];
 const f=DAYS[state.cur].food;
 if(f)L.unshift([T('Calories','Calories'),f.kcal,FT.kcal*1.3,fr(f.kcal)+' / '+fr(FT.kcal)+' kcal',f.kcal>FT.kcal*1.15?'neg':'pos',FT.kcal],[T('Glucides','Carbs'),f.carbs,FT.carbs*1.3,fr(f.carbs)+' / '+fr(FT.carbs)+' g','neu',FT.carbs],[T('Lipides','Fat'),f.fat,FT.fat*1.3,fr(f.fat)+' / '+fr(FT.fat)+' g','neu',FT.fat],[T('Fibres','Fibre'),f.fib,FT.fib*1.3,fr(f.fib)+' / '+fr(FT.fib)+' g',f.fib>=FT.fib?'pos':'mix',FT.fib]);
 $('nut').innerHTML=L.map(x=>gauge(...x)).join('')}
let calM=new Date(TODAY.getFullYear(),TODAY.getMonth(),1);
function renderCal(){const y=calM.getFullYear(),m=calM.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();
 $('mt').textContent=MO[m][0].toUpperCase()+MO[m].slice(1)+' '+y;
 let h=(LG==='en'?['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:['lun','mar','mer','jeu','ven','sam','dim']).map(x=>`<span class="wd">${x}</span>`).join('')+'<span></span>'.repeat(first);
 for(let i=1;i<=n;i++){const k=y+'-'+pad(m+1)+'-'+pad(i),d=DAYS[k],c=d?dayState(d):'';h+=`<button data-d="${k}" class="${c}" ${d?'':'disabled'} aria-pressed="${k===state.cur}" aria-label="${i} ${MO[m]}">${i}</button>`}
 $('cal').innerHTML=h;$('mx').disabled=y===TODAY.getFullYear()&&m===TODAY.getMonth();$('mp').disabled=key(new Date(y,m,1))<=Object.keys(DAYS).sort()[0]}
function renderLog(){const d=fromKey(state.cur);$('jt').textContent=T(`Journal du ${d.getDate()} ${MO[d.getMonth()]}`,`Log for ${d.getDate()} ${MO[d.getMonth()]}`);
 $('log').innerHTML=A.map(a=>`<li class="${a.st}"><time>${a.at||T('jour','day')}</time><i class="node"></i><div><b>${esc(a.l)} · ${esc(a.sub)}</b><span>${a.im.filter(i=>i.v).map(i=>SN[i.sys]+(i.v>0?' ↑':' ↓')).join(' · ')||T('sans effet notable','no notable effect')}</span><p>${esc(a.reco)}</p></div></li>`).join('')}
let VO=[37.6,37.8,37.7,38.1,38.0,38.3,38.4,38.4,38.7,38.8,39.0,39.1];
function vo2Series(){if(MODE!=='live')return[37.6,37.8,37.7,38.1,38.0,38.3,38.4,38.4,38.7,38.8,39.0,39.1];const w=[];for(let i=11;i>=0;i--){const v=ctxWindow(key(addD(TODAY,-7*i)),7).map(d=>d.vo2).filter(x=>x!=null);w.push(v.length?v[0]:null)}return w.some(x=>x!=null)?w:null}
function drawVo2(){const sv=$('vo2c'),w=sv.clientWidth,h=200,pl=34,pr=8,pt=10,pb=24,vv=VO.filter(x=>x!=null);if(!vv.length){sv.innerHTML='';return}const lo=Math.floor(Math.min(...vv)-.5),hi=Math.ceil(Math.max(...vv)+.5),X=i=>pl+i/(VO.length-1)*(w-pl-pr),Y=v=>pt+(hi-v)/(hi-lo)*(h-pt-pb);
 let s='';[lo,Math.round((lo+hi)/2),hi].forEach(v=>{s+=`<line x1="${pl}" x2="${w-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(130,205,255,.1)"/><text x="${pl-8}" y="${Y(v)+4}" text-anchor="end">${v}</text>`});
 const idx=VO.map((v,i)=>v==null?null:i).filter(i=>i!=null),pts=idx.map(i=>X(i)+','+Y(VO[i])).join(' '),L=idx[idx.length-1];
 s+=`<defs><linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#62d6ff" stop-opacity=".28"/><stop offset="1" stop-color="#62d6ff" stop-opacity="0"/></linearGradient></defs><polygon points="${X(idx[0])},${h-pb} ${pts} ${X(L)},${h-pb}" fill="url(#vg)"/><polyline points="${pts}" fill="none" stroke="#62d6ff" stroke-width="2" stroke-linejoin="round"/><circle cx="${X(L)}" cy="${Y(VO[L])}" r="4.5" fill="#62d6ff"/>`;
 [0,4,8,11].forEach(i=>{s+=`<text x="${X(i)}" y="${h-6}" text-anchor="${i===11?'end':i===0?'start':'middle'}">${i===11?T('cette sem.','this week'):T('S-','W-')+(11-i)}</text>`});
 sv.setAttribute('viewBox',`0 0 ${w} ${h}`);sv.innerHTML=s}
let vro=null;
function renderProg(){
 renderBilBox();renderGoalHist();
 VO=vo2Series()||[];const vv=VO.filter(x=>x!=null);
 $('vo2').innerHTML=vv.length?`<b>${fr(vv[vv.length-1],1)}</b><span>ml/kg/min</span>${vv.length>1?`<em>${vv[vv.length-1]-vv[0]>=0?'+':'−'}${fr(Math.abs(vv[vv.length-1]-vv[0]),1)} ${T('sur la période','over the period')}</em>`:''}`:`<span>${T('Pas encore de VO2 max reçue d’Oura. Si l’app Oura en affiche une, vérifie le journal de synchro : il faut l’autorisation Heart Health.','No VO2 max received from Oura yet. If the Oura app shows one, check the sync log: the Heart Health permission is needed.')}</span>`;
 {const age=TODAY.getFullYear()-BIRTH,c=MODE==='live'?Object.values(DAYS).map(d=>d.cva).filter(x=>x!=null).pop():29;
  $('cvaBox').innerHTML=c!=null?`<div class="big"><b>${c}</b><span>${T('ans','years')}</span><em>${c<age?T(`${age-c} an${age-c>1?'s':''} de moins que ton âge réel`,`${age-c} year${age-c>1?'s':''} younger than your actual age`):c>age?T(`${c-age} an${c-age>1?'s':''} de plus que ton âge réel`,`${c-age} year${c-age>1?'s':''} older than your actual age`):T('égal à ton âge réel','equal to your actual age')}</em></div><div class="cmp"><div class="${c<=age?'pos':'mix'}"><span>${T('Cardiovasculaire','Cardiovascular')}</span><s style="width:${Math.min(100,c/40*100)}%"></s><b>${c}</b></div><div class="neu"><span>${T('Âge réel','Actual age')}</span><s style="width:${Math.min(100,age/40*100)}%"></s><b>${age}</b></div></div><p class="note">${MODE==='live'?T('Estimation Oura','Oura estimate'):T('Estimation Oura · démo','Oura estimate · demo')}</p>`:`<p class="note">${T('Pas encore d’âge cardiovasculaire reçu d’Oura. Si l’app Oura en affiche un, vérifie le journal de synchro : il faut l’autorisation Heart Health.','No cardiovascular age received from Oura yet. If the Oura app shows one, check the sync log: the Heart Health permission is needed.')}</p>`}
 if(!vro){vro=new ResizeObserver(drawVo2);vro.observe($('vo2c'))}else drawVo2();
 $('sat').innerHTML=['crea','omega','d3k2','vitc','mag','mela'].map(id=>{const c=satCount(TK,id);return gauge(PN(id),c,28,c+'/28',c>=24?'pos':'mix')}).join('');
 const acc={};SYS.forEach(s=>acc[s.id]=0);for(let i=0;i<30;i++){const d=DAYS[key(addD(TODAY,-i))];if(!d)continue;const st=sysStates(actions(d));for(const k in st)acc[k]+=Math.max(0,st[k].sum)}
 const mx=Math.max(...Object.values(acc));$('zones').innerHTML=SYS.slice().sort((a,b)=>acc[b.id]-acc[a.id]).map(s=>gauge(s.n,acc[s.id],mx,Math.round(acc[s.id]/mx*100)+P_(),acc[s.id]/mx>.5?'pos':'mix')).join('');
 const ks=Object.keys(DAYS).sort(),pairs=[];for(let i=0;i<ks.length-1;i++)pairs.push([DAYS[ks[i]],DAYS[ks[i+1]]]);
 const cmp=(f,g)=>{const a=pairs.filter(([x])=>f(x)),b=pairs.filter(([x])=>!f(x)),m=l=>l.reduce((s,[,y])=>s+g(y),0)/l.length;return{d:m(a)-m(b),base:m(b),n:a.length}};
 const late=x=>x.coffees.length&&mins(x.coffees[x.coffees.length-1])>=840;
 const ph=pairs.filter(([,y])=>y.sleep&&y.sleep.hrv!=null),pd=pairs.filter(([,y])=>y.sleep&&y.sleep.deep!=null);
 const cmp2=(P,f,g)=>{const a=P.filter(([x])=>f(x)),b=P.filter(([x])=>!f(x)),m=l=>l.length?l.reduce((s,[,y])=>s+g(y),0)/l.length:0;return{d:m(a)-m(b),base:m(b)||1,n:b.length?a.length:0}};
 const c1=cmp2(ph,late,y=>y.sleep.hrv),c2=cmp2(pd,x=>!!x.sauna,y=>y.sleep.deep),c3=cmp2(ph,x=>!!x.alcohol,y=>y.sleep.hrv),c4=cmp2(ph,x=>!!x.sauna,y=>y.sleep.hrv),pc=P_();
 const L=[[c1,T('HRV de nuit après un café pris après 14 h','Nightly HRV after coffee past 14:00'),pc,c1.d/c1.base*100],[c2,T('Sommeil profond la nuit après un sauna','Deep sleep on nights after a sauna'),' min',c2.d],[c4,T('HRV de nuit après un sauna','Nightly HRV after a sauna'),pc,c4.d/c4.base*100],[c3,T('HRV de nuit après de l’alcool','Nightly HRV after alcohol'),pc,c3.d/c3.base*100]];
 if(!L.some(x=>x[0].n>=3)){$('cor').innerHTML=`<div class="neu"><span>${T('Il faut au moins 3 nuits de chaque cas pour comparer : les corrélations apparaîtront au fil des semaines.','At least 3 nights of each case are needed to compare: correlations will appear over the weeks.')}</span></div>`;return}
 $('cor').innerHTML=L.filter(x=>x[0].n>=3).map(([c,t,u,v])=>`<div class="${v>=0?'pos':'neg'}"><b>${v>=0?'+':'−'}${fr(Math.abs(v))}${u}</b><span>${esc(t)}</span><small>${T(`${c.n} nuit${c.n>1?'s':''} comparée${c.n>1?'s':''} aux autres`,`${c.n} night${c.n>1?'s':''} compared with the others`)}</small></div>`).join('')}
function applyStatic(){
 document.documentElement.lang=LG;document.title=T('Hologramme santé','Health hologram');
 document.querySelectorAll('[data-en]').forEach(e=>{if(e.dataset.fr==null)e.dataset.fr=e.innerHTML;e.innerHTML=LG==='en'?e.dataset.en:e.dataset.fr});
 document.querySelectorAll('[data-en-aria]').forEach(e=>{if(e.dataset.frAria==null)e.dataset.frAria=e.getAttribute('aria-label');e.setAttribute('aria-label',LG==='en'?e.dataset.enAria:e.dataset.frAria)});
 document.querySelectorAll('[data-lg]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lg===LG))}
function setLang(l){if(l===LG)return;LG=l;try{localStorage.setItem('holo-lang',l)}catch(e){}setData();applyStatic();renderProg();renderAll()}
function renderAll(){
 const d=DAYS[state.cur];A=actions(d);ST=sysStates(A);
 if(sel.t==='a'&&!A.some(a=>a.id===sel.id))sel={t:'a',id:A.find(a=>a.id==='sauna')?'sauna':A[0].id};
 renderTimeline();renderHeader();renderSys();renderCard();renderChecklist();renderNutrients();renderCal();renderLog();renderPlan();renderSettings();renderVerdict();renderBento();
 if(typeof labPool!=='undefined')labPool.forEach(e=>e.innerHTML='<b></b><span></span>');
 colorOrgans();hot()}
/* Heure proposée pour un nouveau café : maintenant si c'est aujourd'hui, sinon 2 h après le précédent (08:00 pour le premier). Toujours modifiable. */
function coffeeDefault(d){const r5=m=>{m=Math.min(23*60+55,Math.round(m/5)*5);return pad(Math.floor(m/60))+':'+pad(m%60)};
 if(d.date===TK)return r5(mins(nowHM()));const l=d.coffees[d.coffees.length-1];return l?r5(mins(l)+120):'08:00'}
/* L'heure n'est enregistrée qu'en quittant le champ (ou Entrée) : sur ordinateur, « change » se déclenche dès l'heure saisie, avant les minutes. */
function commitCoffee(el){if(!el.dataset.dirty)return;delete el.dataset.dirty;const v=el.value,o=el.dataset.orig;if(!/^\d{2}:\d{2}$/.test(v)){renderAll();return}
 const i=DAYS[state.cur].coffees.indexOf(o);if(i<0||v===o)return;edit(d=>{d.coffees[i]=v;d.coffees.sort()})}
document.addEventListener('change',e=>{const el=e.target;if(el.matches&&el.matches('[data-cf]'))el.dataset.dirty='1'});
document.addEventListener('input',e=>{const el=e.target;if(el.matches&&el.matches('[data-cf]'))el.dataset.dirty='1'});
document.addEventListener('focusout',e=>{const el=e.target;if(el.matches&&el.matches('[data-cf]'))commitCoffee(el)});
document.addEventListener('keydown',e=>{const el=e.target;if(e.key==='Enter'&&el.matches&&el.matches('[data-cf]')){e.preventDefault();el.blur()}});
/** Depuis une étiquette de l'hologramme : ouvre le panneau de détail sur la ligne du système touché et la met en évidence. */
function focusCard(sys){const card=$('card');card.querySelectorAll('.hl').forEach(e=>e.classList.remove('hl'));
 const el=(sel.t==='a'&&card.querySelector(`.imp li[data-sys="${sys}"]`))||card.querySelector('.ph');if(!el)return;
 el.classList.add('hl');el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'})}
function select(s){sel=s;renderTimeline();renderSys();renderCard();colorOrgans()}
function setDay(k){state.cur=k;const d=fromKey(k);calM=new Date(d.getFullYear(),d.getMonth(),1);if(d>weekEnd||d<=addD(weekEnd,-7))weekEnd=addD(d,3)>TODAY?TODAY:addD(d,3);renderAll()}
function edit(fn){const d=DAYS[state.cur];fn(d);
 if(MODE==='live'){saveLive(d)}else{state.edits[d.date]={checks:{...d.checks},times:{...d.times},coffees:[...d.coffees],sauna:d.sauna,cold:d.cold,alcohol:d.alcohol,nut:{...d.nut},food:d.food,...(d.goals?{goals:d.goals}:{})};demoSave()}
 renderAll()}

/* ---------- événements ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const ds=b.dataset;
 if(ds.a){select({t:'a',id:ds.a});if(matchMedia('(max-width:1099px)').matches&&b.closest('.imp'))$('stage').scrollIntoView({behavior:'smooth'})}
 else if(ds.s)select({t:'s',id:ds.s});
 else if(ds.lg)setLang(ds.lg);
 else if(ds.t)edit(d=>{const id=ds.t;if(d.checks[id]){d.checks[id]=0;delete d.times[id]}else{d.checks[id]=P[id].def;d.times[id]=nowHM()}});
 else if(ds.p||ds.m)edit(d=>{const id=ds.p||ds.m,p=P[id],q=d.checks[id]||p.def;const nq=Math.max(p.min||1,Math.min(p.max,q+(ds.p?1:-1)));if(!d.checks[id])d.times[id]=nowHM();d.checks[id]=nq});
 else if(ds.all)edit(d=>{Object.keys(P).filter(id=>P[id].grp===ds.all).forEach(id=>{if(!d.checks[id]){d.checks[id]=P[id].def;d.times[id]=nowHM()}})});
 else if('fvman' in ds)fvManual();
 else if('fvsave' in ds)fvSave();
 else if('fvclose' in ds){$('fvDlg').close();fvState=null}
 else if('cadd' in ds){let v;edit(d=>{v=coffeeDefault(d);d.coffees.push(v);d.coffees.sort()});const i=DAYS[state.cur].coffees.lastIndexOf(v),el=$('cf'+i);if(el){el.focus();try{el.showPicker&&el.showPicker()}catch(e){}}}
 else if(ds.cx!=null)edit(d=>{d.coffees.splice(+ds.cx,1)});
 else if(ds.d)setDay(ds.d);
 else if(ds.pm){planMode=ds.pm;renderPlan()}
});
$('wp').onclick=()=>{weekEnd=addD(weekEnd,-7);renderHeader()};
$('wn').onclick=()=>{const n=addD(weekEnd,7);weekEnd=n>TODAY?TODAY:n;renderHeader()};
$('mp').onclick=()=>{calM=new Date(calM.getFullYear(),calM.getMonth()-1,1);renderCal()};
$('mx').onclick=()=>{calM=new Date(calM.getFullYear(),calM.getMonth()+1,1);renderCal()};
{const links=[...document.querySelectorAll('nav.tabs a')],secs=links.map(a=>$(a.hash.slice(1)));const so=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.hash==='#'+en.target.id))})},{rootMargin:'-40% 0px -55% 0px'});secs.forEach(s=>so.observe(s))}
function hot(){}

/* ---------- 3D ---------- */
const stage=$('stage'),cv=$('gl'),ov=$('ov'),labs=$('labs');
let camZ=7,camLy=.02,holoResize=null;
let R=null,scene,cam,root,organs=[],mats={},anchors={},shellMat,t0=performance.now();
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ANCH={cer:[0,1.66,.12],coe:[.05,.9,.13],res:[-.15,1.0,.09],mus:[.155,-.5,.13],os:[-.16,-.62,.03],met:[-.1,.68,.12],int:[.03,.25,.1],imm:[.29,1.02,.02],ner:[0,.1,-.08],hor:[0,1.3,.08],rei:[.09,.52,-.07]};
function colorOrgans(){if(!R)return;if(BIL.on){bilColors(mats);return}const rel=new Set();
 if(sel.t==='a'){const a=A.find(x=>x.id===sel.id);a&&a.im.forEach(i=>rel.add(i.sys))}else rel.add(sel.id);
 for(const id in mats){const m=mats[id];m.uniforms.uC.value.set(COL[ST[id].st]);m.uniforms.uI.value=rel.has(id)?1.25:rel.size?.32:.7}}
function initGL(){
 if(!window.THREE)throw new Error('three');
 R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio));
 scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(32,1,.1,60);root=new THREE.Group();scene.add(root);
 const VS='varying vec3 vN;varying vec3 vV;varying float vY;void main(){vec4 w=modelMatrix*vec4(position,1.0);vY=w.y;vec4 mv=viewMatrix*w;vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}';
 shellMat=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color('#59d8ff')},uT:{value:0}},vertexShader:VS,fragmentShader:'uniform vec3 uC;uniform float uT;varying vec3 vN;varying vec3 vV;varying float vY;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.2);float g=smoothstep(0.86,1.0,0.5+0.5*sin(vY*120.0));float sw=exp(-pow((vY-(mod(uT*0.45,4.6)-2.1))*7.0,2.0));float a=f*0.75+0.035+g*0.035+sw*0.18;gl_FragColor=vec4(uC*(0.45+f*0.95)+vec3(sw*0.3),a);}',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
 const OFS='uniform vec3 uC;uniform float uI;varying vec3 vN;varying vec3 vV;varying float vY;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.6);gl_FragColor=vec4(uC*(0.65+f*0.8),(0.2+f*0.8)*uI*0.75);}';
 SYS.forEach(s=>mats[s.id]=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color('#7690a6')},uI:{value:.7}},vertexShader:VS,fragmentShader:OFS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
 const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const mesh=(geo,mat,pos,sc,rz)=>{const m=new THREE.Mesh(geo,mat);if(pos)m.position.set(...pos);if(sc)m.scale.set(...sc);if(rz)m.rotation.z=rz;root.add(m);return m};
 const org=(geo,sys,pos,sc,rz)=>{const m=mesh(geo,mats[sys],pos,sc,rz);m.userData.sys=sys;organs.push(m);return m};
 const tube=(pts,r,sys,closed)=>org(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),!!closed),Math.max(24,pts.length*10),r,6,!!closed),sys);
 // maillages continus par champ de distance (peau et organes)
 const sdf=(prims,k)=>(x,y,z)=>{let d=9;const X=Math.abs(x);
  for(const p of prims){let q;const px=p[p.length-1]?X:x;
   if(p[0]===0){const dx=px-p[1],dy=y-p[2],dz=z-p[3],ux=dx/p[4],uy=dy/p[5],uz=dz/p[6],k0=Math.sqrt(ux*ux+uy*uy+uz*uz),wx=ux/p[4],wy=uy/p[5],wz=uz/p[6],k1=Math.sqrt(wx*wx+wy*wy+wz*wz);q=k1>1e-6?k0*(k0-1)/k1:-Math.min(p[4],p[5],p[6])}
   else{const bx=p[4]-p[1],by=p[5]-p[2],bz=p[6]-p[3],vx=px-p[1],vy=y-p[2],vz=z-p[3];let t=(vx*bx+vy*by+vz*bz)/(bx*bx+by*by+bz*bz);t=t<0?0:t>1?1:t;const ex=vx-bx*t,ey=vy-by*t,ez=vz-bz*t;q=Math.sqrt(ex*ex+ey*ey+ez*ez)-(p[7]+(p[8]-p[7])*t)}
   const h=Math.max(k-Math.abs(d-q),0)/k;d=Math.min(d,q)-h*h*k*.25}
  return d};
 function mesh3(f,b0,b1,h){
  const nx=Math.ceil((b1[0]-b0[0])/h)+1,ny=Math.ceil((b1[1]-b0[1])/h)+1,nz=Math.ceil((b1[2]-b0[2])/h)+1,n=nx*ny*nz,sy=nx,sz=nx*ny;
  const F=new Float32Array(n);let q=0;
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)F[q++]=f(b0[0]+i*h,b0[1]+j*h,b0[2]+k*h);
  const id=new Int32Array(n).fill(-1),Pp=[],Ix=[],off=[0,1,sy,sy+1,sz,sz+1,sz+sy,sz+sy+1];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
   const c=i+j*sy+k*sz;let m=0;for(let a=0;a<8;a++)if(F[c+off[a]]<0)m|=1<<a;
   if(m===0||m===255)continue;
   let ax=0,ay=0,az=0,cnt=0;
   for(let a=0;a<8;a++)for(let bit=1;bit<8;bit<<=1){if(a&bit)continue;const fa=F[c+off[a]],fb=F[c+off[a|bit]];if((fa<0)===(fb<0))continue;const t=fa/(fa-fb);
    ax+=(a&1)+(bit===1?t:0);ay+=((a>>1)&1)+(bit===2?t:0);az+=((a>>2)&1)+(bit===4?t:0);cnt++}
   id[c]=Pp.length/3;Pp.push(b0[0]+(i+ax/cnt)*h,b0[1]+(j+ay/cnt)*h,b0[2]+(k+az/cnt)*h)}
  const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?Ix.push(a,c,b,a,d,c):Ix.push(a,b,c,a,c,d)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
   const c=i+j*sy+k*sz,s=F[c]<0;
   if(s!==(F[c+1]<0))quad(id[c-sy-sz],id[c-sz],id[c],id[c-sy],!s);
   if(s!==(F[c+sy]<0))quad(id[c-1-sz],id[c-1],id[c],id[c-sz],!s);
   if(s!==(F[c+sz]<0))quad(id[c-1-sy],id[c-sy],id[c],id[c-1],!s)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setIndex(Ix);g.computeVertexNormals();return g}
 const E=(cx,cy,cz,rx,ry,rz,m)=>[0,cx,cy,cz,rx,ry,rz,m?1:0],C=(ax,ay,az,bx,by,bz,r1,r2,m)=>[1,ax,ay,az,bx,by,bz,r1,r2,m?1:0];
 // peau : silhouette féminine, bras légèrement écartés
 const skin=sdf([
  E(0,1.6,-.01,.155,.19,.19),E(0,1.47,.045,.112,.15,.135),E(0,1.38,.09,.06,.05,.06),E(0,1.5,.185,.022,.05,.035),E(.158,1.52,0,.02,.05,.035,1),
  C(0,1.4,-.02,0,1.2,-.03,.075,.088),C(0,1.27,-.04,.3,1.12,-.02,.055,.07,1),
  E(0,.9,0,.275,.33,.175),E(.12,.9,.13,.09,.085,.07,1),E(0,.5,0,.215,.3,.14),E(0,.02,-.01,.275,.32,.17),E(.12,-.1,-.12,.125,.14,.1,1),
  E(.36,1.09,-.01,.085,.1,.085,1),C(.36,1.08,-.01,.48,.52,-.02,.07,.052,1),C(.48,.52,-.02,.58,.02,.03,.055,.036,1),
  E(.605,-.08,.05,.03,.08,.05,1),C(.61,-.13,.05,.617,-.24,.06,.03,.02,1),C(.595,-.04,.085,.6,-.15,.115,.018,.013,1),
  C(.15,-.14,0,.16,-.92,.02,.15,.088,1),C(.16,-.92,.02,.16,-1.6,-.02,.085,.047,1),E(.165,-1.14,-.05,.07,.2,.075,1),E(.16,-.92,.06,.055,.06,.04,1),
  C(.16,-1.69,-.06,.185,-1.715,.2,.055,.036,1)],.06);
 mesh(mesh3(skin,[-.74,-1.8,-.32],[.74,1.84,.4],.021),shellMat);
 const U=new THREE.SphereGeometry(1,24,16),sph=r=>new THREE.SphereGeometry(r,20,14);
 const sorg=(f,b0,b1,h,sys)=>{const g=mesh3(f,b0,b1,h);g.computeBoundingBox();const c=g.boundingBox.getCenter(V(0,0,0));g.translate(-c.x,-c.y,-c.z);return org(g,sys,[c.x,c.y,c.z])};
 // cerveau avec circonvolutions
 {const b=sdf([E(.055,1.64,-.02,.07,.1,.14,1),E(0,1.53,-.1,.085,.045,.06),C(0,1.56,-.04,0,1.44,-.05,.025,.018)],.02);
  sorg((x,y,z)=>b(x,y,z)-.006*Math.sin(60*x+4*Math.sin(45*y))*Math.sin(55*z+4*Math.sin(50*x+30*y))+.014*Math.exp(-x*x/.00012)*(y>1.56?1:0),[-.15,1.42,-.19],[.15,1.76,.15],.0075,'cer')}
 // cœur, crosse de l'aorte, artères
 sorg(sdf([E(.045,.9,.07,.065,.08,.06),E(.078,.845,.085,.045,.06,.045),E(.02,.955,.06,.045,.04,.045),C(.035,.96,.06,.03,1.05,.04,.02,.02),C(.03,1.05,.04,0,1.06,-.03,.02,.02),C(0,1.06,-.03,0,.98,-.06,.02,.016),C(.05,.96,.09,0,1.02,.06,.018,.015)],.025),[-.06,.76,-.1],[.15,1.1,.16],.0065,'coe').userData.heart=true;
 tube([[0,.98,-.06],[0,.5,-.06],[0,.05,-.05],[.12,-.2,-.02],[.16,-.9,0],[.16,-1.5,-.02]],.011,'coe');tube([[0,.05,-.05],[-.12,-.2,-.02],[-.16,-.9,0],[-.16,-1.5,-.02]],.009,'coe');
 for(const sx of[-1,1]){tube([[sx*.02,1.06,0],[sx*.05,1.25,0],[sx*.06,1.45,.03]],.007,'coe');tube([[sx*.03,1.07,0],[sx*.3,1.1,0],[sx*.42,.8,0],[sx*.52,.3,.01],[sx*.58,.05,.03]],.007,'coe')}
 // poumons, trachée, bronches
 {const l=sdf([E(.115,.95,0,.09,.2,.11,1),E(.1,1.1,0,.05,.07,.06,1)],.04);
  sorg((x,y,z)=>{const dx=x-.05,dy=y-.88,dz=z-.07;return Math.max(l(x,y,z),.105-Math.sqrt(dx*dx+dy*dy+dz*dz),.74-y-.04*Math.exp(-((Math.abs(x)-.11)*(Math.abs(x)-.11))/.01))},[-.23,.7,-.14],[.23,1.2,.14],.0095,'res')}
 tube([[0,1.34,.02],[0,1.08,.02]],.018,'res');for(const sx of[-1,1])tube([[0,1.08,.02],[sx*.08,1.0,.02]],.012,'res');
 // foie, estomac, intestins
 sorg(sdf([E(-.09,.68,.03,.1,.07,.09),E(.02,.7,.05,.08,.04,.05)],.04),[-.22,.58,-.09],[.12,.78,.14],.008,'met');
 sorg(sdf([C(.09,.71,.04,.12,.62,.05,.045,.05),C(.12,.62,.05,.04,.56,.07,.05,.028)],.03),[-.02,.48,-.03],[.2,.78,.14],.008,'int');
 const coil=[];for(let i=0;i<6;i++){const y=.4-i*.06,s=i%2?1:-1;coil.push([-.11*s,y,.06],[0,y-.012,.085],[.11*s,y-.024,.06])}
 tube(coil,.02,'int');
 tube([[-.16,.08,.04],[-.165,.42,.04],[0,.46,.07],[.165,.42,.04],[.16,.08,.04],[.06,-.02,.02]],.028,'int');
 // squelette
 for(let i=0;i<7;i++){const y=.72+i*.066,r=.16+Math.sin((i+1)/8*Math.PI)*.06;for(const sx of[-1,1]){const pts=[];for(let j=0;j<=8;j++){const th=j/8*(Math.PI-.5);pts.push([sx*r*Math.sin(th),y-Math.sin(th)*.045,-r*.62*Math.cos(th)])}tube(pts,.007,'os')}}
 const vb=new THREE.BoxGeometry(.05,.04,.045);for(let i=0;i<24;i++)org(vb,'os',[0,1.37-i*.062,-.078]);
 tube([[0,1.2,.07],[0,1.0,.115],[0,.8,.12]],.012,'os');
 tube([[-.2,-.02,0],[-.1,-.18,.06],[0,-.21,.07],[.1,-.18,.06],[.2,-.02,0],[0,-.08,-.08],[-.2,-.02,0]],.014,'os');
 for(const sx of[-1,1]){tube([[sx*.14,-.14,0],[sx*.16,-.9,.02]],.018,'os');tube([[sx*.16,-.94,.02],[sx*.16,-1.6,-.02]],.014,'os');tube([[sx*.36,1.08,-.01],[sx*.478,.54,-.02]],.014,'os');tube([[sx*.483,.5,-.02],[sx*.578,.05,.03]],.011,'os');tube([[sx*.03,1.17,.06],[sx*.33,1.13,0]],.009,'os')}
 // muscles en fuseau
 for(const sx of[-1,1]){org(U,'mus',[sx*.155,-.5,.045],[.08,.34,.085],sx*-.02);org(U,'mus',[sx*.165,-1.15,-.055],[.05,.2,.055]);org(U,'mus',[sx*.42,.8,-.005],[.042,.21,.046],sx*.2);org(U,'mus',[sx*.53,.28,.01],[.034,.2,.036],sx*.2);org(U,'mus',[sx*.365,1.08,-.01],[.07,.085,.07]);org(U,'mus',[sx*.125,1.0,.125],[.11,.075,.03])}
 org(U,'mus',[0,.4,.115],[.1,.2,.025]);
 // ganglions, rate, thymus
 for(const p of[[.06,1.26,.04],[-.06,1.26,.04],[.29,1.02,0],[-.29,1.02,0],[.12,-.16,.06],[-.12,-.16,.06]])org(sph(.02),'imm',p);
 org(sph(.045),'imm',[.14,.64,-.05],[.8,1.3,.7]);org(sph(.035),'imm',[0,1.08,.09],[1.2,.9,.6]);
 // moelle et nerfs
 tube([[0,1.44,-.06],[0,1.2,-.078],[0,.6,-.078],[0,0,-.078],[0,-.1,-.07]],.012,'ner');
 for(const sx of[-1,1]){tube([[0,1.14,-.075],[sx*.3,1.08,-.03],[sx*.45,.7,-.02],[sx*.57,.1,.02]],.005,'ner');tube([[0,-.08,-.07],[sx*.12,-.3,-.04],[sx*.16,-.9,-.02],[sx*.16,-1.55,-.03]],.005,'ner')}
 // glandes : thyroïde, surrénales, épiphyse
 for(const sx of[-1,1])org(sph(.022),'hor',[sx*.032,1.3,.05],[1,1.4,.8]);
 for(const sx of[-1,1])org(sph(.024),'hor',[sx*.09,.52,-.07],[1.2,.7,.8]);
 org(sph(.016),'hor',[0,1.6,-.03]);
 // socle et particules
 const ringM=o=>new THREE.MeshBasicMaterial({color:'#59d8ff',transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 const plat=new THREE.Group();plat.position.y=-1.76;scene.add(plat);
 [[.42,.45,.55],[.6,.62,.35],[.78,.79,.22],[.95,.96,.14]].forEach(([a,b,o])=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,96),ringM(o));m.rotation.x=-Math.PI/2;plat.add(m)});
 const disc=new THREE.Mesh(new THREE.CircleGeometry(.42,64),ringM(.08));disc.rotation.x=-Math.PI/2;plat.add(disc);
 const arc=new THREE.Mesh(new THREE.RingGeometry(.68,.72,64,1,0,Math.PI*.6),ringM(.6));arc.rotation.x=-Math.PI/2;plat.add(arc);plat.userData.arc=arc;
 const pg=new THREE.BufferGeometry(),N=140,pa=new Float32Array(N*3);for(let i=0;i<N;i++){const a=Math.random()*6.28,r=.3+Math.random()*1.1;pa[i*3]=Math.cos(a)*r;pa[i*3+1]=-1.8+Math.random()*3.8;pa[i*3+2]=Math.sin(a)*r}
 pg.setAttribute('position',new THREE.BufferAttribute(pa,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:'#59d8ff',size:.016,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(pts);
 for(const k in ANCH)anchors[k]=V(...ANCH[k]);
 scene.userData={plat,pts};
 // interaction
 let drag=null,rotY=-.25,vel=0;
 cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,r:rotY,moved:false};cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'});
 cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>5)drag.moved=true;if(drag.moved){rotY=drag.r+dx*.008;e.preventDefault()}});
 cv.addEventListener('pointerup',e=>{if(drag&&!drag.moved)pick(e);drag=null;cv.style.cursor='grab'});
 cv.addEventListener('pointercancel',()=>{drag=null});
 const ray=new THREE.Raycaster(),mv=new THREE.Vector2();
 function pick(e){const r=cv.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mv,cam);const h=ray.intersectObjects(organs)[0];if(BIL.on){bilPick(h?h.object.userData.sys:null);return}if(h)select({t:'s',id:h.object.userData.sys})}
 const resize=()=>{const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);const side=matchMedia('(min-width:760px)').matches,rw=side&&!BIL.on?$('rail').offsetWidth+14:0,fw=w-rw;cam.aspect=w/h;const half=Math.tan(16*Math.PI/180),z=Math.max(7,1.55/((side&&!BIL.on?.62:.8)*fw/h)/2/half);camZ=z;if(!BIL.on){cam.position.set(0,.05,z);camLy=.02;cam.lookAt(0,.02,0)}cam.updateProjectionMatrix();scene.position.x=(rw/2)/(h/(2*z*half))};
 const ro=new ResizeObserver(resize);ro.observe(cv);resize();holoResize=resize;
 const tmp=new THREE.Vector3();
 function frame(now){const t=(now-t0)/1000;
  const foc=BIL.on&&BIL.focus&&anchors[BIL.focus]?BIL.focus:null,k=reduce?1:.09;
  if(foc){const tg=Math.round(rotY/6.2832)*6.2832;if(!drag)rotY+=(tg-rotY)*k}else if(!drag&&!reduce)rotY+=.0025;root.rotation.y=rotY;
  // Vue Bilan : la caméra s'approche de l'organe visé, puis revient au corps entier.
  if(BIL.on||Math.abs(cam.position.z-camZ)>.01){let tx=0,ty=.05,tz=camZ,ly=.02;
   if(foc){tmp.copy(anchors[foc]);root.updateMatrixWorld();root.localToWorld(tmp);tx=tmp.x;ty=tmp.y;ly=tmp.y;tz=Math.min(camZ,2.9)}
   cam.position.x+=(tx-cam.position.x)*k;cam.position.y+=(ty-cam.position.y)*k;cam.position.z+=(tz-cam.position.z)*k;camLy+=(ly-camLy)*k;cam.lookAt(cam.position.x,camLy,0)}
  shellMat.uniforms.uT.value=t;
  if(!reduce){const d=DAYS[state.cur],bpm=((d&&d.sleep&&d.sleep.rhr)||58)/60,p=1+.05*Math.pow(Math.max(0,Math.sin(t*bpm*Math.PI*2)),6);organs.forEach(o=>{if(o.userData.heart)o.scale.setScalar(p)});plat.userData.arc.rotation.z=t*.4;pts.rotation.y=t*.03}
  R.render(scene,cam);if(BIL.on){if(ov.innerHTML)ov.innerHTML='';bilDraw(tmp)}else drawLines(tmp);requestAnimationFrame(frame)}
 requestAnimationFrame(frame);
}
function proj(id,tmp){tmp.copy(anchors[id]);root.localToWorld(tmp);tmp.project(cam);return[(tmp.x+1)/2*cv.clientWidth,(1-tmp.y)/2*cv.clientHeight]}
let labPool=[],labSide={};
/* Repères d'organes : un point d'ancrage sur l'organe, un filet d'1 px coudé, une étiquette dans la marge.
   Les étiquettes se rangent en colonne de chaque côté du corps et ne se chevauchent jamais. */
labs.addEventListener('click',e=>{const b=e.target.closest('.lab');if(b&&b.dataset.lsys)focusCard(b.dataset.lsys)});
function drawLines(tmp){
 const side=matchMedia('(min-width:760px)').matches,W=cv.clientWidth,H=cv.clientHeight,items=new Map();
 if(sel.t==='a'){const a=A.find(x=>x.id===sel.id);if(a)a.im.forEach(i=>{if(!items.has(i.sys))items.set(i.sys,{st:stOf(i.v),sub:(i.v>0?T('Favorable','Beneficial'):i.v<0?T('Défavorable','Adverse'):T('Neutre','Neutral'))+' · '+(i.kind==='Attendu'?T('attendu','expected'):T('mesuré','measured'))})})}
 else if(ST[sel.id]){let n=0;A.forEach(a=>a.im.forEach(i=>{if(i.sys===sel.id)n++}));items.set(sel.id,{st:ST[sel.id].st,sub:STL[ST[sel.id].st]+' · '+n+' '+(n>1?'actions':'action')})}
 root.getWorldPosition(tmp);const half=Math.tan(16*Math.PI/180),ppu=H/(2*cam.position.z*half);tmp.project(cam);
 const cx=(tmp.x+1)/2*W,reach=(side?.5:.4)*ppu,rail=side?$('rail').getBoundingClientRect().right-stage.getBoundingClientRect().left+16:8;
 const pts=[...items].map(([id,m])=>{const[x,y]=proj(id,tmp);return{id,x,y,...m}});
 // Côté : celui où se trouve l'organe ; au centre, on équilibre les deux colonnes.
 const cols={l:[],r:[]},key=sel.t+sel.id,fresh=labSide.key!==key;if(fresh)labSide={key};
 // Une étiquette garde son côté pendant que le corps tourne ; elle n'en change que si l'organe passe franchement de l'autre côté.
 pts.sort((a,b)=>Math.abs(b.x-cx)-Math.abs(a.x-cx)).forEach(p=>{const d=p.x-cx,was=labSide[p.id];let k=was;
  if(!was)k=Math.abs(d)>10?(d>0?'r':'l'):(cols.r.length<=cols.l.length?'r':'l');else if(was==='r'&&d<-30)k='l';else if(was==='l'&&d>30)k='r';
  labSide[p.id]=k;cols[k].push(p)});
 // À la première pose, on rééquilibre : une colonne ne porte pas deux étiquettes de plus que l'autre.
 if(fresh)for(;;){const big=cols.l.length>cols.r.length?'l':'r',sm=big==='l'?'r':'l';if(cols[big].length-cols[sm].length<2)break;
  const m=cols[big].reduce((a,b)=>Math.abs(b.x-cx)<Math.abs(a.x-cx)?b:a);cols[big].splice(cols[big].indexOf(m),1);cols[sm].push(m);labSide[m.id]=sm}
 for(const k of['l','r'])cols[k].forEach(p=>p.k=k);
 const all=[...cols.l,...cols.r];
 while(labPool.length<all.length){const e=document.createElement('button');e.type='button';e.className='lab';e.innerHTML='<b></b><span></span>';labs.appendChild(e);labPool.push(e)}
 // Texte d'abord, puis hauteur réelle de chaque étiquette (mesurée seulement quand son texte ou la largeur change).
 labPool.forEach((e,j)=>{if(j>=all.length){e.style.display='none';return}const p=all[j],[b,sp]=e.children,cls='lab '+p.st+' '+p.k;let ch=e.style.display==='none'||e._w!==W;
  e.style.display='';if(e.className!==cls)e.className=cls;e.dataset.lsys=p.id;if(b.textContent!==SN[p.id]){b.textContent=SN[p.id];ch=true}if(sp.textContent!==p.sub){sp.textContent=p.sub;ch=true}
  if(ch||!e._h){e._h=e.offsetHeight;e._w=W}p.h=e._h;p.el=e});
 let h='';const sp=6,top=side?122:24,bot=H-(side?40:(H-($('tl').getBoundingClientRect().top-stage.getBoundingClientRect().top))+12);
 for(const k of['l','r']){const c=cols[k].sort((a,b)=>a.y-b.y);
  // Les étiquettes s'empilent sans jamais se toucher : l'écart tient compte de la hauteur de chacune.
  c.forEach((p,j)=>{p.ly=Math.max(p.y-(side?18:26),top+p.h/2,j?c[j-1].ly+(c[j-1].h+p.h)/2+sp:-1e9)});
  for(let j=c.length-1;j>=0;j--){const lim=j===c.length-1?bot-c[j].h/2:c[j+1].ly-(c[j+1].h+c[j].h)/2-sp;if(c[j].ly>lim)c[j].ly=lim}
  const edge=k==='r'?Math.min(W-8-(side?150:118),cx+reach):Math.max(rail+(side?150:118),cx-reach);
  c.forEach(p=>{p.lx=edge;const col=COL[p.st],ex=k==='r'?Math.min(edge-14,Math.max(p.x+10,edge-34)):Math.max(edge+14,Math.min(p.x-10,edge+34));
   p.el.style.left=edge+'px';p.el.style.top=p.ly+'px';
   h+=`<path d="M${p.x.toFixed(1)},${p.y.toFixed(1)} L${ex.toFixed(1)},${p.ly.toFixed(1)} L${edge.toFixed(1)},${p.ly.toFixed(1)}" fill="none" stroke="${col}" stroke-width="1" stroke-linejoin="round" opacity=".7" vector-effect="non-scaling-stroke"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6.5" fill="${col}" opacity=".16"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.5" fill="${col}"/>`})}
 ov.innerHTML=h}


/* ---------- thème « Verre » : verdict, bento, couleurs ---------- */
function refreshCol(){const cs=getComputedStyle(document.body);for(const k of['pos','neu','mix','neg']){const v=cs.getPropertyValue('--'+k).trim();if(v)COL[k]=v}
 if(typeof shellMat!=='undefined'&&shellMat){const v=cs.getPropertyValue('--shell').trim();if(v)shellMat.uniforms.uC.value.set(v)}}
const ring=(v,max)=>{const r=52,c=2*Math.PI*r,p=v==null?0:Math.max(0,Math.min(1,v/max));return `<svg viewBox="0 0 120 120" class="ring" aria-hidden="true"><circle cx="60" cy="60" r="${r}" class="trk"/>${v==null?'':`<circle cx="60" cy="60" r="${r}" class="val" stroke-dasharray="${c*p} ${c}" transform="rotate(-90 60 60)"/>`}</svg>`};
function lineSvg(vals,lo,hi,target){const W=240,H=64,n=vals.length,X=i=>4+i/(Math.max(1,n-1))*(W-8),Y=v=>H-4-(v-lo)/(hi-lo||1)*(H-8),pts=vals.map((v,i)=>v==null?null:[X(i),Y(v)]).filter(Boolean);
 if(!pts.length)return'';const last=pts[pts.length-1];
 return `<svg viewBox="0 0 ${W} ${H}" class="ln2" preserveAspectRatio="none" aria-hidden="true">${target!=null?`<line x1="0" x2="${W}" y1="${Y(target)}" y2="${Y(target)}" class="tg"/>`:''}<polyline points="${pts.map(p=>p.join(',')).join(' ')}"/><circle cx="${last[0]}" cy="${last[1]}" r="3.5"/></svg>`}
function renderVerdict(){
 const p=plan('today'),S=p.S,d=DAYS[state.cur],pc=P_();
 const head={build:T('Prête pour une charge élevée.','Ready for a hard day.'),keep:T('Journée de maintien.','A maintenance day.'),rest:T('Priorité à la récupération.','Recovery comes first.')}[p.V[0]==='pos'?'build':p.V[0]==='neg'?'rest':'keep'];
 const second=d.readiness!=null?T(`Readiness ${d.readiness}.`,`Readiness is ${d.readiness}.`):S.hasHrv?`HRV ${fr(S.hrv3)} ms.`:'';
 $('verdict').innerHTML=`<span>${esc(head)}</span> <span class="v2">${esc(second)}</span>`;
 const bits=[];
 if(S.hasHrv)bits.push(T(`HRV ${fr(S.hrv3)} ms, ${S.hrvD>=0?'+':''}${fr(S.hrvD)}${pc} vs ta base`,`HRV ${fr(S.hrv3)} ms, ${S.hrvD>=0?'+':''}${fr(S.hrvD)}${pc} vs your baseline`));
 if(d.sleep)bits.push(T(`${hdur(d.sleep.dur)} de sommeil`,`${hdur(d.sleep.dur)} sleep`)+(S.debt>1?T(`, dette ${hdur(S.debt)}`,`, ${hdur(S.debt)} debt`):''));
 bits.push(T(`charge ${S.acwr>1.3?'en hausse':S.acwr<.8?'en baisse':'stable'}`,`load ${S.acwr>1.3?'rising':S.acwr<.8?'falling':'steady'}`));
 const dd=fromKey(state.cur);bits.push(LG==='en'?`${WD[dd.getDay()]} ${dd.getDate()} ${MO[dd.getMonth()]}`:`${WD[dd.getDay()]} ${dd.getDate()} ${MO[dd.getMonth()]}`);
 $('vsub').textContent=bits.join(' · ')}
function renderBento(){
 const d=DAYS[state.cur],S=plan('today').S,pc=P_(),k=state.cur;
 // readiness
 const rs=d.readiness,rows=[[T('HRV','HRV'),S.hasHrv?`${fr(S.hrv3)} ms`:'—',S.hasHrv?`${S.hrvD>=0?'+':''}${fr(S.hrvD)}${pc}`:'',S.hrvD<-5?'neg':''],[T('FC de repos','Resting HR'),d.sleep&&d.sleep.rhr!=null?`${d.sleep.rhr} bpm`:'—',S.rhrD?`${S.rhrD>=0?'+':''}${fr(S.rhrD,1)}`:'',S.rhrD>3?'neg':''],[T('Sommeil','Sleep'),d.sleep?hdur(d.sleep.dur):'—',S.debt>1?T(`dette ${hdur(S.debt)}`,`debt ${hdur(S.debt)}`):'',S.debt>4?'neg':''],[T('Température','Temperature'),d.sleep?`${d.sleep.temp>=0?'+':''}${fr(d.sleep.temp,2)} °C`:'—','',d.sleep&&Math.abs(d.sleep.temp)>.4?'neg':'']];
 const rdy=`<article class="bc bc-r"><header><h3>Readiness</h3><span class="pill">${rs==null?T('en attente','pending'):rs>=85?T('Optimale','Optimal'):rs>=70?T('Bonne','Good'):rs>=60?T('Correcte','Fair'):T('Basse','Low')}</span></header><div class="rw">${ring(rs,100)}<div class="rv"><b>${rs??'—'}</b><small>${T('sur 100','of 100')}</small></div></div><p class="cap">${T('Score Oura du matin : sommeil, HRV, FC de repos et température comparés à ta base.','Oura’s morning score: sleep, HRV, resting HR and temperature against your baseline.')}</p><dl class="rows">${rows.map(r=>`<div class="${r[3]}"><dt>${r[0]}</dt><dd><b>${r[1]}</b>${r[2]?` <em>${r[2]}</em>`:''}</dd></div>`).join('')}</dl></article>`;
 // charge 7 j
 const days7=[...Array(7)].map((_,i)=>DAYS[key(addD(fromKey(k),i-6))]),au=x=>x?x.sessions.reduce((s,y)=>s+sesLoad(y),0):0,aus=days7.map(au),mxa=Math.max(1,...aus),mins7=days7.reduce((s,x)=>s+(x?x.sessions.reduce((a,y)=>a+y.min,0):0),0);
 const load=`<article class="bc"><header><h3>${T('Charge 7 jours','7-day load')}</h3><span class="pill">${S.acwr>1.3?T('En hausse','Rising'):S.acwr<.8?T('En baisse','Falling'):T('Stable','Steady')}</span></header><div class="bn"><b>${fr(mins7/60,1)}</b><span>h</span></div><p class="cap">${T(`ratio aigu/chronique ${fr(S.acwr,2)}`,`acute/chronic ratio ${fr(S.acwr,2)}`)}</p><div class="bars">${days7.map((x,i)=>`<div><i style="height:${Math.max(4,aus[i]/mxa*100)}%" class="${aus[i]?'':'z'}"></i><small>${x?WD[fromKey(x.date).getDay()].slice(0,1).toUpperCase():''}</small></div>`).join('')}</div></article>`;
 // temps par zone cardiaque, 7 jours : toutes les activités avec fréquence cardiaque, sauna exclu
 const zt=[0,0,0,0,0];days7.forEach(x=>{if(x)(x.zoneActs||x.sessions.filter(y=>y.zones)).forEach(y=>y.zones.forEach((m,i)=>{zt[i]+=m}))});
 const zr=zt.map(m=>Math.round(m)),zsum=zr.reduce((a,b)=>a+b,0),zmx=Math.max(1,...zr),zd=m=>m<60?`${m} min`:LG==='en'?`${Math.floor(m/60)}h ${pad(m%60)}`:`${Math.floor(m/60)} h ${pad(m%60)}`,zn=[T('Très léger','Very light'),T('Léger','Light'),T('Modéré','Moderate'),T('Soutenu','Hard'),T('Maximal','Maximum')];
 const zones=`<article class="bc bc-z"><header><h3>${T('Zones cardio 7 jours','Heart-rate zones, 7 days')}</h3><span class="pill">${zsum?zd(zsum):T('aucune','none')}</span></header>${zsum?`<ul class="zn">${[4,3,2,1,0].map(i=>`<li><b>Z${i+1}</b><span>${zn[i]}</span><div><i style="width:${zr[i]?Math.max(3,zr[i]/zmx*100):0}%;opacity:${.45+i*.13}"></i></div><output>${zd(zr[i])}</output></li>`).join('')}</ul>`:`<p class="cap">${T('Aucune activité avec fréquence cardiaque sur ces 7 jours.','No activity with heart rate over these 7 days.')}</p>`}</article>`;
 // sommeil 7 nuits
 const sl=days7.map(x=>x&&x.sleep?x.sleep.dur:null),sv=sl.filter(x=>x!=null),avg=sv.length?sv.reduce((a,b)=>a+b,0)/sv.length:null;
 const sleep=`<article class="bc"><header><h3>${T('Sommeil 7 nuits','Sleep, 7 nights')}</h3><span class="pill">${T('cible 7 h 30','target 7h 30')}</span></header><div class="bn"><b>${avg!=null?hdur(avg):'—'}</b><span>${T('moyenne','average')}</span></div><p class="cap">${S.debt>0.2?T(`dette ${hdur(S.debt)}`,`debt ${hdur(S.debt)}`):T('aucune dette','no debt')}</p>${lineSvg(sl,Math.min(6,...sv),Math.max(8,...sv),7.5)}</article>`;
 // VO2 max
 const vs=(vo2Series()||[]).filter(x=>x!=null);
 const vo2=`<article class="bc"><header><h3>VO2 max</h3><span class="pill">Oura</span></header><div class="bn"><b>${vs.length?fr(vs[vs.length-1],1):'—'}</b><span>ml/kg/min</span></div><p class="cap">${vs.length>1?`${vs[vs.length-1]-vs[0]>=0?'+':'−'}${fr(Math.abs(vs[vs.length-1]-vs[0]),1)} ${T('en 12 semaines','in 12 weeks')}`:T('en attente de données','waiting for data')}</p>${vs.length>1?lineSvg(vs,Math.min(...vs)-.3,Math.max(...vs)+.3,null):''}</article>`;
 // rythme du jour
 const R=plan(planMode).R.slice().sort((a,b)=>{const m=x=>{const t=/(\d\d):(\d\d)/.exec(x.slot);return t?(+t[1])*60+(+t[2]):1440};return m(a)-m(b)}),now=new Date(),nm=now.getHours()*60+now.getMinutes();
 let nextI=R.findIndex(r=>{const t=/(\d\d):(\d\d)/.exec(r.slot);return t&&(+t[1])*60+(+t[2])>=nm});
 const rhythm=`<article class="bc bc-w"><header><h3>${planMode==='today'?T('Rythme du jour','Today’s rhythm'):T('Rythme de demain','Tomorrow’s rhythm')}</h3><a class="pill" href="#plan">${T('Détails','Details')}</a></header><ol class="rh">${R.slice(0,6).map((r,i)=>`<li class="${i===nextI&&planMode==='today'&&state.cur===TK?'nx':''}"><time>${esc(r.slot)}</time><span>${esc(r.t)}</span></li>`).join('')}</ol></article>`;
 renderRecap();$('bento').innerHTML=rdy+goalsCard()+load+zones+sleep+vo2+rhythm}

/* ---------- saisies du jour ---------- */
function manualGroup(d){
 const st=(lab,sub,val,k)=>`<div class="row"><span></span><div><b>${lab}</b><span>${sub}</span></div><div class="stp"><button data-mm="${k}" aria-label="${T('Moins','Less')}">${ic('min')}</button><output>${val}</output><button data-mp="${k}" aria-label="${T('Plus','More')}">${ic('plus')}</button></div></div>`;
 const sa=d.sauna,co=d.cold;
 return `<div class="grp"><h3>${T('Saisies du jour','Today’s entries')}</h3>`+
  st('Sauna',sa&&sa.act?`${sa.min} min · ${hh(sa.time)} · ${sa.act}`:sa?T(`${sa.n} × ${sa.min} min à ${sa.temp} °C · ${hh(sa.time)}`,`${sa.n} × ${sa.min} min at ${sa.temp} °C · ${sa.time}`):T('séances de 15 min à 80 °C','15 min sessions at 80 °C'),sa?sa.n:0,'sauna')+
  st(T('Bain froid','Cold plunge'),co?T(`${co.min} min à ${co.temp} °C · ${hh(co.time)}`,`${co.min} min at ${co.temp} °C · ${co.time}`):T('minutes à 10 °C','minutes at 10 °C'),co?co.min:0,'cold')+
  st(T('Alcool','Alcohol'),T('verres','drinks'),d.alcohol||0,'alc')+'</div>'}
/* ---------- assiette Foodvisor ---------- */
function foodGroup(d){const f=d.food,row=(l,v,t,u)=>`<div class="fvm"><span>${l}</span><b>${fr(v)}</b><small>/ ${fr(t)} ${u}</small></div>`;
 return `<div class="grp fvg"><h3>${T('Assiette du jour','Today’s plate')}<span class="cfn">${f?(f.src==='capture'?T('capture Foodvisor','Foodvisor screenshot'):T('saisie','manual entry'))+(f.at?' · '+new Date(f.at).toTimeString().slice(0,5):''):''}</span></h3>`+
  (f?`<div class="fvms">${row(T('Calories','Calories'),f.kcal,FT.kcal,'kcal')+row(T('Protéines','Protein'),f.prot,FT.prot,'g')+row(T('Glucides','Carbs'),f.carbs,FT.carbs,'g')+row(T('Lipides','Fat'),f.fat,FT.fat,'g')+row(T('Fibres','Fibre'),f.fib,FT.fib,'g')}</div>`:`<p class="cfh" style="margin:0 0 10px">${T('Prends une capture de ton écran Journal dans Foodvisor (celui avec les quatre anneaux) et importe-la : les chiffres sont lus sur ton appareil, rien n’est envoyé.','Take a screenshot of your Foodvisor Journal screen (the one with the four rings) and import it: the numbers are read on your device, nothing is uploaded.')}</p>`)+
  `<div class="fva"><label class="cfa fvbtn">${ic('plus')}<span>${f?T('Nouvelle capture','New screenshot'):T('Importer une capture Foodvisor','Import a Foodvisor screenshot')}</span><input type="file" accept="image/*" data-fvfile hidden></label><button class="cfa" data-fvman>${f?T('Corriger','Edit'):T('Saisir à la main','Enter by hand')}</button></div></div>`}
const FVK=[['kcal','Calories','kcal'],['prot',['Protéines','Protein'],'g'],['carbs',['Glucides','Carbs'],'g'],['fat',['Lipides','Fat'],'g'],['fib',['Fibres','Fibre'],'g']];
let fvState=null;
function fvOpen(){const dl=$('fvDlg');if(!dl.open)dl.showModal();fvRender()}
function fvRender(){const s=fvState,el=$('fvBody');if(!s)return;
 if(s.reading){el.innerHTML=`<p class="fvp">${T('Lecture de la capture…','Reading the screenshot…')} ${s.pct||0} %</p><div class="fvbar"><i style="width:${s.pct||0}%"></i></div><p class="cfh">${T('L’image est lue sur ton appareil, elle n’est envoyée nulle part.','The image is read on your device and sent nowhere.')}</p>`;return}
 el.innerHTML=(s.note?`<p class="cfh fvnote">${esc(s.note)}</p>`:'')+`<label class="fvf"><span>${T('Jour','Day')}</span><input type="date" id="fvDate" value="${s.date}" max="${TK}" required></label>`+
  FVK.map(([k,l,u])=>`<label class="fvf"><span>${Array.isArray(l)?T(l[0],l[1]):l} <small>/ ${fr(FT[k])} ${u}</small></span><input id="fv_${k}" inputmode="decimal" value="${s.v[k]??''}" placeholder="0" required></label>`).join('')+
  `<p class="cfh">${T('Ces totaux font foi pour la journée, shake compris : note-le dans Foodvisor. Une nouvelle capture du même jour remplace la précédente.','These totals stand for the whole day, shake included: log it in Foodvisor. A new screenshot of the same day replaces the previous one.')}</p>`}
async function fvRead(file){fvState={reading:true,pct:0};fvOpen();
 try{const r=await FoodOCR.read(file,p=>{if(fvState&&fvState.reading){fvState.pct=p;fvRender()}});
  const miss=['prot','carbs','fat','fib'].filter(k=>r[k]==null),names={prot:T('protéines','protein'),carbs:T('glucides','carbs'),fat:T('lipides','fat'),fib:T('fibres','fibre')};
  const notes=[miss.length?T(`Non lu : ${miss.map(k=>names[k]).join(', ')}. Complète à la main.`,`Not read: ${miss.map(k=>names[k]).join(', ')}. Fill in by hand.`):'',r.kcalEstimated?T('Calories non lues : estimées à partir des macros.','Calories not read: estimated from the macros.'):''].filter(Boolean);
  fvState={src:'capture',date:r.day==='yesterday'?key(addD(fromKey(TK),-1)):state.cur>TK?TK:state.cur===TK||r.day==='today'?TK:state.cur,v:{kcal:r.kcal,prot:r.prot,carbs:r.carbs,fat:r.fat,fib:r.fib},note:notes.join(' ')||T('Vérifie les chiffres avant d’enregistrer.','Check the numbers before saving.')}}
 catch(e){fvState={src:'manuel',date:state.cur,v:{},note:T('Lecture de la capture impossible. Saisis les chiffres à la main.','Could not read the screenshot. Enter the numbers by hand.')}}
 fvRender()}
function fvManual(){const f=DAYS[state.cur].food;fvState={src:f?f.src:'manuel',date:state.cur,v:f?{kcal:f.kcal,prot:f.prot,carbs:f.carbs,fat:f.fat,fib:f.fib}:{},note:''};fvOpen()}
function fvSave(){if(!fvState||fvState.reading)return;const date=$('fvDate').value,v={};
 for(const [k] of FVK){const x=Number(String($('fv_'+k).value).replace(',','.'));if(!Number.isFinite(x)||x<0||x>(k==='kcal'?8000:800)){$('fv_'+k).focus();toast(T('Valeur à corriger.','Value to fix.'));return}v[k]=x}
 const d=DAYS[date];if(!d||date>TK){toast(T('Jour hors de l’historique.','Day outside the history.'));return}
 d.food={...v,src:fvState.src,at:new Date().toISOString()};
 if(MODE==='live')saveLive(d);else{state.edits[d.date]={...(state.edits[d.date]||{}),food:d.food};demoSave()}
 $('fvDlg').close();fvState=null;if(date!==state.cur)setDay(date);else renderAll();
 toast(T(`Assiette du ${fromKey(date).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})} enregistrée`,`Plate for ${fromKey(date).toLocaleDateString('en-GB',{day:'numeric',month:'long'})} saved`))}
document.addEventListener('change',e=>{const el=e.target;if(el.matches&&el.matches('[data-fvfile]')){const f=el.files&&el.files[0];el.value='';if(f)fvRead(f)}});
function manualEdit(k,up){edit(d=>{const now=nowHM();
 if(k==='sauna'){const s=d.sauna,n=s&&s.act&&up?Math.max(2,Math.min(8,Math.round(s.min/15))):Math.max(0,Math.min(8,(s?s.n:0)+(up?1:-1)));d.sauna=n?{n,min:15,temp:80,time:d.sauna?d.sauna.time:now}:null}
 else if(k==='cold'){const m=Math.max(0,Math.min(15,(d.cold?d.cold.min:0)+(up?1:-1)));d.cold=m?{min:m,temp:10,time:d.cold?d.cold.time:now}:null}
 else if(k==='alc')d.alcohol=Math.max(0,Math.min(20,(d.alcohol||0)+(up?1:-1)));})}

/* ---------- serveur : état, enregistrement, synchro ---------- */
let saving=Promise.resolve(),syncing=false;
function toast(msg){const t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>{t.hidden=true},4500)}
function saveLive(d){const p=changesOf(d);if(!Object.keys(p).length)return;
 const sent=Object.fromEntries(Object.entries(p).filter(([f])=>f!=='off').map(([f,v])=>[f,JSON.stringify(v)]));
 postLog(d.date,p,()=>{d.saved={...d.saved,...sent}})}
function postLog(day,patch,ok){const body=JSON.stringify({day,patch});
 saving=saving.then(()=>fetch('/api/log',{method:'POST',headers:{'Content-Type':'application/json'},body}).then(r=>{
  if(r.status===401)location.href='/login';
  else if(!r.ok)return r.json().then(j=>toast(T('Non enregistré : ','Not saved: ')+(j.error||r.status)));
  else if(ok)ok()}).catch(()=>toast(T('Hors ligne : la saisie n’est pas enregistrée.','Offline: this entry was not saved.'))))}
/* Mise à jour automatique : l'icône de l'écran d'accueil garde la page en mémoire. Au retour au premier plan,
   on compare l'identifiant du déploiement et on recharge si une nouvelle version est en ligne. */
let APPV=null;
const getV=()=>fetch('/api/version',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>j&&j.v).catch(()=>null);
getV().then(v=>{APPV=v});
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState!=='visible'||!APPV)return;
 const v=await getV();if(!v||v===APPV)return;
 const busy=($('fvDlg')&&$('fvDlg').open)||(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
 if(busy){APPV=v;toast(T('Nouvelle version disponible : elle s’affichera à la prochaine ouverture.','New version available: it will load next time you open the app.'));return}
 location.reload()});
async function fetchState(){
 try{const r=await fetch('/api/state',{cache:'no-store',credentials:'same-origin'});
  if(r.status===401){location.href='/login';return undefined}
  if(r.ok&&(r.headers.get('content-type')||'').includes('json'))return await r.json()}catch(e){}
 return null}
function useState(S){LIVE=S;
 if(S&&((S.days&&S.days.length)||S.sources.oura||S.sources.garmin)){MODE='live';loadLive(S)}else{MODE='demo';genDemo();applyDemoEdits()}
 if(!DAYS[state.cur])state.cur=TK}
let gtesting=false;
async function testGarmin(){if(gtesting)return;gtesting=true;renderSettings();
 try{const r=await fetch('/api/garmin/test',{method:'POST'});if(r.status===401){location.href='/login';return}
  const j=await r.json();toast(j.ok?T(`Garmin OK : ${j.activities} activités sur 30 jours, ${j.added} absentes d’Oura`,`Garmin OK: ${j.activities} activities in 30 days, ${j.added} not in Oura`):j.error);
  const S2=await fetchState();if(S2)useState(S2)}
 catch(e){toast(T('Test Garmin impossible pour l’instant.','Garmin test failed for now.'))}
 gtesting=false;renderAll()}
async function doSync(quiet){if(syncing)return;syncing=true;renderSettings();
 try{const r=await fetch('/api/sync',{method:'POST'});if(r.status===401){location.href='/login';return}
  const j=await r.json();if(j.state){useState(j.state);renderProg();renderAll()}
  if(!quiet)toast(j.ok?T('Synchronisé','Synced'):T('Synchro terminée sans nouvelles données : voir le journal.','Sync finished with no new data: see the log.'))}
 catch(e){if(!quiet)toast(T('Synchro impossible pour l’instant.','Sync failed for now.'))}
 syncing=false;renderSettings()}
function renderSettings(){const S=LIVE,box=$('conn');if(!box)return;
 $('demoNote').hidden=MODE==='live';
 if(!S){box.innerHTML=`<p class="note">${T('Aperçu hors ligne : la page n’est pas reliée au serveur de l’app, les données sont des exemples.','Offline preview: this page is not connected to the app server, data are examples.')}</p>`;return}
 const row=(name,ok,detail,action)=>`<div class="crow ${ok?'pos':'neu'}"><i class="node"></i><div><b>${name}</b><span>${detail}</span></div>${action||''}</div>`;
 const oura=S.sources.oura?row('Oura',true,T('Connecté · source principale','Connected · main source'),`<a class="btn ghost" href="/api/oura/connect">${T('Reconnecter','Reconnect')}</a>`)
  :row('Oura',false,S.sources.ouraReady?T('Pas encore connecté','Not connected yet'):T('Ajoute les variables OURA_* dans Vercel','Add the OURA_* variables in Vercel'),S.sources.ouraReady?`<a class="btn" href="/api/oura/connect">${T('Connecter','Connect')}</a>`:'');
 const G=S.garmin||{},gs=G.status,gd=G.keyDaysLeft;let gtxt,gok=S.sources.garmin;
 if(!S.sources.garmin)gtxt=T('Ajoute GARMIN_API_KEY dans Vercel','Add GARMIN_API_KEY in Vercel');
 else if(gs&&!gs.ok){gok=false;gtxt=esc(gs.error||T('Erreur','Error'))}
 else if(gs&&gs.ok){const ty=Object.entries(gs.types||{}).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,n])=>`${k.replace(/_/g,' ')} ${n}`).join(', ');
  gtxt=T(`Connecté · ${gs.activities} activité${gs.activities>1?'s':''} lue${gs.activities>1?'s':''}, ${gs.added} ajoutée${gs.added>1?'s':''} (absentes d’Oura)`,`Connected · ${gs.activities} activit${gs.activities===1?'y':'ies'} read, ${gs.added} added (not in Oura)`)+(ty?` · ${esc(ty)}`:'')}
 else gtxt=T('Clé configurée · lance un test','Key set · run a test');
 if(S.sources.garmin&&gd!=null)gtxt+=gd<=0?' · '+T('clé expirée : crée-en une nouvelle','key expired: create a new one'):gd<=10?' · '+T(`clé expire dans ${gd} j`,`key expires in ${gd} d`):'';
 const garmin=row('Garmin',gok&&!(gd!=null&&gd<=0),gtxt,S.sources.garmin?`<button class="btn ghost" id="gTest" ${gtesting?'disabled':''}>${gtesting?T('Test…','Testing…'):T('Tester','Test')}</button>`:'');
 const last=S.lastSync?new Date(S.lastSync).toLocaleString(LG==='en'?'en-GB':'fr-FR',{dateStyle:'medium',timeStyle:'short'}):T('jamais','never');
 box.innerHTML=oura+garmin+`<div class="sync"><span>${T('Dernière synchro','Last sync')} : <b>${esc(last)}</b>${MODE==='demo'?' · '+T('mode démo','demo mode'):''}${S.persistent?'':' · '+T('stockage non configuré, rien n’est conservé','storage not configured, nothing is kept')}</span><button class="btn" id="syncBtn" ${syncing?'disabled':''}>${syncing?T('Synchro…','Syncing…'):T('Synchroniser','Sync now')}</button></div>`
  +(S.syncLog&&S.syncLog.length?`<details><summary>${T('Journal de synchro','Sync log')}</summary><ul class="slog">${S.syncLog.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></details>`:'')
  +`<form method="post" action="/api/logout"><button class="btn ghost" type="submit">${T('Se déconnecter','Sign out')}</button></form>`}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='syncBtn')doSync(false);else if(b.id==='gTest')testGarmin();else if(b.dataset.mp)manualEdit(b.dataset.mp,true);else if(b.dataset.mm)manualEdit(b.dataset.mm,false)});

/* ---------- démarrage ---------- */
async function boot(){
 applyStatic();
 const S=await fetchState();if(S===undefined)return;
 useState(S);
 renderProg();
 try{initGL()}catch(err){$('hint').textContent=T('3D indisponible sur cet appareil.','3D unavailable on this device.');R=null}
 refreshCol();renderAll();
 const q=new URLSearchParams(location.search).get('oura');
 if(q){toast(q==='ok'?T('Oura connecté : première synchro faite.','Oura connected: first sync done.'):T('Connexion Oura annulée.','Oura connection cancelled.'));history.replaceState(null,'',location.pathname)}
 if(S&&(S.sources.oura||S.sources.garmin)&&(!S.lastSync||Date.now()-Date.parse(S.lastSync)>2*3600e3))doSync(true);
}
boot();
