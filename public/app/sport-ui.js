/* Activités : hologramme des muscles, calendrier, saisie d'une séance, résultat et conseil. Logique et lecture du texte : sport.js. */
'use strict';
const SP={view:'home',mode:'last',off:0,day:null,id:null,draft:null,lg:LG,busy:false,homeY:0};
const isSport=()=>document.documentElement.dataset.view==='sport';
const spDate=(k,o)=>fromKey(k).toLocaleDateString(LG==='en'?'en-GB':'fr-FR',o||{weekday:'long',day:'numeric',month:'long'});
const spWhen=k=>{const n=Math.round((TODAY-fromKey(k))/864e5);return n===0?T('aujourd’hui','today'):n===1?T('hier','yesterday'):n===-1?T('demain','tomorrow'):Math.abs(n)<7?spDate(k,{weekday:'long'}):T('le ','on ')+spDate(k,{day:'numeric',month:'long'})};
const lc=s=>s.charAt(0).toLowerCase()+s.slice(1);
const join2=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+T(' et ',' and ')+a[a.length-1];
const kgT=v=>fr(v,Number.isInteger(v)?0:1)+' kg';

/* ---------- hologramme des muscles : face et dos dans la même image ---------- */
const MUSG=()=>({abs:[...[.67,.545,.42].map(y=>E(.052,y,.15,.043,.056,.1,1)),E(.05,.22,.15,.045,.13,.11,1)],obl:[E(.185,.43,.05,.065,.2,.115,1)],hip:[C(.12,.06,.15,.155,-.2,.13,.036,.03,1)],
 pec:[C(.045,1.045,.13,.3,1.085,.05,.04,.03,1),C(.05,.985,.17,.29,1.05,.07,.042,.032,1),C(.06,.925,.17,.27,1.01,.09,.04,.03,1)],
 dela:[E(.365,1.08,.05,.08,.11,.055,1)],delr:[E(.365,1.08,-.075,.08,.1,.055,1)],bic:[C(.39,.93,.05,.455,.64,.04,.045,.036,1)],tri:[C(.395,.95,-.065,.465,.62,-.06,.05,.036,1)],avb:[C(.49,.46,0,.555,.16,.02,.06,.036,1)],
 quad:[C(.155,-.24,.14,.16,-.74,.11,.045,.035,1)],quad2:[C(.235,-.28,.06,.215,-.76,.06,.055,.038,1)],quad3:[C(.085,-.42,.09,.105,-.8,.09,.038,.042,1)],add:[C(.05,-.24,0,.085,-.6,.01,.04,.03,1)],
 isch:[C(.195,-.34,-.11,.205,-.84,-.06,.048,.032,1)],isch2:[C(.105,-.36,-.11,.115,-.84,-.06,.044,.032,1)],fes:[E(.125,-.09,-.17,.115,.125,.13,1)],fem:[E(.215,.1,-.07,.07,.085,.09,1)],
 mol:[E(.2,-1.1,-.09,.042,.17,.07,1)],mol2:[E(.13,-1.13,-.09,.04,.18,.07,1)],dor:[C(.235,.95,-.1,.08,.6,-.13,.085,.035,1)],tra:[C(.03,1.24,-.09,.27,1.14,-.05,.05,.035,1),E(.055,1.02,-.17,.05,.16,.09,1)],lom:[E(.05,.4,-.13,.04,.2,.08,1)]});
let M3=null;const mcv=document.createElement('canvas');mcv.className='sp-cv';mcv.setAttribute('role','img');
function m3Build(){if(M3!==null)return M3;if(!window.THREE)return M3=false;
 try{const R2=new THREE.WebGLRenderer({canvas:mcv,antialias:true,alpha:true});R2.setPixelRatio(Math.min(2,devicePixelRatio||1));R2.autoClear=false;R2.setClearColor(0,0); // fond transparent dès la première image
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,.4,.1,60),root=new THREE.Group();sc.add(root);
  const VS='varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}';
  const G=mesh3(SKIN,[-.74,-1.8,-.32],[.74,1.84,.4],.02);
  // Un corps invisible écrit la profondeur : les muscles du dos ne transparaissent pas de face.
  const dm=new THREE.Mesh(G,new THREE.MeshBasicMaterial({colorWrite:false}));dm.scale.set(.9,.995,.8);dm.renderOrder=0;root.add(dm);
  const sm=new THREE.Mesh(G,new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.0);gl_FragColor=vec4(vec3(.35,.85,1.0)*(0.45+f),f*.7+.05);}',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sm.renderOrder=2;root.add(sm);
  const FS='uniform vec3 uC;uniform float uA;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){float d=abs(dot(normalize(vN),normalize(vV)));float f=pow(1.0-d,1.5);float st=.9+.1*sin(vP.x*190.0+vP.y*26.0);gl_FragColor=vec4(uC*(0.72+.28*d+f*.9)*st,(0.72+f*.28)*uA);}';
  const mats={},mg=MUSG();
  for(const k in mg){const pr=mg[k],lo=[9,9,9],hi=[-9,-9,-9];
   for(const q of pr){const r=q[0]===0?[q[4],q[5],q[6]]:Array(3).fill(Math.max(q[7],q[8]));for(const c of q[0]===0?[[q[1],q[2],q[3]]]:[[q[1],q[2],q[3]],[q[4],q[5],q[6]]])for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],c[i]-r[i]-.02);hi[i]=Math.max(hi[i],c[i]+r[i]+.02)}}
   const f=sdf(pr,.012),g=mesh3((x,y,z)=>{const a=f(x,y,z);if(a>.03)return a;const s=SKIN(x,y,z);return Math.max(a,s+.006,-s-.07)},[Math.max(.004,lo[0]),lo[1],lo[2]],hi,.0085),id=k.replace(/\d/,'');
   const m=mats[id]||(mats[id]=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uC:{value:new THREE.Color('#5fb4d8')},uA:{value:.16}},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false}));
   for(const s of[1,-1]){const o=new THREE.Mesh(g,m);o.scale.x=s;o.renderOrder=1;root.add(o)}}
  M3={R2,sc,cam,root,mats,lv:{},ang:-.3,drag:null,on:false,seen:true,t0:performance.now(),w:0,h:0,red:new THREE.Color('#ff2f45'),blue:new THREE.Color('#5fb4d8'),shots:new Map()};
  mcv.addEventListener('pointerdown',e=>{M3.drag={x:e.clientX,a:M3.ang};mcv.setPointerCapture(e.pointerId)});
  mcv.addEventListener('pointermove',e=>{if(M3.drag){M3.ang=M3.drag.a+(e.clientX-M3.drag.x)*.01;m3Kick()}});
  for(const n of['pointerup','pointercancel'])mcv.addEventListener(n,()=>{if(M3.drag){M3.drag=null;M3.free=M3.ang}});
  new ResizeObserver(m3Size).observe(mcv);
  new IntersectionObserver(es=>{M3.seen=es[es.length-1].isIntersecting;m3Kick()}).observe(mcv);
  return M3}catch(e){return M3=false}}
