/* Bilan sanguin : une « photo » datée, à part du quotidien. Entrée par le bloc de Progression ;
   la vue s'ouvre sur la carte du corps (un repère par système), puis détaille système par système
   (Résultats / Sens / Habitudes). Les bornes affichées sont celles saisies avec le bilan, donc celles du labo. */
const BSYS=[['hor',['Thyroïde','Thyroid'],'l'],['coe',['Cœur et vaisseaux','Heart and vessels'],'r'],['met',['Foie et métabolisme','Liver and metabolism'],'l'],
 ['rei',['Reins','Kidneys'],'r'],['imm',['Sang et fer','Blood and iron'],'r'],['os',['Os et muscles','Bones and muscles'],'l']];
/* Analyses proposées à la saisie. lo / hi : bornes usuelles pour une femme adulte, pré-remplies puis remplacées par celles du compte rendu. */
const BM={
 chol:{s:'coe',n:['Cholestérol total','Total cholesterol'],u:'g/L',hi:2,m:['Somme de tout le cholestérol transporté dans le sang. Il se lit avec le LDL et le HDL, jamais seul.','All the cholesterol carried in the blood. Read it with LDL and HDL, never alone.']},
 ldl:{s:'coe',n:['LDL cholestérol','LDL cholesterol'],u:'g/L',hi:1.6,m:['Cholestérol porté par les particules qui peuvent se déposer dans les artères.','Cholesterol carried by the particles that can build up in arteries.']},
 hdl:{s:'coe',n:['HDL cholestérol','HDL cholesterol'],u:'g/L',lo:.5,m:['Cholestérol ramené vers le foie. Une valeur un peu basse compte moins que le LDL et l’ApoB.','Cholesterol carried back to the liver. A slightly low value matters less than LDL and ApoB.']},
 tg:{s:'coe',n:['Triglycérides','Triglycerides'],u:'g/L',hi:1.5,m:['Graisses circulantes, sensibles au dernier repas, à l’alcool et aux sucres.','Circulating fats, sensitive to the last meal, alcohol and sugars.']},
 apob:{s:'coe',n:['ApoB','ApoB'],u:'g/L',lo:.55,hi:1.25,m:['Compte les particules qui peuvent se déposer dans les artères. C’est le marqueur le plus informatif du risque.','Counts the particles that can build up in arteries. The most informative risk marker.']},
 alat:{s:'met',n:['ALAT','ALT'],u:'U/L',hi:35,m:['Enzyme du foie. Elle monte quand ses cellules sont sollicitées.','A liver enzyme. It rises when liver cells are under strain.']},
 asat:{s:'met',n:['ASAT','AST'],u:'U/L',hi:35,m:['Enzyme du foie et des muscles. Une séance intense la veille peut la faire monter.','An enzyme of liver and muscle. A hard session the day before can raise it.']},
 ggt:{s:'met',n:['GGT','GGT'],u:'U/L',hi:40,m:['Enzyme du foie sensible à l’alcool et à certains médicaments. Ce sont les valeurs hautes qui se surveillent.','A liver enzyme sensitive to alcohol and some medicines. High values are the ones to watch.']},
 gly:{s:'met',n:['Glycémie à jeun','Fasting glucose'],u:'g/L',lo:.7,hi:1,m:['Sucre dans le sang après une nuit de jeûne.','Blood sugar after an overnight fast.']},
 hba1c:{s:'met',n:['HbA1c','HbA1c'],u:'%',hi:6,m:['Reflet de la glycémie moyenne des trois derniers mois.','Reflects average blood sugar over the last three months.']},
 tsh:{s:'hor',n:['TSH','TSH'],u:'mUI/L',lo:.4,hi:4,m:['Signal envoyé par le cerveau à la thyroïde. Il monte quand la thyroïde ralentit.','The signal the brain sends to the thyroid. It rises when the thyroid slows down.']},
 t4l:{s:'hor',n:['T4 libre','Free T4'],u:'pmol/L',lo:12,hi:22,m:['Hormone produite par la thyroïde, lue avec la TSH.','Hormone made by the thyroid, read together with TSH.']},
 crea:{s:'rei',n:['Créatinine','Creatinine'],u:'µmol/L',lo:45,hi:84,m:['Déchet des muscles filtré par les reins. La créatine en complément peut la faire monter un peu.','Muscle waste filtered by the kidneys. Creatine supplements can raise it slightly.']},
 dfg:{s:'rei',n:['DFG estimé','Estimated GFR'],u:'mL/min',lo:60,m:['Estimation du volume de sang filtré par les reins chaque minute.','Estimate of the blood volume the kidneys filter each minute.']},
 uree:{s:'rei',n:['Urée','Urea'],u:'mmol/L',lo:2.5,hi:7.5,m:['Déchet des protéines. Elle suit les apports en protéines et l’hydratation.','Protein waste. It follows protein intake and hydration.']},
 hb:{s:'imm',n:['Hémoglobine','Haemoglobin'],u:'g/dL',lo:12,hi:16,m:['Protéine des globules rouges qui transporte l’oxygène.','The red-cell protein that carries oxygen.']},
 ferr:{s:'imm',n:['Ferritine','Ferritin'],u:'µg/L',lo:15,hi:150,m:['Réserve de fer. Elle monte aussi en cas d’inflammation.','Iron stores. It also rises with inflammation.']},
 leuco:{s:'imm',n:['Globules blancs','White cells'],u:'G/L',lo:4,hi:10,m:['Cellules de défense contre les infections.','The cells that fight infections.']},
 plaq:{s:'imm',n:['Plaquettes','Platelets'],u:'G/L',lo:150,hi:400,m:['Cellules de la coagulation.','The clotting cells.']},
 crp:{s:'imm',n:['CRP','CRP'],u:'mg/L',hi:5,m:['Marqueur large d’inflammation. Un rhume ou une séance dure suffisent à la faire monter.','A broad marker of inflammation. A cold or a hard session is enough to raise it.']},
 vitd:{s:'os',n:['Vitamine D (25-OH)','Vitamin D (25-OH)'],u:'ng/mL',lo:30,hi:100,m:['Aide à fixer le calcium dans les os et soutient la force musculaire. Elle baisse en hiver.','Helps fix calcium in bone and supports muscle strength. It drops in winter.']},
 ca:{s:'os',n:['Calcium','Calcium'],u:'mmol/L',lo:2.2,hi:2.6,m:['Minéral des os, aussi nécessaire aux muscles et aux nerfs.','The bone mineral, also needed by muscles and nerves.']}};