const m3Cam=(c,a)=>{c.aspect=a;c.position.set(0,.02,Math.max(7.95,.7/a/Math.tan(13*Math.PI/180)));c.lookAt(0,.02,0);c.updateProjectionMatrix()};
function m3Size(){if(!M3)return;const w=mcv.clientWidth,h=mcv.clientHeight;if(!w||!h)return;M3.w=w;M3.h=h;M3.R2.setSize(w,h,false);m3Cam(M3.cam,w/2/h);m3Kick()}
/** Une image. Renvoie vrai tant que les couleurs n'ont pas fini de changer. */
function m3Draw(now){let busy=false;for(const k in M3.mats){const u=M3.mats[k].uniforms,l=M3.lv[k]||0,a=l===2?1:l===1?.5:.16,c=l?M3.red:M3.blue,s=reduce?1:.1;
  if(Math.abs(u.uA.value-a)>.004||Math.abs(u.uC.value.r-c.r)>.01){busy=true;u.uA.value+=(a-u.uA.value)*s;u.uC.value.lerp(c,s)}}
 const{R2,sc,cam,root,w,h}=M3;if(!M3.drag&&!reduce)M3.ang=(M3.free||0)+Math.sin((now-M3.t0)/1000*.45)*.32;
 R2.setScissorTest(true);R2.setScissor(0,0,w,h);R2.setViewport(0,0,w,h);R2.clear();
 for(const i of[0,1]){R2.setViewport(i*w/2,0,w/2,h);R2.setScissor(i*w/2,0,w/2,h);root.rotation.y=M3.ang+i*Math.PI;R2.render(sc,cam)}return busy}
function m3Kick(){if(!M3||M3.on||!M3.w)return;M3.on=true;const f=now=>{if(!isSport()||!mcv.isConnected||!M3.seen){M3.on=false;return}const b=m3Draw(now);if(reduce&&!b&&!M3.drag){M3.on=false;return}requestAnimationFrame(f)};requestAnimationFrame(f)}
/** Petite image fixe du buste, pour les cartes. */
function m3Shot(lv){const k=JSON.stringify(lv);if(M3.shots.has(k))return M3.shots.get(k);const W=216,H=396,rt=new THREE.WebGLRenderTarget(W,H),c=new THREE.PerspectiveCamera(26,W/H,.1,60),px=new Uint8Array(W*H*4),{R2,sc,root,mats}=M3,keep={};
 c.position.set(0,.33,4.9);c.lookAt(0,.33,0);
 for(const m in mats){const u=mats[m].uniforms,l=lv[m]||0;keep[m]=[u.uA.value,u.uC.value.clone()];u.uA.value=l===2?1:l===1?.5:.16;u.uC.value.copy(l?M3.red:M3.blue)}
 const back=topMus(lv).slice(0,2).every(m=>['fes','isch','dor','tra','lom','delr','tri','mol','fem'].includes(m))&&Object.keys(lv).length>0,ry=root.rotation.y;if(back&&(lv.isch||lv.fes||lv.mol)){c.position.y=-.1;c.lookAt(0,-.1,0)}
 root.rotation.y=(back?Math.PI:0)-.3;R2.setRenderTarget(rt);R2.setScissorTest(false);R2.setClearColor('#071019',1);R2.clear();R2.render(sc,c);R2.readRenderTargetPixels(rt,0,0,W,H,px);R2.setRenderTarget(null);R2.setClearColor(0,0);root.rotation.y=ry;rt.dispose();
 for(const m in mats){mats[m].uniforms.uA.value=keep[m][0];mats[m].uniforms.uC.value.copy(keep[m][1])}
 const cv2=document.createElement('canvas');cv2.width=W;cv2.height=H;const x=cv2.getContext('2d'),im=x.createImageData(W,H);for(let y=0;y<H;y++)im.data.set(px.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);
 const url=cv2.toDataURL('image/png');M3.shots.set(k,url);return url}
/** Pose l'hologramme dans la vue affichée ; la première fois, le corps est calculé juste après l'affichage de la page. */
function m3Attach(lv,label){const box=document.querySelector('#sport .sp-holo');const go=()=>{const ok=m3Build();document.querySelectorAll('#sport .sp-mini').forEach(el=>{if(!ok){el.remove();return}if(!el.firstChild){const i=new Image();i.alt='';i.src=m3Shot(JSON.parse(el.dataset.lv));el.appendChild(i)}});
  if(!box||!box.isConnected)return;if(!ok){box.innerHTML=`<p class="sp-no">${esc(label)}</p>`;return}M3.lv=lv;mcv.setAttribute('aria-label',label);if(mcv.parentNode!==box)box.replaceChildren(mcv);m3Size();m3Kick()};
 if(M3===null)setTimeout(go,30);else go()}
const musLabel=lv=>{const a=topMus(lv),p=a.filter(k=>lv[k]===2).map(mN),s=a.filter(k=>lv[k]===1).map(mN);return p.length||s.length?[p.length?T('Muscles principaux : ','Main muscles: ')+p.join(', '):'',s.length?T('secondaires : ','secondary: ')+s.join(', '):''].filter(Boolean).join(' ; '):T('Aucun muscle visé pour l’instant','No targeted muscles yet')};

/* ---------- accueil ---------- */
const COLS={glutes:'#c3b0ff',abs:'#dff6ff',legs:'#ffb9d6',upper:'#8fb4e8',full:'#f3c66d',strength:'#dff6ff',run:'#62d6ff',cardio:'#7fd8d0',hyrox:'#8fe3b0',hiit:'#ffd08a',mobility:'#c8d3dc'};
const spCol=s=>COLS[s.zones[0]]||COLS[s.type]||'#b9c8d6';
function allEntries(){const ks=new Set(SPORT.sessions.map(s=>s.day));for(const k in DAYS)if(DAYS[k].todo&&DAYS[k].todo.length||heatOf(k))ks.add(k);return[...ks].filter(k=>k<=TK).sort().reverse()}
const entMus=e=>e.s?musOf(e.s).lv:actMus(e.act)||{};
const entName=e=>e.heat?heatName(e):e.s?spName(e.s):actName(e.act);
const HEATC='#ffab70';
const entChip=e=>{const lab=e.heat?(e.heat==='cold'?T('Froid','Cold'):'Sauna'):e.s?spShort(e.s):({muscu:T('Muscu','Gym'),course:'Run',hiit:'HIIT',cardio:'Cardio'}[e.act.type]||T('Autre','Other')),c=e.heat?HEATC:e.s?spCol(e.s):null;return `<i class="${c?'':'o'}" ${c?`style="--k:${c}"`:''}>${esc(lab)}</i>`};
function holoData(){const days=allEntries();
 if(SP.mode==='week'){const from=key(addD(TODAY,-6)),es=days.filter(k=>k>=from).flatMap(dayEntries),lv=es.reduce((a,e)=>maxMus(a,entMus(e)),{});const td=es.filter(e=>!e.s&&!actMus(e.act)).length;return{lv,cap:es.length?gPl(es.length,'séance','séances','session','sessions')+T(' sur 7 jours',' in 7 days')+(td?T(`, dont ${td} à compléter`,`, ${td} to complete`):''):T('Aucune séance sur 7 jours','No session in 7 days')}}
 for(const k of days)for(const e of dayEntries(k).reverse()){const lv=entMus(e);if(Object.keys(lv).length)return{lv,cap:entName(e)+' · '+spDate(k)}}
 return{lv:{},cap:T('Ajoute une séance pour voir les muscles visés.','Add a session to see the muscles it targets.')}}
function todoCard(){const from=key(addD(TODAY,-6));for(const k of allEntries()){if(k<from)break;const e=dayEntries(k).reverse().find(e=>!e.s&&(e.act.type==='muscu'||e.act.type==='other'));
  if(e)return `<article class="sp-c sp-todo"><div><b>${esc(actName(e.act))}, ${e.min} min</b><small>${esc(cap1(spWhen(k)))} ${T('à','at')} ${hh(e.time)} · ${T('détectée par','detected by')} ${e.act.src==='garmin'?'Garmin':'Oura'}</small></div><button class="sp-g" data-sp="fill" data-k="${k}" data-v="${e.time}">${T('Compléter','Complete')}</button></article>`}return''}
const tgtT=x=>x.t?(x.t.r>0?`${x.t.s} × ${x.t.r}${x.t.per==='leg'?T(' par jambe',' per leg'):''}${x.t.kg?T(' à ',' at ')+kgT(x.t.kg):''}`:''):x.v;
const exList=ex=>`<ul class="sp-x">${ex.map(x=>`<li><span>${esc(x.n)}</span><b>${esc(tgtT(x))}</b></li>`).join('')}</ul>`;
function nextCard(){const a=nextAdvice(),f=a.first,ph=[];
 if(f.swap)ph.push(T(`Ta récupération est basse : garde « ${f.swap} » pour plus tard.`,`Your recovery is low: keep “${f.swap}” for later.`));
 else if(f.k==='repos')ph.push(T('Jour de repos dans ta semaine type : récupère sans ajouter de charge.','Rest day in your usual week: recover without adding load.'));
 else ph.push(a.st==='build'?T('Ta récupération est bonne : tu peux charger.','Your recovery is good: you can push.'):f.k==='force'?T('Récupération moyenne : garde 2 à 3 répétitions en réserve.','Average recovery: keep 2 to 3 reps in reserve.'):T('Récupération moyenne : reste à une intensité contrôlée.','Average recovery: keep the intensity under control.'));
 const sk=x=>x.skip&&x.skip.length?T(`Sans ${join2(x.skip.map(z=>lc(spZ(z))))} : travaillé il y a moins de 48 h.`,`Without ${join2(x.skip.map(z=>lc(spZ(z))))}: trained less than 48 h before.`):'';
 if(f.ex&&sk(f))ph.push(sk(f));
 const own=x=>x.ex&&x.ex.some(e=>e.own),F=a.force;
 return `<article class="sp-c"><header><h2>${T('Prochaine séance','Next session')}</h2><span class="pill">${esc(cap1(spWhen(f.day)))}</span></header><h3>${esc(f.t)}</h3><p>${esc(ph.join(' '))}</p>${f.ex?exList(f.ex):''}`+
  (F?`<div class="sp-f"><header><h2>${T('Prochaine séance de force','Next strength session')}</h2><span class="pill">${esc(cap1(spWhen(F.day)))}</span></header><h4>${esc(F.t)}</h4>${sk(F)?`<p>${esc(sk(F))}</p>`:''}${exList(F.ex)}</div>`:'')+
  (own(f)||F&&own(F)?`<small class="sp-n">${T('Objectifs calculés sur ta dernière séance : plus de répétitions jusqu’à 12, puis un peu plus lourd.','Targets based on your last session: more reps up to 12, then slightly heavier.')}</small>`:'')+
  (a.late.length?`<p class="sp-w">${esc(a.late.map(z=>z.g===null?T(`${spZ(z.z)} : pas encore travaillé dans tes séances notées.`,`${spZ(z.z)}: not trained yet in your logged sessions.`):T(`${spZ(z.z)} : rien depuis ${z.g} jours.`,`${spZ(z.z)}: nothing for ${z.g} days.`)).join(' '))}</p>`:'')+'</article>'}
function calCard(){const end=addD(fromKey(gMon(TK)),6+SP.off*35),start=addD(end,-34),ks=[...Array(35)].map((_,i)=>key(addD(start,i))),mo=[...new Set(ks.map(k=>k.slice(0,7)))].filter(m=>ks.filter(k=>k.startsWith(m)).length>2),mn=k=>MO[+k.slice(5)-1];
 const first=[...allEntries()].pop()||TK,more=first<ks[0],ttl=mo.length===1?`${mn(mo[0])} ${mo[0].slice(0,4)}`:`${mn(mo[0])}${T(' et ',' and ')}${mn(mo[mo.length-1])} ${mo[mo.length-1].slice(0,4)}`;
 return `<article class="sp-c sp-cal"><header><button data-sp="cal" data-v="-1" ${more?'':'disabled'} aria-label="${T('5 semaines avant','5 weeks earlier')}">${ic('l')}</button><h2>${esc(cap1(ttl))}</h2><button data-sp="cal" data-v="1" ${SP.off<0?'':'disabled'} aria-label="${T('5 semaines après','5 weeks later')}">${ic('r')}</button></header>
 <div class="sp-wk" aria-hidden="true">${[1,2,3,4,5,6,0].map(i=>`<span>${WD[i].slice(0,1).toUpperCase()}</span>`).join('')}</div><div class="sp-gr">${ks.map(k=>{const es=k<=TK?dayAll(k):[];
  return `<button data-sp="day" data-k="${k}" ${k>TK?'disabled':''} aria-pressed="${k===SP.day}" class="${k===TK?'td':''}" aria-label="${esc(spDate(k)+(es.length?' : '+es.map(entName).join(', '):''))}"><span>${+k.slice(8)}</span>${es.length?es.slice(0,2).map(entChip).join('')+(es.length>2?`<u>+${es.length-2}</u>`:''):'<i class="z"></i>'}</button>`}).join('')}</div>
 <p class="sp-lg"><span><i style="--k:#dff6ff"></i>${T('notée','logged')}</span><span><i class="o"></i>${T('détectée','detected')}</span><span><i style="--k:${HEATC}"></i>${T('sauna','sauna')}</span></p></article>`}