const B_DEMO={demo:true,r:{chol:{v:1.84,hi:2},ldl:{v:1.05,hi:1.6},hdl:{v:.48,lo:.5},tg:{v:.71,hi:1.5},apob:{v:.82,lo:.55,hi:1.25},alat:{v:18,hi:35},asat:{v:22,hi:35},ggt:{v:8,lo:9,hi:36},gly:{v:.86,lo:.7,hi:1},
 tsh:{v:2.1,lo:.4,hi:4},t4l:{v:15.8,lo:12,hi:22},crea:{v:68,lo:45,hi:84},dfg:{v:104,lo:60},uree:{v:4.9,lo:2.5,hi:7.5},hb:{v:13.4,lo:12,hi:16},ferr:{v:46,lo:15,hi:150},crp:{v:.8,hi:5},vitd:{v:24,lo:30,hi:100},ca:{v:2.38,lo:2.2,hi:2.6}}};
let bilTab='r',bilTour=false;
const bFlag=x=>x.lo!=null&&x.v<x.lo?'low':x.hi!=null&&x.v>x.hi?'high':'ok';
const bNum=v=>fr(v,Number.isInteger(v)?0:Math.abs(v)<10?2:1);
const bLab=x=>x.lo!=null&&x.hi!=null?`${bNum(x.lo)} ${T('à','to')} ${bNum(x.hi)}`:x.hi!=null?`< ${bNum(x.hi)}`:x.lo!=null?`> ${bNum(x.lo)}`:T('sans borne','no range');
function bilPanels(){if(LABS.length)return LABS;if(MODE!=='demo')return[];const d=new Date(TODAY);d.setDate(d.getDate()-7);B_DEMO.date=key(d);return[B_DEMO]}
const bilLast=()=>{const p=bilPanels();return p[p.length-1]||null};
/** Résultats du bilan regroupés par système, dans l'ordre de la visite ; les systèmes sans résultat sont omis. */
function bilGroups(p){return BSYS.map(([id,n,side])=>{const rows=Object.keys(BM).filter(k=>BM[k].s===id&&p.r[k]).map(k=>({k,...p.r[k],f:bFlag(p.r[k])}));return{id,n:T(n[0],n[1]),side,rows,out:rows.filter(r=>r.f!=='ok')}}).filter(g=>g.rows.length)}
function bilAge(p){const n=Math.round((TODAY-fromKey(p.date))/864e5);return n<=0?T('aujourd’hui','today'):n<60?T(`il y a ${n} jour${n>1?'s':''}`,`${n} day${n>1?'s':''} ago`):T(`il y a ${Math.round(n/30.4)} mois`,`${Math.round(n/30.4)} months ago`)}
const bilShort=p=>{const d=fromKey(p.date);return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`};
const bilDate=p=>{const d=fromKey(p.date);return `${d.getDate()} ${MO[d.getMonth()]} ${d.getFullYear()}`};
const bilOutChips=(gs,max)=>gs.flatMap(g=>g.out.map(r=>({g,r}))).slice(0,max).map(({g,r})=>`<button class="bl-chip" data-bgo="${g.id}"><span>${esc(T(BM[r.k].n[0],BM[r.k].n[1]))}</span><b>${bNum(r.v)}</b><small>${BM[r.k].u} · ${T('labo','lab')} ${bLab(r)}</small></button>`).join('');

/* ----- bloc de Progression : le point d'entrée ----- */
function renderBilBox(){const el=$('bilBox');if(!el)return;const p=bilLast();
 if(!p){el.innerHTML=`<h3>${T('Bilan sanguin','Blood panel')}</h3><p>${T('Une prise de sang est une photo de ta santé à un instant donné. Saisis ton dernier compte rendu pour la lire organe par organe.','A blood test is a snapshot of your health at one moment. Enter your latest report to read it organ by organ.')}</p><div class="bl-act"><button class="btn" data-bform>${T('Saisir mon premier bilan','Enter my first panel')}</button></div>`;return}
 const gs=bilGroups(p),n=gs.reduce((a,g)=>a+g.rows.length,0),o=gs.reduce((a,g)=>a+g.out.length,0),old=(TODAY-fromKey(p.date))/864e5>365;
 el.innerHTML=`<h3>${T('Bilan sanguin','Blood panel')}<small>${bilDate(p)} · ${bilAge(p)}${p.demo?' · '+T('exemple','example'):''}</small></h3>`+
  `<p>${T(`${n-o} résultat${n-o>1?'s':''} sur ${n} dans les bornes du labo.`,`${n-o} of ${n} results within the lab range.`)}${old?' '+T('Ce bilan a plus d’un an : pense à en refaire un.','This panel is over a year old: consider a new one.'):''}</p>`+
  (o?`<div class="bl-chips">${bilOutChips(gs,3)}</div>`:'')+
  `<div class="bl-act"><button class="btn" data-bopen>${T('Ouvrir le bilan','Open the panel')}</button><button class="btn ghost" data-bform>${T('Saisir un bilan','Enter a panel')}</button></div>`}

/* ----- vue Bilan ----- */
let bilHome=null;
function openBil(focus){const p=bilLast();if(!p)return;const dlg=$('bilDlg'),cvs=$('gl');
 if(!BIL.on){bilHome={parent:cvs.parentNode,next:cvs.nextSibling};$('bilHolo').prepend(cvs);BIL.on=true;dlg.showModal()}
 BIL.focus=focus||null;bilTour=false;bilTab='r';bilRender();if(holoResize)holoResize()}
function closeBil(){if(!BIL.on)return;const cvs=$('gl');BIL.on=false;BIL.focus=null;
 if(bilHome)bilHome.parent.insertBefore(cvs,bilHome.next);if($('bilDlg').open)$('bilDlg').close();
 if(holoResize)holoResize();if(typeof colorOrgans==='function')colorOrgans()}
function bilGo(id,tour){BIL.focus=id;bilTab='r';if(tour!==undefined)bilTour=tour;bilRender()}
function bilPick(sys){if(!sys)return;const gs=bilGroups(bilLast());if(gs.some(g=>g.id===sys))bilGo(sys,false)}
/** Couleur des organes en vue Bilan : ambre si un résultat du système est hors bornes, clair sinon, gris sans donnée. */
function bilColors(mats){const p=bilLast();if(!p)return;const st={};bilGroups(p).forEach(g=>st[g.id]=g.out.length?'mix':'pos');
 for(const id in mats){const m=mats[id];m.uniforms.uC.value.set(COL[st[id]||'neu']);m.uniforms.uI.value=BIL.focus?(id===BIL.focus?1.3:.28):st[id]?.8:.35}}
function bilRender(){const p=bilLast();if(!p){closeBil();return}
 const gs=bilGroups(p),n=gs.reduce((a,g)=>a+g.rows.length,0),o=gs.reduce((a,g)=>a+g.out.length,0),i=gs.findIndex(g=>g.id===BIL.focus),g=gs[i];
 const back=(lab,attr)=>`<button class="bl-back" ${attr}><svg class="i" aria-hidden="true"><use href="#i-l"/></svg>${lab}</button>`;
 $('bilHolo').classList.toggle('org',!!g);$('bilOv').innerHTML='';
 if(!g){BIL.focus=null;
  $('bilTop').innerHTML=`<div class="bl-bar">${back(T('Progression','Progress'),'data-bclose')}<small>${bilShort(p)} · ${bilAge(p)}</small></div>`+
   `<h2 id="bilH">${T(`${n-o} résultat${n-o>1?'s':''} sur ${n}`,`${n-o} of ${n} results`)} <em>${T('dans les bornes.','within range.')}</em></h2>`+
   `<div class="bl-leg"><span class="mix"><i></i>${o} ${T('hors bornes','out of range')}</span><span class="pos"><i></i>${n-o} ${T('dans les bornes','within range')}</span>${p.demo?`<span>${T('Valeurs d’exemple','Example values')}</span>`:''}</div>`;
  $('bilLabs').innerHTML=gs.map(x=>`<button class="bl-lab ${x.side} ${x.out.length?'mix':'pos'}" data-bgo="${x.id}"><b>${esc(x.n)}</b><span>${x.out.length?`${x.out.length} ${T('hors bornes','out of range')}`:T('Dans les bornes','Within range')}</span></button>`).join('');
  $('bilSheet').innerHTML=(o?`<h3>${T('À regarder en premier','Look at these first')}</h3><div class="bl-chips" style="margin:0">${bilOutChips(gs,3)}</div><p class="sm">${T('Un chiffre hors bornes n’est pas toujours un signal d’alerte. Touche un organe pour voir ce qu’il veut dire.','An out-of-range number is not always a warning. Tap an organ to see what it means.')}</p>`
    :`<h3>${T('Tout est dans les bornes du labo','Everything is within the lab range')}</h3><p class="sm">${T('Touche un organe pour voir le détail de ses résultats.','Tap an organ to see its results in detail.')}</p>`)+
   `<div class="bl-nav" style="grid-template-columns:1fr 1.6fr"><button class="btn ghost" data-bform>${T('Corriger','Edit')}</button><button class="btn" data-btour>${T('Lancer la visite guidée','Start the guided tour')}</button></div>`}
 else{const prev=gs[i-1],next=gs[i+1];
  $('bilTop').innerHTML=`<div class="bl-bar">${back(T('Carte du corps','Body map'),'data-bhome')}<small>${bilTour?T('VISITE','TOUR'):T('ORGANE','ORGAN')} ${i+1} / ${gs.length}</small></div><div class="bl-steps">${gs.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div>`;
  $('bilLabs').innerHTML='';
  const rows=g.rows.map(r=>{const m=BM[r.k],c=r.f==='ok'?'':'style="--c:var(--mix)"';let bar='<span></span>';
   if(r.lo!=null||r.hi!=null){const sp=r.lo!=null&&r.hi!=null?r.hi-r.lo:null,mn=sp!=null?r.lo-sp*.35:r.hi!=null?0:r.lo*.4,mx=sp!=null?r.hi+sp*.35:r.hi!=null?r.hi*1.45:r.lo*2.2,X=v=>Math.max(3,Math.min(97,(v-mn)/(mx-mn)*100));
    bar=`<div class="bl-rng" ${c}><i style="left:${r.lo!=null?X(r.lo):0}%;right:${r.hi!=null?100-X(r.hi):0}%"></i><u style="left:${X(r.v)}%"></u></div>`}
   return `<div class="bl-row" ${c}><div><b>${esc(T(m.n[0],m.n[1]))}</b><small>${T('Labo','Lab')} ${bLab(r)}</small></div>${bar}<output>${bNum(r.v)} <span>${m.u}</span></output></div>`}).join('');
  const sens=g.rows.map(r=>{const m=BM[r.k];return `<p><b style="color:var(--ink);font-weight:600">${esc(T(m.n[0],m.n[1]))}.</b> ${T(m.m[0],m.m[1])}${r.f==='ok'?'':` <span style="color:var(--mix)">${r.f==='low'?T('Ta valeur est sous la borne du labo.','Your value is below the lab range.'):T('Ta valeur est au-dessus de la borne du labo.','Your value is above the lab range.')}</span>`}</p>`}).join('');
  const hab=(g.out.length?`<p>${T('Un résultat hors bornes se discute avec ton médecin, compte rendu en main : c’est lui qui décide s’il faut agir.','An out-of-range result is something to discuss with your doctor, report in hand: they decide whether to act.')}</p>`:`<p>${T('Rien à corriger ici : tes résultats sont dans les bornes du labo.','Nothing to correct here: your results are within the lab range.')}</p>`)+
   `<p class="sm">${T('Les conseils d’habitudes et de compléments par analyse, avec leur niveau de preuve, arrivent dans une prochaine version.','Habit and supplement advice per test, with evidence grades, comes in a later version.')}</p>`;
  const tab=(k,l)=>`<button role="tab" aria-selected="${bilTab===k}" data-btab="${k}">${l}</button>`;
  $('bilSheet').innerHTML=`<div class="bl-name ${g.out.length?'mix':'pos'}"><b id="bilH">${esc(g.n)}</b><span>${g.out.length?`${g.out.length} ${T('hors bornes','out of range')} · `:''}${g.rows.length-g.out.length} ${T('dans les bornes','within range')}</span></div>`+
   `<div class="bl-tabs" role="tablist">${tab('r',T('Résultats','Results'))}${tab('m',T('Sens','Meaning'))}${tab('h',T('Habitudes','Habits'))}</div>`+
   `<div>${bilTab==='r'?rows:bilTab==='m'?`<div style="display:grid;gap:12px">${sens}</div>`:`<div style="display:grid;gap:12px">${hab}</div>`}</div>`+
   `<div class="bl-nav"><button class="btn ghost" ${prev?`data-bgo="${prev.id}"`:'data-bhome'}>${prev?T('Retour','Back'):T('Carte','Map')}</button><button class="btn" ${next?`data-bgo="${next.id}"`:'data-bhome'}>${next?T('Suivant : ','Next: ')+esc(next.n):T('Terminer','Finish')}</button></div>`}
 if(typeof colorOrgans==='function')colorOrgans()}
/** Appelé à chaque image en vue Bilan : place les étiquettes de la carte du corps et leurs filets. */
function bilDraw(tmp){const box=$('bilLabs'),ovb=$('bilOv');if(BIL.focus||!box.children.length){if(ovb.innerHTML)ovb.innerHTML='';return}
 const W=box.clientWidth||$('bilHolo').clientWidth,H=$('bilHolo').clientHeight,cols={l:[],r:[]};
 for(const el of box.children){const[x,y]=proj(el.dataset.bgo,tmp);cols[el.classList.contains('l')?'l':'r'].push({el,x,y})}
 let h='';for(const k of['l','r']){const c=cols[k].sort((a,b)=>a.y-b.y);c.forEach((p,j)=>{p.ly=Math.max(p.y,30,j?c[j-1].ly+62:-1e9)});
  for(let j=c.length-1;j>=0;j--){const lim=j===c.length-1?H-30:c[j+1].ly-62;if(c[j].ly>lim)c[j].ly=lim}
  if(bilDraw.w!==W||!bilDraw.lw){bilDraw.w=W;bilDraw.lw=box.firstElementChild.offsetWidth+8}const lw=bilDraw.lw,edge=k==='l'?lw:W-lw;c.forEach(p=>{p.el.style.top=p.ly+'px';const col=p.el.classList.contains('mix')?COL.mix:COL.pos,ex=k==='l'?edge+16:edge-16;
   h+=`<path d="M${p.x.toFixed(1)},${p.y.toFixed(1)} L${ex},${p.ly.toFixed(1)} L${edge},${p.ly.toFixed(1)}" fill="none" stroke="${col}" stroke-width="1" opacity=".7"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6.5" fill="${col}" opacity=".16"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.5" fill="${col}"/>`})}
 ovb.innerHTML=h}

/* ----- saisie d'un bilan ----- */
function openBilForm(){const p=bilLast(),src=p&&!p.demo?p:null,num=v=>v==null?'':String(v).replace('.',LG==='en'?'.':',');
 $('bilFBody').innerHTML=`<div class="bl-fh"><label>${T('Date du prélèvement','Sample date')} <input type="date" id="bfDate" value="${src?src.date:TK}" max="${TK}" required></label><label>${T('Laboratoire','Laboratory')} <input id="bfLab" maxlength="60" value="${esc(src&&src.lab||'')}" style="width:9em"></label></div>`+
  `<p class="cfh" style="margin:10px 0 0">${T('Remplis seulement les analyses de ton compte rendu. Les bornes pré-remplies sont des valeurs usuelles : remplace-les par celles de ton labo.','Fill in only the tests on your report. The pre-filled ranges are usual values: replace them with your lab’s.')}</p>`+
  `<div class="bl-fc"><span></span><span>${T('valeur','value')}</span><span>min</span><span>max</span></div>`+
  BSYS.map(([id,n])=>`<h3>${T(n[0],n[1])}</h3>`+Object.keys(BM).filter(k=>BM[k].s===id).map(k=>{const m=BM[k],x=src&&src.r[k],nm=esc(T(m.n[0],m.n[1]));
   return `<div class="bl-f" data-bk="${k}"><div>${nm}<small>${m.u}</small></div><input inputmode="decimal" data-bv aria-label="${nm}, ${T('valeur','value')}" value="${num(x&&x.v)}"><input class="b" inputmode="decimal" data-blo aria-label="${nm}, ${T('borne basse','lower bound')}" value="${num(x?x.lo:m.lo)}"><input class="b" inputmode="decimal" data-bhi aria-label="${nm}, ${T('borne haute','upper bound')}" value="${num(x?x.hi:m.hi)}"></div>`}).join('')).join('');
 $('bilFErr').textContent='';$('bilForm').showModal()}
/** Lit le formulaire : renvoie le bilan, ou un message d'erreur. Seules les analyses avec une valeur sont gardées. */
function readBilForm(){const P=s=>{s=String(s).trim().replace(',','.');if(!s)return null;const v=Number(s);return Number.isFinite(v)&&v>=0?v:NaN},r={};
 for(const row of $('bilFBody').querySelectorAll('[data-bk]')){const v=P(row.querySelector('[data-bv]').value);if(v===null)continue;const lo=P(row.querySelector('[data-blo]').value),hi=P(row.querySelector('[data-bhi]').value),nm=T(BM[row.dataset.bk].n[0],BM[row.dataset.bk].n[1]);
  if([v,lo,hi].some(Number.isNaN))return{error:T(`${nm} : un nombre n’est pas lisible.`,`${nm}: a number cannot be read.`)};if(lo!=null&&hi!=null&&lo>hi)return{error:T(`${nm} : la borne basse dépasse la borne haute.`,`${nm}: the lower bound is above the upper bound.`)};
  r[row.dataset.bk]={v,...(lo!=null?{lo}:{}),...(hi!=null?{hi}:{})}}
 const date=$('bfDate').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>TK)return{error:T('La date n’est pas valide.','The date is not valid.')};
 if(!Object.keys(r).length)return{error:T('Saisis au moins une valeur.','Enter at least one value.')};
 const lab=$('bfLab').value.trim();return{panel:{date,...(lab?{lab}:{}),r}}}
async function saveBilForm(){const f=readBilForm(),err=$('bilFErr');if(f.error){err.textContent=f.error;return}
 if(MODE==='live'){try{const res=await fetch('/api/labs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({panel:f.panel})}),j=await res.json();if(!res.ok){err.textContent=j.error||T('L’enregistrement a échoué.','Saving failed.');return}LABS=j.labs}
  catch(e){err.textContent=T('Pas de connexion : le bilan n’est pas enregistré.','No connection: the panel is not saved.');return}}
 else LABS=[...LABS.filter(x=>x.date!==f.panel.date),f.panel].sort((a,b)=>a.date.localeCompare(b.date));
 $('bilForm').close();renderBilBox();if(BIL.on)bilRender()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-bopen],[data-bform],[data-bgo],[data-bclose],[data-bhome],[data-btour],[data-btab],[data-bfclose],[data-bfsave]');if(!t)return;const d=t.dataset;
 if('bopen'in d)openBil();else if('bform'in d)openBilForm();else if('bclose'in d)closeBil();else if('bhome'in d)bilGo(null,false);
 else if('btour'in d){const g=bilGroups(bilLast())[0];if(g)bilGo(g.id,true)}
 else if('bgo'in d){if(!BIL.on)openBil(d.bgo);else bilGo(d.bgo)}
 else if('btab'in d){bilTab=d.btab;bilRender()}else if('bfclose'in d)$('bilForm').close();else if('bfsave'in d)saveBilForm()});
document.addEventListener('DOMContentLoaded',()=>{const d=$('bilDlg');if(d)d.addEventListener('close',closeBil)});