function heatCard(h){const w=gWeek(gMon(h.day)).sauna,sub=[`${h.min} min`,hh(h.time),h.hr&&h.hr.max?T(`FC max ${h.hr.max} bpm`,`max HR ${h.hr.max} bpm`):'',h.src||''].filter(Boolean).join(' · '),co=h.heat==='both'?h.cold.est?T('Bain froid juste après, durée estimée à 2 min.','Cold plunge right after, estimated at 2 min.'):T(`Bain froid de ${h.cold.min} min à ${hh(h.cold.time)}.`,`${h.cold.min} min cold plunge at ${h.cold.time}.`):'';
 return `<article class="sp-c sp-ht"><header><h3>${esc(heatName(h))}</h3>${h.heat==='cold'?'':`<span class="pill">${gMon(h.day)===gMon(TK)?T(`${w} sur ${GOAL.sauna} cette semaine`,`${w} of ${GOAL.sauna} this week`):T(`${w} sur ${GOAL.sauna} cette semaine-là`,`${w} of ${GOAL.sauna} that week`)}</span>`}</header><small>${esc(sub)}</small>${co?`<p>${co}</p>`:''}<button class="sp-g" data-sp="heat" data-k="${h.day}" data-v="${h.heat==='cold'?'cold':'sauna'}">${T('Voir l’effet sur ton corps','See the effect on your body')}</button></article>`}
function entCard(e){if(e.heat)return heatCard(e);const k=e.day,lv=entMus(e),has=Object.keys(lv).length,a=e.act;
 const sub=[`${e.min} min`,hh(e.time),a&&a.avgHr?`${a.avgHr} bpm`:''].filter(Boolean).join(' · ');
 if(!e.s)return `<article class="sp-c sp-todo"><div><b>${esc(actName(a))}</b><small>${sub} · ${a.src==='garmin'?'Garmin':'Oura'}</small></div><button class="sp-g" data-sp="fill" data-k="${k}" data-v="${e.time}">${T('Compléter','Complete')}</button></article>`;
 const m=musOf(e.s),p=readS(e.s),main=topMus(m.lv,m.n).filter(x=>m.lv[x]===2).slice(0,3).map(mN);
 return `<article class="sp-c sp-e ${has?'':'nm'}">${has?`<div class="sp-mini" data-lv='${JSON.stringify(m.lv)}'></div>`:''}<div><span class="pill">${esc(spLabel(e.s))}</span><b>${m.sets&&p.ex.length?`${gPl(p.ex.length,'exercice','exercices','exercise','exercises')}, ${gPl(m.sets,'série','séries','set','sets')}`:`${e.min} min`}</b><small>${sub}</small>${main.length?`<p>${esc(cap1(join2(main.map((x,i)=>i?lc(x):x))))}</p>`:''}<button class="sp-g" data-sp="open" data-v="${e.s.id}">${T('Voir la séance','View session')}</button></div></article>`}
function dayPanel(){const k=SP.day,es=dayAll(k);
 return `<section class="sp-day" aria-live="polite"><h2>${esc(cap1(spDate(k)))}</h2>${es.map(entCard).join('')||`<p>${T('Aucune activité ce jour-là.','No activity that day.')}</p>`}<button class="sp-t" data-sp="new" data-k="${k}">${k===TK?T('Ajouter une séance aujourd’hui','Add a session today'):T('Ajouter une séance ce jour-là','Add a session on that day')}</button></section>`}
/** Deux objectifs séparés : le sport et le sauna. */
function goalTiles(w){const t=(n,g,l,c)=>`<div style="--k:${c}"><span>${l}</span><b>${n}<small> / ${g}</small></b><i>${[...Array(g)].map((_,i)=>`<u class="${i<n?'on':''}"></u>`).join('')}</i></div>`;
 return `<div class="sp-gt" role="group" aria-label="${T('Objectifs de la semaine','Weekly goals')}">${t(w.sport,GOAL.sport,T('Sport cette semaine','Sport this week'),'#dff6ff')}${t(w.sauna,GOAL.sauna,T('Sauna cette semaine','Sauna this week'),HEATC)}</div>`}
function sportHome(){const days=allEntries(),l=days[0],w=gWeek(gMon(TK)),H=holoData();if(!SP.day)SP.day=l&&l>=key(addD(TODAY,-27))?l:TK;
 const all=l?dayAll(l):[],names=[...new Set(all.flatMap(x=>x.heat==='both'?[heatName({heat:'sauna'}),heatName({heat:'cold'})]:[entName(x)]))].slice(0,3),e=l?dayEntries(l).reverse()[0]:null,t1=names.length?`${join2(names.map((n,i)=>i?lc(n).replace(/^(run|hyrox|hIIT)$/i,m=>({run:'run',hyrox:'Hyrox',hiit:'HIIT'}[m.toLowerCase()])):n))} ${spWhen(l)}.`:T('Ta première séance commence ici.','Your first session starts here.');
 const a=Math.max(0,GOAL.sport-w.sport),b=Math.max(0,GOAL.sauna-w.sauna),left=join2([a?gPl(a,'séance','séances','session','sessions'):'',b?gPl(b,'sauna','saunas','sauna','saunas'):''].filter(Boolean)).replace(/(\d) /g,'$1\u00a0'),t2=left?T(`Il reste ${left} cette semaine.`,`${left} to go this week.`):T('Objectifs de la semaine tenus.','Weekly goals met.'),top=e&&!e.s&&e.act.type==='muscu';
 return `<div class="sp-home"><h1 class="sp-h">${esc(t1)} <span>${esc(t2)}</span></h1>${goalTiles(w)}${top?todoCard():''}
 <div class="sp-a"><div class="sp-holo"></div><div class="sp-leg"><span><i></i>${T('Principal','Main')}</span><span><i class="s"></i>${T('Secondaire','Secondary')}</span></div><p class="sp-cap">${esc(H.cap)}</p>
 <div class="sp-two" role="group" aria-label="${T('Période','Period')}"><button data-sp="mode" data-v="last" aria-pressed="${SP.mode==='last'}">${T('Dernière séance','Last session')}</button><button data-sp="mode" data-v="week" aria-pressed="${SP.mode==='week'}">${T('7 derniers jours','Last 7 days')}</button></div>
 <button class="sp-p" data-sp="new" data-k="${TK}">${T('Ajouter une séance','Add a session')}</button></div>
 <div class="sp-b">${top?'':todoCard()}${nextCard()}${calCard()}${dayPanel()}</div></div>`}

/* ---------- saisie ---------- */
const DK='holo-sport-draft';
const keepDraft=()=>{try{SP.draft?localStorage.setItem(DK,JSON.stringify(SP.draft)):localStorage.removeItem(DK)}catch(e){}};
const freeActs=(k,id)=>{const d=DAYS[k];if(!d||!d.acts)return[];const used=new Set((d.sport||[]).filter(x=>x.s.id!==id).map(x=>x.act).filter(Boolean));return d.acts.filter(a=>!used.has(a))};
function setAct(D,a){if(a){D.time=a.time;D.min=a.min;D.act=a.time;D.hand=false}else{D.act=null;D.hand=true}}
function newDraft(k,time){let D=null;try{D=JSON.parse(localStorage.getItem(DK)||'null')}catch(e){}
 if(D&&!D.edit&&D.text&&D.text.trim()&&!time&&D.day===k)return D;
 D={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),day:k,time:k===TK?hmc(Math.max(0,mins(nowHM())-45)):'18:00',min:45,text:'',type:'strength',zones:[],set:false,mus:{},act:null,hand:false,edit:false};
 const fa=freeActs(k,D.id),a=time?fa.find(x=>x.time===time):fa.slice().sort((x,y)=>x.time<y.time?1:-1)[0];if(a)setAct(D,a);return D}
const actOf=D=>D.act?freeActs(D.day,D.id).find(a=>a.time===D.act)||null:null;
const chip=(on,l,act,v,x)=>`<button class="sp-ch${x?' '+x:''}" ${x?'':`aria-pressed="${on}"`} data-sp="${act}" data-v="${esc(v)}">${esc(l)}</button>`;
const setT=x=>{const a=x.sec?`${fr(x.sec)} s`:x.r!=null?(x.pos?fr(x.r*x.each):fr(x.r)):x.m?(x.m>=1000?`${fr(x.m/1000,x.m%1000?1:0)} km`:`${fr(x.m)} m`)+(x.min?T(' en ',' in ')+`${fr(x.min,x.min%1?1:0)} min`:''):x.min?`${fr(x.min,x.min%1?1:0)} min`:'?';
 return (x.s>1?`${x.s} × `:x.r!=null&&!x.ask?'':x.ask?'1 × ':'')+a+(x.per?{leg:T(' par jambe',' per leg'),arm:T(' par bras',' per arm'),side:T(' par côté',' per side')}[x.per]:'')+(x.note?' '+x.note:'')+(x.pos?T(` (${x.r} de chaque)`,` (${x.r} each)`):'')+(x.kg?T(' à ',' at ')+kgT(x.kg):x.kg===0?T(' à vide',' unloaded'):'')};
const setsHtml=e=>e.sets.some(s=>s.note)?e.sets.map(s=>`<p>${esc(setT(s))}</p>`).join(''):e.sets.length?`<p>${esc(e.sets.map(setT).join(', '))}</p>`:`<p>${T('Séries non précisées','Sets not given')}</p>`;
function exCard(e,i){const D=SP.draft,k=exKey(e.n),m=exMus(e,D.mus),op=D.pick===k||m===null&&D.pick!==k+'!';
 const q=e.sets.map((s,j)=>s.ask?`<div class="sp-q"><label for="spq${i}-${j}">${T(`${gPl(s.s,'série','séries')} à ${kgT(s.kg)} : combien de répétitions ?`,`${gPl(s.s,'','','set','sets')} at ${kgT(s.kg)}: how many reps?`)}</label><input id="spq${i}-${j}" data-spq="${i},${j}" inputmode="numeric" placeholder="10" autocomplete="off"></div>`:'').join('');
 const sets={...e,sets:e.sets.filter(s=>!s.ask)};
 return `<li><b>${esc(e.n)}</b>${sets.sets.length||!e.sets.length?setsHtml(sets):''}${q}${op?`<div class="sp-pk"><p>${m===null&&!D.mus[k]?T('Je ne connais pas cet exercice. Quels muscles vise-t-il ? Touche une fois pour principal, deux fois pour secondaire.','I don’t know this exercise. Which muscles does it target? Tap once for main, twice for secondary.'):T('Touche une fois pour principal, deux fois pour secondaire, trois fois pour retirer.','Tap once for main, twice for secondary, three times to remove.')}</p><div class="sp-chs">${Object.keys(MUSN).map(x=>{const l=(m||{})[x]||0;return `<button class="sp-ch m${l}" aria-pressed="${!!l}" data-sp="mus" data-k="${esc(k)}" data-v="${x}">${esc(mN(x))}</button>`}).join('')}</div><button class="sp-t" data-sp="pick" data-v="${esc(k)}!">${T('Terminé','Done')}</button></div>`
  :`<button class="sp-m" data-sp="pick" data-v="${esc(k)}">${m&&Object.keys(m).length?esc(cap1(topMus(m).map(x=>lc(mN(x))).join(', '))):T('Muscles à préciser','Muscles to set')}<u>${T('Corriger','Edit')}</u></button>`}</li>`}
function readPanel(){const D=SP.draft,p=parseSport(D.text),n=p.ex.length;
 if(!D.set){const a=actOf(D),g=D.text.trim()||a?guessLabel(p,a,D.mus):{type:'strength',zones:[]};D.type=g.type;D.zones=g.zones}
 if(!D.text.trim())return `<p class="sp-e0">${T('Écris ta séance : les exercices, séries, charges et muscles apparaissent ici au fur et à mesure.','Write your session: exercises, sets, weights and muscles show up here as you type.')}</p>`;
 return `<header><h2>${T('Ce que l’app a compris','What the app understood')}</h2><span class="pill">${n?gPl(n,'exercice','exercices','exercise','exercises'):T('aucun exercice','no exercise')}</span></header>${p.warm?`<p class="sp-wu">${T('Échauffement','Warm-up')}${p.warm.min?` ${fr(p.warm.min)} min`:''}${p.warm.n?', '+esc(p.warm.n):''}</p>`:''}<ul class="sp-r">${p.ex.map(exCard).join('')}</ul>${p.notes.length?`<p class="sp-n">${T('Notes : ','Notes: ')}${esc(p.notes.join(' · '))}</p>`:''}`}
function labelPanel(){const D=SP.draft,zo=!['cardio','run','hyrox','mobility'].includes(D.type),add=(w,l)=>D.adding===w?`<form class="sp-ad" data-spadd="${w}"><input maxlength="30" aria-label="${l}" placeholder="${w==='type'?T('Ex. Pilates','E.g. Pilates'):T('Ex. Dos','E.g. Back')}" autocomplete="off"><button class="sp-g" type="submit">OK</button></form>`:chip(0,l,'add',w,'n');
 const cus=[SPORT.types.includes(D.type)?['type',D.type]:null,...D.zones.filter(z=>SPORT.zones.includes(z)).map(z=>['zone',z])].filter(Boolean);
 return `<h2>${D.set?'Label':T('Label proposé','Suggested label')}<span>${esc(spLabel(D))}</span></h2><div class="sp-chs">${[...Object.keys(SPT),...SPORT.types].map(k=>chip(D.type===k,spT(k),'type',k)).join('')}${add('type',T('Nouveau label','New label'))}</div>${zo?`<h3>${T('Zones, une ou plusieurs','Areas, one or more')}</h3><div class="sp-chs">${[...Object.keys(SPZ),...SPORT.zones].map(k=>chip(D.zones.includes(k),spZ(k),'zone',k)).join('')}${add('zone',T('Nouvelle zone','New area'))}</div>`:''}${cus.map(([w,v])=>`<button class="sp-t" data-sp="unlabel" data-k="${w}" data-v="${esc(v)}">${T(`Retirer « ${esc(v)} » de mes labels`,`Remove “${esc(v)}” from my labels`)}</button>`).join('')}`}
function whenPanel(){const D=SP.draft,a=actOf(D),fa=freeActs(D.day,D.id);
 if(a&&!D.hand)return `<div class="sp-c sp-todo"><div><b>${T('Séance','Session')} ${a.src==='garmin'?'Garmin':'Oura'}, ${a.min} min ${T('à','at')} ${hh(a.time)}</b><small>${esc(cap1(spDate(D.day)))} · ${T('durée et cardio repris','length and heart rate included')}</small></div><button class="sp-t" data-sp="hand">${T('Changer','Change')}</button></div>`;
 return `<div class="sp-c sp-wh"><div class="sp-in"><label>${T('Date','Date')}<input type="date" id="spD" value="${D.day}" max="${TK}"></label><label>${T('Début','Start')}<input type="time" id="spT" value="${D.time}"></label><label>${T('Durée (min)','Length (min)')}<input type="number" id="spM" value="${D.min}" min="1" max="600" inputmode="numeric"></label></div>${fa.length?`<small>${T('Ou reprends une séance détectée :','Or use a detected session:')}</small><div class="sp-chs">${fa.map(x=>chip(0,`${actName(x)}, ${x.min} min, ${hh(x.time)}`,'act',x.time,'n')).join('')}</div>`:''}</div>`}
function sportForm(){const D=SP.draft;
 return `<div class="sp-form"><div class="sp-top"><button data-sp="back">${T('Annuler','Cancel')}</button><h1>${D.edit?T('Modifier la séance','Edit session'):T('Nouvelle séance','New session')}</h1><span></span></div>
 <div class="sp-a"><div id="spW">${whenPanel()}</div><div class="sp-tx"><label for="spX">${T('Ta séance, écrite comme tu veux','Your session, written your way')}</label><textarea id="spX" rows="14" maxlength="4000" spellcheck="false" autocapitalize="sentences" placeholder="${esc(T('Échauffement 5 min vélo\nHip thrust\n3x10 à 40kg\n\nFentes bulgares\n3x10 à 8kg par jambe','Warm-up 5 min bike\nHip thrust\n3x10 at 40kg\n\nBulgarian split squat\n3x10 at 8kg per leg'))}">${esc(D.text)}</textarea></div></div>
 <div class="sp-b"><article class="sp-c" id="spU" aria-live="polite">${readPanel()}</article><section class="sp-lb" id="spL">${labelPanel()}</section><button class="sp-p" data-sp="save" ${SP.busy?'disabled':''}>${SP.busy?T('Enregistrement…','Saving…'):T('Enregistrer','Save')}</button>${D.edit?`<button class="sp-t dg" data-sp="del">${D.sure?T('Confirmer la suppression','Confirm deletion'):T('Supprimer la séance','Delete session')}</button>`:''}</div></div>`}
/** Séance non détectée : reprend la durée écrite dans le texte (« 5 km en 28 min »), sauf si elle l'a déjà réglée. */
function textMin(){const D=SP.draft,m=$('spM');if(!m||D.minSet||D.edit||D.act&&!D.hand)return;const p=parseSport(D.text),ss=p.ex.flatMap(e=>e.sets);if(!ss.length||!ss.every(s=>s.min)){if(D.min0){D.min=D.min0;m.value=D.min;delete D.min0}return}const t=Math.round(ss.reduce((a,s)=>a+s.min*s.s,p.warm?p.warm.min:0));if(t>=1&&t<=600){D.min0=D.min0||D.min;D.min=t;m.value=t}}
function formUpdate(w){if(w!=='l'){$('spU').innerHTML=readPanel();textMin()}$('spL').innerHTML=labelPanel();keepDraft()}

/* ---------- séance enregistrée ---------- */
function sportShow(){const s=SPORT.sessions.find(x=>x.id===SP.id);if(!s){SP.view='home';return sportHome()}
 const e=dayEntries(s.day).find(x=>x.s&&x.s.id===s.id)||{act:null,min:s.min},a=e.act,p=readS(s),m=musOf(s),top=topMus(m.lv,m.n),main=top.filter(k=>m.lv[k]===2).slice(0,3),mx=Math.max(1,...Object.values(m.n)),dist=p.ex.flatMap(x=>x.sets).reduce((t,x)=>t+(x.m||0)*x.s,0);
 const st=(v,u,l)=>`<div><b>${v}<small>${u?' '+u:''}</small></b><span>${l}</span></div>`,cells=[m.sets&&p.ex.some(x=>x.sets.some(y=>y.r!=null||y.sec))?st(m.sets,'',T('séries','sets')):'',dist?st(fr(dist>=1000?dist/1000:dist,dist>=1000?1:0),dist>=1000?'km':'m',T('distance','distance')):'',st(e.min,'min',p.warm&&p.warm.min?T(`dont ${fr(p.warm.min)} d’échauffement`,`incl. ${fr(p.warm.min)} warm-up`):T('durée','length')),a&&a.avgHr?st(a.avgHr,'bpm',a.maxHr?T(`en moyenne, max ${a.maxHr}`,`average, max ${a.maxHr}`):T('en moyenne','average')):''].filter(Boolean).slice(0,3);
 const at=sesAt(s),cmp=p.ex.map(x=>({x,t:exTop(x),l:lastSame(x,at)})).filter(c=>c.t),seen=cmp.filter(c=>c.l),days=c=>Math.round((fromKey(s.day)-fromKey(c.l.s.day))/864e5);
 const tt=t=>t.kg?kgT(t.kg):gPl(t.r,'répétition','répétitions','rep','reps'),up=c=>c.t.kg!==c.l.top.kg?c.t.kg>c.l.top.kg:c.t.r>c.l.top.r,eq=c=>c.t.kg===c.l.top.kg&&c.t.r===c.l.top.r;
 const best=cmp.slice().sort((x,y)=>y.t.kg-x.t.kg||y.t.s-x.t.s).filter(c=>!c.x.anon).slice(0,2);
 return `<div class="sp-show"><div class="sp-top"><button data-sp="back">${ic('l')}${T('Activités','Activities')}</button><span></span><button class="cy" data-sp="edit" data-v="${s.id}">${T('Modifier','Edit')}</button></div>
 <div class="sp-hd"><small>${esc(cap1(spDate(s.day)))}, ${hh(a?a.time:s.time)}</small><h1 class="sp-h">${esc(spLabel(s))}. ${main.length?`<em>${esc(cap1(join2(main.map(k=>lc(mN(k))))))}${T(' en priorité.',' first.')}</em>`:''}</h1></div>
 <div class="sp-a"><div class="sp-holo"></div><div class="sp-leg"><span><i></i>${T('Principal','Main')}</span><span><i class="s"></i>${T('Secondaire','Secondary')}</span></div></div>
 <div class="sp-b"><div class="sp-st">${cells.join('')}</div>
 ${top.length?`<article class="sp-c"><header><h2>${T('Muscles visés','Targeted muscles')}</h2>${m.typical?`<span class="pill">${T('répartition type','typical split')}</span>`:''}</header><ul class="sp-ba">${top.map(k=>`<li class="l${m.lv[k]}"><span>${esc(mN(k))}</span><div><i style="width:${m.typical?m.lv[k]*50:Math.max(6,m.n[k]/mx*100)}%"></i></div><b>${m.typical?(m.lv[k]===2?T('principal','main'):T('secondaire','secondary')):gPl(m.n[k],'série','séries','set','sets')}</b></li>`).join('')}</ul></article>`:''}
 ${seen.length?`<article class="sp-c"><header><h2>${T('Par rapport à la dernière fois','Compared with last time')}</h2></header><ul class="sp-cp">${seen.map(c=>`<li><span>${esc(c.x.n)}</span><b class="${eq(c)?'':up(c)?'u':'d'}">${tt(c.t)}</b><small>${c.t.s} × ${c.t.r} · ${T(`il y a ${days(c)} jour${days(c)>1?'s':''} : `,`${days(c)} day${days(c)>1?'s':''} ago: `)}${c.l.top.s} × ${c.l.top.r}${c.l.top.kg?T(' à ',' at ')+kgT(c.l.top.kg):''}</small></li>`).join('')}</ul></article>`:cmp.length?`<article class="sp-c"><p>${T('Première fois que tu notes ces exercices : la comparaison arrivera à la prochaine séance.','First time you log these exercises: the comparison will show next time.')}</p></article>`:''}
 ${best.length?`<article class="sp-c"><header><h2>${T('La prochaine fois','Next time')}</h2></header>${best.map(c=>{const n=nextTarget(c.t),per=c.t.per==='leg'?T(' par jambe',' per leg'):'';return `<p><b>${esc(c.x.n)}</b>${T(' : ',': ')}${n.up?T(`monte à ${kgT(n.kg)} et repars sur ${n.s} × ${n.r}${per}.`,`go up to ${kgT(n.kg)} and restart at ${n.s} × ${n.r}${per}.`):T(`${n.kg?`garde ${kgT(n.kg)} et `:''}vise ${n.s} × ${n.r}${per}.`,`${n.kg?`keep ${kgT(n.kg)} and `:''}aim for ${n.s} × ${n.r}${per}.`)}</p>`}).join('')}<small class="sp-n">${T('Seulement si les séries passent proprement.','Only if every set feels clean.')}</small></article>`:''}
 ${p.ex.length||p.warm?`<article class="sp-c"><header><h2>${T('Détail','Details')}</h2></header>${p.warm?`<p class="sp-wu">${T('Échauffement','Warm-up')}${p.warm.min?` ${fr(p.warm.min)} min`:''}${p.warm.n?', '+esc(p.warm.n):''}</p>`:''}<ul class="sp-r">${p.ex.map(x=>`<li><b>${esc(x.n)}</b>${setsHtml(x)}</li>`).join('')}</ul>${p.notes.length?`<p class="sp-n">${esc(p.notes.join(' · '))}</p>`:''}</article>`:''}</div></div>`}

/* ---------- affichage et navigation ---------- */
function renderSport(){const box=$('sportBox');if(!box)return;SP.lg=LG;if(SP.view==='new'&&!SP.draft)SP.view='home';
 box.innerHTML=SP.view==='new'?sportForm():SP.view==='show'?sportShow():sportHome();
 if(SP.view==='home'){const H=holoData();m3Attach(H.lv,H.cap+'. '+musLabel(H.lv))}else if(SP.view==='show'){const s=SPORT.sessions.find(x=>x.id===SP.id),lv=musOf(s).lv;m3Attach(lv,musLabel(lv))}}
/** Après une synchro ou un changement ailleurs : ne touche jamais au texte en cours de saisie. */
function sportRefresh(){if(!isSport())return;if(SP.view==='new'&&SP.lg===LG){const D=SP.draft;if(!D.edit&&!D.act&&!D.hand){const a=freeActs(D.day,D.id).pop();if(a){setAct(D,a);$('spW').innerHTML=whenPanel()}}return}renderSport()}
function setView(v){const h=document.documentElement,was=h.dataset.view||'home';if(was===v)return;if(was==='home')SP.homeY=scrollY;h.dataset.view=v;document.querySelectorAll('[data-vw]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.vw===v));
 if(v==='sport'){renderSport();scrollTo(0,0)}else if(v==='nutri'){Object.assign(NU,{v:'home',day:TK});renderNutri();scrollTo(0,0);nuReload()}else scrollTo(0,SP.homeY)}
const go=(v,o)=>{Object.assign(SP,{view:v},o);renderSport();scrollTo(0,0)};
/** Envoie une modification ; en démo, elle reste sur l'appareil. Renvoie vrai si c'est enregistré. */
async function spPost(body,del){
 if(MODE!=='live'){const S=SPORT;if(del)S.sessions=S.sessions.filter(x=>x.id!==del);else{if(body.session)S.sessions=[...S.sessions.filter(x=>x.id!==body.session.id),body.session];if(body.types)S.types=body.types;if(body.zones)S.zones=body.zones;if(body.mus)S.mus={...S.mus,...body.mus}}applySport();return true}
 try{const r=await fetch('/api/sport'+(del?'?id='+encodeURIComponent(del):''),del?{method:'DELETE'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(r.status===401){location.href='/login';return false}const j=await r.json();if(!r.ok){toast(T('Non enregistré : ','Not saved: ')+(j.error||r.status));return false}SPORT=j.sport;if(LIVE)LIVE.sport=j.sport;applySport();return true}
 catch(e){toast(T('Hors ligne : rien n’est enregistré, ton texte est gardé sur cet appareil.','Offline: nothing was saved, your text is kept on this device.'));return false}}
async function saveSport(){const D=SP.draft;if(SP.busy)return;if(D.hand||!D.act){const d=$('spD'),t=$('spT'),m=$('spM');if(d){D.day=d.value||D.day;D.time=t.value||D.time;D.min=Math.round(+m.value)}}
 if(!(D.min>=1&&D.min<=600)){toast(T('Indique la durée de la séance, en minutes.','Enter the session length, in minutes.'));return}if(D.day>TK){toast(T('La date est dans le futur.','The date is in the future.'));return}
 SP.busy=true;const b=document.querySelector('[data-sp=save]');b.disabled=true;b.textContent=T('Enregistrement…','Saving…');
 const ok=await spPost({session:{id:D.id,day:D.day,time:D.time,min:D.min,type:D.type,zones:D.zones,text:D.text.trim()},...(Object.keys(D.mus).length?{mus:D.mus}:{})});SP.busy=false;
 if(!ok){b.disabled=false;b.textContent=T('Enregistrer','Save');return}
 SP.draft=null;keepDraft();SP.view='show';SP.id=D.id;SP.day=D.day;SP.mode='last';renderAll();renderProg();scrollTo(0,0)}
document.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.vw){setView(b.dataset.vw);return}const a=b.dataset.sp;if(!a)return;const v=b.dataset.v,k=b.dataset.k,D=SP.draft;
 if(a==='mode'){SP.mode=v;const y=scrollY;renderSport();scrollTo(0,y)}
 else if(a==='cal'){SP.off=Math.min(0,SP.off+ +v);const y=scrollY;renderSport();scrollTo(0,y)}
 else if(a==='day'){SP.day=k;const y=scrollY;renderSport();scrollTo(0,y);const p=document.querySelector('.sp-day');if(p)p.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'})}
 else if(a==='new'||a==='fill')go('new',{draft:newDraft(k,a==='fill'?v:null)});
 else if(a==='open')go('show',{id:v});
 else if(a==='heat'){setView('home');setDay(k);if(A.some(x=>x.id===v))select({t:'a',id:v});$('stage').scrollIntoView({behavior:reduce?'auto':'smooth'})}
 else if(a==='edit'){const s=SPORT.sessions.find(x=>x.id===v),e=dayEntries(s.day).find(x=>x.s&&x.s.id===v);go('new',{draft:{...s,zones:[...s.zones],set:true,mus:{},act:e&&e.act?e.act.time:null,hand:!(e&&e.act),edit:true}})}
 else if(a==='back'){if(SP.view==='new'){const was=D&&D.edit?D.id:null;SP.draft=null;keepDraft();was?go('show',{id:was}):go('home')}else go('home')}
 else if(a==='hand'){D.hand=true;$('spW').innerHTML=whenPanel()}
 else if(a==='act'){setAct(D,freeActs(D.day,D.id).find(x=>x.time===v));$('spW').innerHTML=whenPanel();formUpdate()}
 else if(a==='pick'){D.pick=v;formUpdate()}
 else if(a==='mus'){const e=parseSport(D.text).ex.find(x=>exKey(x.n)===k),m={...(exMus(e,D.mus)||{})};const l=m[v]||0;if(l===0)m[v]=2;else if(l===2)m[v]=1;else delete m[v];D.mus[k]=m;D.pick=k;const y=scrollY;formUpdate();scrollTo(0,y)}
 else if(a==='type'){D.type=v;D.set=true;if(['cardio','run','hyrox','mobility'].includes(v))D.zones=[];formUpdate('l')}
 else if(a==='zone'){D.set=true;D.zones=D.zones.includes(v)?D.zones.filter(z=>z!==v):[...D.zones,v].slice(-6);formUpdate('l')}
 else if(a==='add'){D.adding=v;formUpdate('l');const i=document.querySelector('.sp-ad input');if(i)i.focus()}
 else if(a==='unlabel'){const f=k==='type'?'types':'zones';if(await spPost({[f]:SPORT[f].filter(x=>x!==v)})){if(k==='type')D.type='strength';else D.zones=D.zones.filter(z=>z!==v);formUpdate('l')}}
 else if(a==='save')saveSport();
 else if(a==='del'){if(!D.sure){D.sure=true;b.textContent=T('Confirmer la suppression','Confirm deletion');return}if(await spPost(null,D.id)){SP.draft=null;keepDraft();SP.view='home';SP.day=null;renderAll();renderProg();scrollTo(0,0);toast(T('Séance supprimée.','Session deleted.'))}}});
let spTm=0;
document.addEventListener('input',e=>{if(e.target.id!=='spX'||!SP.draft)return;SP.draft.text=e.target.value;clearTimeout(spTm);spTm=setTimeout(()=>{if(SP.view==='new')formUpdate()},250)});
document.addEventListener('change',e=>{const el=e.target,D=SP.draft;if(!D)return;
 if(el.dataset&&el.dataset.spq){const[i,j]=el.dataset.spq.split(',').map(Number),n=Math.round(fnum(el.value));if(!(n>0&&n<1000))return;const s=parseSport(D.text).ex[i].sets[j],L=D.text.normalize('NFC').split(/\r?\n/);L[s.li]=L[s.li].replace(s.raw,`${s.s}x${n} ${T('à','at')} ${String(s.kg).replace('.',LG==='en'?'.':',')}kg`);D.text=L.join('\n');$('spX').value=D.text;formUpdate()}
 else if(el.id==='spD'&&el.value&&el.value<=TK){D.day=el.value;const a=freeActs(D.day,D.id).pop();$('spW').innerHTML=whenPanel();keepDraft()}
 else if(el.id==='spT'&&el.value){D.time=el.value;keepDraft()}else if(el.id==='spM'){D.minSet=true;D.min=Math.round(+el.value)||0;keepDraft()}});
document.addEventListener('submit',async e=>{const f=e.target;if(!f.dataset||!f.dataset.spadd)return;e.preventDefault();const w=f.dataset.spadd,v=f.querySelector('input').value.trim().replace(/[<>]/g,''),D=SP.draft,fl=w==='type'?'types':'zones',std=w==='type'?SPT:SPZ;D.adding=null;
 if(v){const ex=Object.keys(std).find(k=>nrm(std[k][0])===nrm(v)||nrm(std[k][1])===nrm(v))||SPORT[fl].find(x=>nrm(x)===nrm(v));if(!ex&&!await spPost({[fl]:[...SPORT[fl],v]}))return;const id=ex||v;D.set=true;if(w==='type')D.type=id;else if(!D.zones.includes(id))D.zones.push(id)}formUpdate('l')});
