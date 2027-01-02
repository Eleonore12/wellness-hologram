/* Nutrition : repas notés avec Claude, totaux, objectifs, conseils calculés sur place. L'affichage est dans nutrition-ui.js.
   Les textes du coach viennent de Claude quand ils sont à jour ; sinon l'app calcule ses propres propositions. */
const NUT={meals:[],notes:{},weeks:[],t:null,months:new Set(),demo:false};
const NK=['kcal','prot','carbs','fat','fib'];
const SHK={kcal:171,prot:22,carbs:0,fat:0,fib:0};
const nuR=(k,v)=>k==='kcal'?Math.round(v):Math.round(v*10)/10;
const nuSum=a=>Object.fromEntries(NK.map(k=>[k,nuR(k,a.reduce((s,x)=>s+(x[k]||0),0))]));
const mealT=m=>nuSum(m.items);
const nuMeals=k=>NUT.meals.filter(m=>m.day===k).sort((a,b)=>a.time<b.time?-1:1);
const nuShakes=k=>(DAYS[k]&&DAYS[k].checks&&DAYS[k].checks.shake)||0;
/** Totaux d'un jour : les repas notés et le shake coché ; à défaut, la capture Foodvisor. */
function nuTot(k){const ms=nuMeals(k),n=nuShakes(k),d=DAYS[k],f=d&&d.food;
 if(ms.length)return{...nuSum([...ms.map(mealT),...Array(Math.round(n)).fill(SHK)]),src:'holo'};
 if(f&&f.src!=='holo')return{...nuSum([f]),src:'fv'};
 return n?{...nuSum(Array(Math.round(n)).fill(SHK)),src:'shake'}:null}
const nuBase=()=>({...FT,adjust:true,...(NUT.t||{})});
/** Course, cardio ou longue séance : 30 g de glucides de plus (même règle que lib/nutrition.ts). */
const nuLong=k=>((DAYS[k]&&DAYS[k].sessions)||[]).some(s=>s.min>=15&&(['course','cardio','hiit'].includes(s.type)||s.min>=60));
function nuGoal(k){const t=nuBase();return t.adjust&&nuLong(k)?{...t,carbs:t.carbs+30,kcal:t.kcal+120}:t}
function nuLeft(k){const t=nuTot(k)||nuSum([]),g=nuGoal(k);return Object.fromEntries(NK.map(x=>[x,Math.max(0,Math.round(g[x]-t[x]))]))}
/** Un objectif compte comme tenu à partir de 90 %. */
const nuHeld=(k,x)=>{const t=nuTot(k);return!!t&&t.src!=='shake'&&t[x]>=nuGoal(k)[x]*.9};
/** Les repas alimentent aussi Cockpit. Une capture Foodvisor du même jour reste prioritaire : c'est le filet de sécurité. */
function nuSync(){for(const k in DAYS){const d=DAYS[k],ms=nuMeals(k);if(d.food&&d.food.src!=='holo')continue;
 if(ms.length){const t=nuTot(k);d.food={kcal:t.kcal,prot:t.prot,carbs:t.carbs,fat:t.fat,fib:t.fib,src:'holo',at:ms[ms.length-1].at}}else if(d.food)d.food=null;else continue;
 if(d.saved)d.saved.food=JSON.stringify(d.food)}}
function nuLoad(N){NUT.meals=(N&&N.meals)||[];NUT.notes=Object.fromEntries(((N&&N.notes)||[]).map(n=>[n.day,n]));NUT.weeks=(N&&N.weeks)||[];NUT.t=(N&&N.targets)||null;NUT.months=new Set((N&&N.months)||[]);NUT.demo=false;if(NUT.t)for(const k of NK)FT[k]=NUT.t[k];nuSync()}
function nuAddMonth(r){NUT.months.add(r.month);NUT.meals=[...NUT.meals.filter(m=>!m.day.startsWith(r.month)),...r.meals];r.notes.forEach(n=>{NUT.notes[n.day]=n});nuSync()}
function nuPut(m){NUT.meals=[...NUT.meals.filter(x=>x.id!==m.id),m];nuSync()}
function nuDrop(id){NUT.meals=NUT.meals.filter(x=>x.id!==id);nuSync()}
/** Le conseil de Claude n'est montré comme actuel que s'il a été écrit après le dernier changement de repas. */
function nuNote(k){const n=NUT.notes[k];if(!n)return null;const last=nuMeals(k).map(m=>m.at).sort().pop();return{...n,fresh:!last||n.at>=last}}

/* ---------- propositions calculées sur place ---------- */
const nuNrm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe');
const FISH=/saumon|sardine|maquereau|hareng|anchois|truite|salmon|mackerel|herring|anchov|trout/,PULSE=/lentil|pois chiche|haricots? (rouge|blanc|noir)|feve|edamame|houmous|hummus|dahl|dal\b|falafel|chickpea|kidney bean|white bean|black bean|chili/;
const nuHas=(k,re)=>nuMeals(k).some(m=>re.test(nuNrm(m.name+' '+m.items.map(i=>i.name).join(' '))));
const nuFish=()=>gDays(gMon(TK)).filter(k=>k<=TK&&nuHas(k,FISH)).length;
/* p, f, c : protéines, fibres, calories d'une portion courante, arrondies · w : mots qui signalent une répétition · g : genre */
const DISH=[
 {n:['Saumon, lentilles, brocoli','Salmon, lentils, broccoli'],p:48,f:20,c:550,w:/saumon|salmon|lentil/,g:'cook',fish:1},
 {n:['Omelette, pois chiches, pain complet, framboises','Omelette, chickpeas, wholegrain bread, raspberries'],p:39,f:21,c:660,w:/omelet|oeuf|egg|pois chiche|chickpea/,g:'quick'},
 {n:['Dahl de lentilles, tofu, riz complet','Lentil dahl, tofu, brown rice'],p:37,f:16,c:645,w:/dahl|tofu|lentil/,g:'order'},
 {n:['Sardines, haricots blancs, tomates, pain complet','Sardines, white beans, tomatoes, wholegrain bread'],p:49,f:18,c:600,w:/sardine|haricots blancs|white bean/,g:'quick',fish:1},
 {n:['Poulet, quinoa, légumes rôtis','Chicken, quinoa, roasted vegetables'],p:58,f:12,c:665,w:/poulet|chicken|quinoa/,g:'cook'},
 {n:['Poke bowl saumon et edamame','Salmon and edamame poke bowl'],p:35,f:8,c:650,w:/poke|saumon|salmon|edamame/,g:'order',fish:1},
 {n:['Chili au bœuf et haricots rouges, riz','Beef and kidney bean chili, rice'],p:47,f:17,c:600,w:/chili|boeuf|beef/,g:'cook'},
 {n:['Skyr, avoine, framboises, chia','Skyr, oats, raspberries, chia'],p:31,f:15,c:385,w:/skyr|avoine|oats/,g:'quick'},
 {n:['Tofu sauté, soba, brocoli, edamame','Stir-fried tofu, soba, broccoli, edamame'],p:41,f:12,c:600,w:/tofu|soba|nouille|noodle/,g:'cook'},
 {n:['Assiette falafels, houmous, crudités','Falafel plate, hummus, raw vegetables'],p:22,f:16,c:690,w:/falafel|houmous|hummus/,g:'order'},
 {n:['Dinde, pâtes complètes, épinards, parmesan','Turkey, wholewheat pasta, spinach, parmesan'],p:52,f:13,c:560,w:/dinde|turkey|pates|pasta/,g:'quick'},
 {n:['Cabillaud, pommes de terre, haricots verts','Cod, potatoes, green beans'],p:38,f:12,c:480,w:/cabillaud|cod\b|pommes de terre|potato/,g:'cook'},
 {n:['Skyr et framboises','Skyr and raspberries'],p:18,f:8,c:155,w:/skyr/,g:'quick',s:1},
 {n:['Un bol d’edamames','A bowl of edamame'],p:17,f:8,c:180,w:/edamame/,g:'order',s:1},
 {n:['Une pomme et une poignée d’amandes','An apple and a handful of almonds'],p:6,f:7,c:245,w:/pomme\b|apple|amande|almond/,g:'quick',s:1},
 {n:['2 œufs durs et pain de seigle','2 hard-boiled eggs and rye crispbread'],p:16,f:4,c:230,w:/oeuf|egg/,g:'cook',s:1}];
const DWHY={cook:['À cuisiner quand tu as un peu de temps.','To cook when you have a little time.'],quick:['Prêt en 10 minutes environ.','Ready in about 10 minutes.'],order:['Facile à commander.','Easy to order.']};
function nuOptions(k){const L=nuLeft(k),small=L.kcal<350,eaten=nuNrm(nuMeals(k).concat(nuMeals(key(addD(fromKey(k),-1)))).map(m=>m.name+' '+m.items.map(i=>i.name).join(' ')).join(' ')),fish=!nuFish();
 if(L.prot<8&&L.fib<4)return[];
 const sc=DISH.filter(d=>small?d.s:!d.s).map((d,i)=>{const a=L.prot>=8?1:0,b=L.fib>=4?1:0;return{d,i,s:(a*Math.min(1,d.p/Math.max(1,L.prot))+b*Math.min(1,d.f/Math.max(1,L.fib)))/(a+b)-Math.max(0,d.c-L.kcal)/(small?900:500)-(d.w.test(eaten)?.25:0)+(fish&&d.fish?.15:0)}}).sort((x,y)=>y.s-x.s||x.i-y.i),out=[];
 const two=x=>x.d.fish&&out.some(o=>o.d.fish);for(const x of sc)if(out.length<3&&!two(x)&&!out.some(o=>o.d.g===x.d.g))out.push(x);for(const x of sc)if(out.length<3&&!two(x)&&!out.includes(x))out.push(x);
 return out.sort((x,y)=>y.s-x.s).map(({d})=>({name:T(...d.n),prot:d.p,fib:d.f,kcal:d.c,why:fish&&d.fish?T('Tu n’as pas encore noté de poisson gras cette semaine.','You have not logged oily fish this week yet.'):d.s?'':T(...DWHY[d.g])}))}
/** La journée est finie : dîner noté, ou il est tard. */
function nuDone(k){if(k!==TK)return true;const h=new Date().getHours();return h>=22||nuMeals(k).some(m=>m.time>='18:30'&&mealT(m).kcal>=300)}
/** Verdict en deux temps : [constat, suite]. */
function nuHead(k){const t=nuTot(k),L=nuLeft(k),P=L.prot>=8,F=L.fib>=4,g=nuGoal(k);
 if(k===TK&&!nuDone(k)){if(!t||t.src==='shake')return[T('Rien de noté aujourd’hui.','Nothing logged today.'),T('Commence par un repas avec environ 30 g de protéines.','Start with a meal that has about 30 g of protein.')];
  return[T(`${fr(t.prot)} g de protéines, ${fr(t.fib)} g de fibres.`,`${fr(t.prot)} g of protein, ${fr(t.fib)} g of fibre.`),P&&F?T('La suite doit apporter les deux.','The rest of the day needs both.'):P?T('Il reste surtout des protéines à trouver.','Mostly protein left to find.'):F?T('Il reste surtout des fibres à trouver.','Mostly fibre left to find.'):T('Objectifs atteints.','Goals reached.')]}
 if(!t||t.src==='shake')return[k===TK?T('Aucun repas noté aujourd’hui.','No meal logged today.'):T('Aucun repas noté ce jour-là.','No meal logged that day.'),''];
 const a=nuHeld(k,'prot'),b=nuHeld(k,'fib');
 if(t.kcal<g.kcal*.7)return[T('Petite journée côté assiette.','A light day of eating.'),T(`${fr(t.kcal)} kcal notées sur ${fr(g.kcal)}.`,`${fr(t.kcal)} kcal logged out of ${fr(g.kcal)}.`)];
 return a&&b?[T('Protéines et fibres tenues.','Protein and fibre both reached.'),T('Belle journée.','A good day.')]:a?[T('Protéines tenues.','Protein reached.'),T(`Fibres à monter : ${fr(t.fib)} g sur ${fr(g.fib)}.`,`More fibre needed: ${fr(t.fib)} g out of ${fr(g.fib)}.`)]:b?[T('Fibres tenues.','Fibre reached.'),T(`Protéines à monter : ${fr(t.prot)} g sur ${fr(g.prot)}.`,`More protein needed: ${fr(t.prot)} g out of ${fr(g.prot)}.`)]:[T('Protéines et fibres sous l’objectif.','Protein and fibre under target.'),T('Demain se rattrape au premier repas.','Tomorrow starts with the first meal.')]}
const nuSplit=s=>{const m=/^(.+?[.!?])\s+(.+)$/.exec(s);return m?[m[1],m[2]]:[s,'']};
/** Conseil pour le lendemain, d'après la prochaine séance prévue. */
function nuTomorrow(){const tm=key(addD(TODAY,1)),L=nuLeft(TK);let f=null;try{f=nextAdvice().first}catch(e){}
 if(f&&f.day===tm&&f.k==='force')return{title:T('Musculation : 30 g de protéines dès le premier repas','Strength training: 30 g of protein at the first meal'),text:T('Et un repas ou un shake avec des protéines dans les heures qui suivent la séance.','And a meal or shake with protein in the hours after the session.')};
 if(f&&f.day===tm&&f.k!=='repos')return{title:T('Cardio prévu : mets les glucides au repas d’avant','Cardio planned: put carbs in the meal before'),text:T('Riz, pâtes ou pommes de terre. Une banane une heure avant si tu as faim.','Rice, pasta or potatoes. A banana an hour before if you are hungry.')};
 if(L.fib>=8)return{title:T('Des légumineuses à un des deux repas','Pulses at one of your two meals'),text:T('150 g de lentilles ou de pois chiches cuits apportent environ 12 g de fibres.','150 g of cooked lentils or chickpeas bring about 12 g of fibre.')};
 return{title:T('Garde 30 g de protéines par repas, même sans sport','Keep 30 g of protein per meal, even without training'),text:T('Le muscle se construit aussi les jours de repos.','Muscle is built on rest days too.')}}

/* ---------- semaine ---------- */
function nuWeek(mon){const ks=gDays(mon).filter(k=>k<=TK),ds=ks.map(k=>({k,t:nuTot(k),sp:((DAYS[k]&&DAYS[k].sessions)||[]).filter(s=>s.min>=15),pulse:nuHas(k,PULSE)})).map(d=>({...d,ok:!!d.t&&d.t.src!=='shake'&&!(d.k===TK&&!nuDone(TK))})),
  on=ds.filter(d=>d.ok),avg=(a,x)=>a.length?a.reduce((s,d)=>s+d.t[x],0)/a.length:null;
 return{mon,ds,on,prot:avg(on,'prot'),fib:avg(on,'fib'),kcal:avg(on,'kcal'),pOk:on.filter(d=>nuHeld(d.k,'prot')).length,fOk:on.filter(d=>nuHeld(d.k,'fib')).length,avg}}
/** Constats tirés des chiffres, sans interprétation : seulement quand il y a au moins deux jours de chaque côté. */
function nuFacts(w){const out=[],g=nuBase(),sp=w.on.filter(d=>d.sp.length),re=w.on.filter(d=>!d.sp.length),pu=w.on.filter(d=>d.pulse),np=w.on.filter(d=>!d.pulse&&d.t.src==='holo');
 if(sp.length>1&&re.length>1){const a=w.avg(sp,'prot'),b=w.avg(re,'prot');if(Math.abs(a-b)>=12)out.push(a>b?[T('Sans sport, moins de protéines','Less protein without training'),T(`${fr(b)} g en moyenne les jours sans séance, contre ${fr(a)} g les jours de sport. Le muscle se construit aussi au repos.`,`${fr(b)} g on average on days without a session, against ${fr(a)} g on training days. Muscle is built at rest too.`)]:[T('Les jours de sport, moins de protéines','Less protein on training days'),T(`${fr(a)} g en moyenne les jours de séance, contre ${fr(b)} g les autres jours. C’est là qu’elles servent le plus.`,`${fr(a)} g on average on training days, against ${fr(b)} g on other days. That is when they help most.`)])}
 if(pu.length>1&&np.length>1){const a=w.avg(pu,'fib'),b=w.avg(np,'fib');if(a-b>=4)out.push([T('Les légumineuses font la différence','Pulses make the difference'),T(`${fr(a)} g de fibres les jours où tu en manges, ${fr(b)} g les autres.`,`${fr(a)} g of fibre on days you eat them, ${fr(b)} g on the others.`)])}
 const low=w.on.filter(d=>d.sp.length&&d.t.kcal<g.kcal*.75);if(low.length>1)out.push([T('Peu mangé les jours de séance','Little food on training days'),T(`${low.length} jours de sport sous 75 % de ton objectif de calories. La récupération en souffre.`,`${low.length} training days under 75% of your calorie target. Recovery suffers.`)]);
 if(!out.length&&w.on.length>1&&w.fib<g.fib*.9)out.push([T('Les fibres restent à monter','Fibre still has to go up'),T(`${fr(w.fib)} g par jour en moyenne, pour un objectif de ${fr(g.fib)} g.`,`${fr(w.fib)} g a day on average, for a target of ${fr(g.fib)} g.`)]);
 return out.slice(0,3)}

/* ---------- qualité ---------- */
/* Cinq repères notés de 1 à 3 par Claude. Les notes d'ensemble et la variété sont calculées ici (même calcul que lib/meals.ts). */
const QK=['fats','protein','carbs','processing','vegetables'];
const qName=k=>({fats:T('Bonnes graisses','Good fats'),protein:T('Protéines','Protein'),carbs:T('Glucides','Carbs'),processing:T('Peu transformé','Minimally processed'),vegetables:T('Légumes','Vegetables')}[k]);
const qLvl=(k,n)=>n>=3?T('Excellent','Excellent'):n===2?T('Bien','Good'):k==='vegetables'||k==='protein'?T('À compléter','Add more'):T('À améliorer','To improve');
const qWord=s=>s>=2.7?T('Excellent','Excellent'):s>=2.3?T('Très bon','Very good'):s>=1.8?T('Bon','Good'):T('À améliorer','To improve');
const qScore=m=>{const v=Object.values(m.quality.marks).map(x=>x.n);return v.reduce((a,b)=>a+b,0)/v.length};
/** Qualité d'un groupe de repas : chaque repère est la moyenne des repas, les plus copieux comptant davantage. */
function qMix(ms){const on=ms.filter(m=>m.quality);if(!on.length)return null;const marks=[];
 for(const k of QK){const a=on.filter(m=>m.quality.marks[k]);if(!a.length)continue;const w=m=>Math.max(1,mealT(m).kcal);marks.push({k,v:a.reduce((s,m)=>s+m.quality.marks[k].n*w(m),0)/a.reduce((s,m)=>s+w(m),0)})}
 return{n:on.length,of:ms.length,marks:marks.map(x=>({...x,n:Math.max(1,Math.min(3,Math.round(x.v)))})),s:marks.reduce((s,x)=>s+x.v,0)/marks.length}}
const nuQual=k=>qMix(nuMeals(k));
/** Ce qui ressort de la journée : le meilleur repère, et le plus faible s'il reste une marge. */
function qDay(q){const s=[...q.marks].sort((a,b)=>b.v-a.v),b=s[0],l=s[s.length-1];if(l.n===3)return T('Tous les repères sont au plus haut.','Every marker is at its best.');
 const lo=qName(l.k).toLowerCase();return b.n>=2&&b.v-l.v>.2?T(`Point fort : ${qName(b.k).toLowerCase()}. `,`Strong point: ${qName(b.k).toLowerCase()}. `)+T(`Marge de progrès : ${lo}.`,`Room to improve: ${lo}.`):T(`Marge de progrès : ${lo}.`,`Room to improve: ${lo}.`)}
const plKey=s=>nuNrm(s).split(/[\s-]+/).map(w=>w.length>3?w.replace(/[sx]$/,''):w).join(' ').trim();
function nuPlants(ks){const by=new Map();ks.forEach(k=>nuMeals(k).forEach(m=>m.items.forEach(i=>(i.plants||[]).forEach(p=>{if(!by.has(plKey(p)))by.set(plKey(p),p)}))));return[...by.values()]}
/** Le repère qui manque le plus souvent dans les vrais repas de la semaine, et à quel moment de la journée. */
function qWeak(ks){const ms=ks.flatMap(nuMeals).filter(m=>m.quality&&mealT(m).kcal>=300);if(ms.length<4)return null;
 const c=QK.map(k=>{const a=ms.filter(m=>m.quality.marks[k]),low=a.filter(m=>m.quality.marks[k].n===1);return{k,of:a.length,low}}).sort((a,b)=>b.low.length-a.low.length)[0];if(c.low.length<2)return null;
 const am=c.low.filter(m=>m.time<'16:00').length,pm=c.low.length-am,w=am>=2*pm&&am>1?T(', surtout le midi',', mostly at lunch'):pm>=2*am&&pm>1?T(', surtout le soir',', mostly at dinner'):'';
 const n=qName(c.k),vg=c.k==='vegetables'||c.k==='protein';return{t:vg?T(`${n} à compléter${w}`,`${n} to add${w}`):T(`${n} : à améliorer${w}`,`${n} to improve${w}`),x:T(`${c.low.length} repas sur ${c.of} cette semaine-là.`,`${c.low.length} meals out of ${c.of} that week.`)}}

/* ---------- repas ---------- */
const nuScale=(i,g)=>{const q=i.g?g/i.g:1;return{...i,g,...Object.fromEntries(NK.map(k=>[k,nuR(k,i[k]*q)]))}};
/** Séance proche d'un repas : avant (dans les 3 h qui suivent) ou après (finie depuis moins de 3 h). */
function nuNear(m){const t=mins(m.time),ss=((DAYS[m.day]&&DAYS[m.day].sessions)||[]).filter(s=>s.min>=15);
 const a=ss.find(s=>mins(s.time)>=t&&mins(s.time)-t<=180);if(a)return{w:'before',s:a};const b=ss.find(s=>t>=mins(s.time)+s.min-5&&t-mins(s.time)-s.min<=180);return b?{w:'after',s:b}:null}
function nuEffects(m){const t=mealT(m),g=nuGoal(m.day),dose=Math.round(.4*WEIGHT),n=nuNear(m),wn=n?n.w==='before'?T(` Ta séance de ${hh(n.s.time)} en profite.`,` Your ${n.s.time} session benefits from it.`):T(' C’est juste après ta séance, au bon moment.',' It comes right after your session, at the right time.'):'',pc=Math.round(t.fib/g.fib*100);
 return[[T('Muscles','Muscles'),t.prot>=dose?T(`${fr(t.prot)} g de protéines : au-dessus des ${dose} g environ qui suffisent, par repas, à bien lancer la construction du muscle.`,`${fr(t.prot)} g of protein: above the ${dose} g or so per meal that is enough to get muscle building going.`)+wn:T(`${fr(t.prot)} g de protéines, sous le repère d’environ ${dose} g par repas.`,`${fr(t.prot)} g of protein, under the reference of about ${dose} g per meal.`)],
  [T('Intestin','Gut'),T(`${fr(t.fib)} g de fibres, soit ${pc} % de ton objectif du jour.`,`${fr(t.fib)} g of fibre, ${pc}% of your daily target.`)+(pc>=40?T(' Un vrai repas pour ton microbiote.',' A proper meal for your microbiota.'):'')],
  [T('Énergie','Energy'),t.carbs>=45?T(`${fr(t.carbs)} g de glucides pour recharger tes réserves.`,`${fr(t.carbs)} g of carbs to refill your stores.`)+(n&&n.w==='before'&&t.prot<dose?wn:''):T(`${fr(t.carbs)} g de glucides seulement`,`Only ${fr(t.carbs)} g of carbs`)+(n&&n.w==='before'?T(', c’est peu avant une séance.',', which is low before a session.'):T(' : bien pour une journée calme.',': fine for a quiet day.'))]]}
/** Repas à reprendre en un geste : les plus mangés d'abord, puis les plus récents. */
function nuAgain(q){const by=new Map();NUT.meals.slice().sort((a,b)=>(a.day+a.time)<(b.day+b.time)?1:-1).forEach(m=>{const k=nuNrm(m.name);if(!by.has(k))by.set(k,{m,n:0});by.get(k).n++});
 const s=q?nuNrm(q):'';return[...by.values()].filter(x=>!s||nuNrm(x.m.name+' '+x.m.items.map(i=>i.name).join(' ')).includes(s)).sort((a,b)=>b.n-a.n||((a.m.day+a.m.time)<(b.m.day+b.m.time)?1:-1)).slice(0,s?12:5)}

/* ---------- démo ---------- */
const DM={bowl:[['Bowl poulet avocat','Chicken avocado bowl'],[[['Poulet grillé','Grilled chicken'],130,215,40,0,5,0],[['Riz cuit','Cooked rice'],150,195,4,42,0,1],[['Avocat','Avocado'],70,112,1,6,10,5],[['Edamame','Edamame'],40,48,5,4,2,2],[['Sauce sésame','Sesame sauce'],20,80,1,4,7,0]]],
 clem:[['2 clémentines','2 clementines'],[[['Clémentines','Clementines'],150,70,1,16,0,3]]],
 chili:[['Chili aux haricots rouges','Kidney bean chili'],[[['Bœuf haché 5 %','Lean minced beef'],125,160,26,0,6,0],[['Haricots rouges','Kidney beans'],200,225,16,28,1,13],[['Tomates et oignon','Tomatoes and onion'],200,60,2,9,0,4],[['Riz cuit','Cooked rice'],120,155,3,34,0,1]]],
 lent:[['Salade lentilles, feta, œuf','Lentil, feta and egg salad'],[[['Lentilles cuites','Cooked lentils'],180,205,16,30,1,14],[['Feta','Feta'],50,132,7,1,11,0],[['Œufs','Eggs'],110,155,14,1,11,0],[['Huile d’olive','Olive oil'],10,90,0,0,10,0]]],
 pates:[['Pâtes au pesto','Pesto pasta'],[[['Pâtes cuites','Cooked pasta'],230,360,12,70,2,4],[['Pesto','Pesto'],40,190,2,3,19,1],[['Parmesan','Parmesan'],20,80,7,0,6,0]]],
 saum:[['Saumon, riz, brocoli','Salmon, rice, broccoli'],[[['Saumon','Salmon'],140,290,28,0,19,0],[['Riz cuit','Cooked rice'],200,260,5,56,1,1],[['Brocoli','Broccoli'],180,60,5,5,1,5],[['Huile d’olive','Olive oil'],10,90,0,0,10,0]]],
 wrap:[['Wrap dinde et crudités','Turkey wrap'],[[['Galette complète','Wholewheat wrap'],70,210,7,33,5,5],[['Dinde','Turkey'],120,140,29,0,2,0],[['Amandes','Almonds'],20,125,4,1,11,2],[['Crudités','Raw vegetables'],100,30,1,5,0,2],[['Fromage frais','Cream cheese'],30,75,2,1,7,0]]],
 skyr:[['Skyr, avoine, framboises','Skyr, oats, raspberries'],[[['Skyr','Skyr'],200,120,22,8,0,0],[['Flocons d’avoine','Oats'],40,150,5,24,3,4],[['Framboises','Raspberries'],125,65,2,6,1,8]]]};
/* Qualité des plats de la démo : niveaux [graisses, protéines, glucides, peu transformé, légumes], végétaux par aliment, phrase, prochaine fois. */
const DQ={bowl:[[3,3,2,3,1],[0,0,[['avocat','avocado']],[['edamame','edamame']],[['sésame','sesame']]],['Bon gras, belles protéines, rien d’ultra-transformé. Il manque un vrai légume.','Good fats, solid protein, nothing ultra-processed. It lacks a real vegetable.'],['Une poignée d’épinards ou de chou rouge dans le bowl','A handful of spinach or red cabbage in the bowl'],[['Avocat et sésame, presque pas de graisses saturées.','Avocado and sesame, almost no saturated fat.'],['Poulet et edamame : 51 g.','Chicken and edamame: 51 g.'],['Du riz blanc, avec un peu de fibres à côté.','White rice, with some fibre beside it.'],['Des aliments simples, cuits sans détour.','Simple foods, plainly cooked.'],['Aucun légume vert ni crudité.','No greens or raw vegetables.']]],
 clem:[[0,0,3,3,0],[[['clémentine','clementine']]],['Du fruit entier, avec ses fibres.','Whole fruit, with its fibre.'],null,[0,0,['Du sucre de fruit entier, avec ses fibres.','Sugar from whole fruit, with its fibre.'],['Brut.','Raw.'],0]],
 chili:[[2,3,3,3,3],[0,[['haricot rouge','kidney bean']],[['tomate','tomato'],['oignon','onion']],0],['Légumineuses, tomates et protéines : un plat complet.','Pulses, tomatoes and protein: a complete dish.'],['Un filet d’huile d’olive à la fin','A drizzle of olive oil at the end'],[['Un peu de gras de bœuf, maigre.','A little beef fat, lean.'],['Bœuf maigre et haricots rouges : 47 g.','Lean beef and kidney beans: 47 g.'],['Surtout des haricots, riches en fibres.','Mostly beans, rich in fibre.'],['Cuisiné à partir d’aliments bruts.','Cooked from raw foods.'],['Tomates et oignon, 200 g.','Tomatoes and onion, 200 g.']]],
 lent:[[2,3,3,3,1],[[['lentille','lentil']],0,0,0],['Des lentilles, donc des fibres et des protéines. Peu de légumes.','Lentils, so fibre and protein. Few vegetables.'],['Ajoute concombre et tomates à la salade','Add cucumber and tomatoes to the salad'],[['Huile d’olive, mais de la feta aussi.','Olive oil, but feta too.'],['Œufs, feta et lentilles : 37 g.','Eggs, feta and lentils: 37 g.'],['Des lentilles, riches en fibres.','Lentils, rich in fibre.'],['Presque tout est brut. La feta est salée.','Almost all raw foods. Feta is salty.'],['Pas de légume à côté des lentilles.','No vegetable beside the lentils.']]],
 pates:[[2,2,1,2,1],[0,[['basilic','basil']],0],['Simple et nourrissant, mais sans légume et pauvre en fibres.','Simple and filling, but no vegetable and little fibre.'],['Des pâtes complètes et une poêlée de courgettes','Wholewheat pasta and pan-fried courgettes'],[['Huile du pesto, et du parmesan.','Oil from the pesto, and parmesan.'],['21 g, un peu court pour un repas.','21 g, a bit short for a meal.'],['Des pâtes blanches seules.','White pasta on its own.'],['Un pesto du commerce.','Shop-bought pesto.'],['Aucun.','None.']]],
 saum:[[3,3,2,3,3],[0,0,[['brocoli','broccoli']],0],['Oméga-3, brocoli et protéines : tout y est.','Omega-3, broccoli and protein: it is all there.'],['Du riz complet à la place du blanc','Brown rice instead of white'],[['Saumon et huile d’olive.','Salmon and olive oil.'],['Du saumon : 28 g.','Salmon: 28 g.'],['Du riz blanc, avec les fibres du brocoli.','White rice, with fibre from the broccoli.'],['Cuisiné à partir d’aliments bruts.','Cooked from raw foods.'],['Brocoli, 180 g.','Broccoli, 180 g.']]],
 wrap:[[2,3,3,2,2],[[['blé complet','whole wheat']],0,[['amande','almond']],[['carotte','carrot'],['salade','lettuce']],0],['Dinde, galette complète et crudités : un bon repas rapide.','Turkey, wholewheat wrap and raw vegetables: a good quick meal.'],['Double la part de crudités','Double the raw vegetables'],[['Amandes, mais du fromage frais aussi.','Almonds, but cream cheese too.'],['De la dinde : 29 g.','Turkey: 29 g.'],['Une galette complète.','A wholewheat wrap.'],['Galette et fromage du commerce.','Shop-bought wrap and cheese.'],['100 g de crudités.','100 g of raw vegetables.']]],
 skyr:[[0,3,3,3,0],[0,[['avoine','oat']],[['framboise','raspberry']]],['Protéines, avoine et fruits rouges : une très bonne collation.','Protein, oats and berries: a very good snack.'],null,[0,['Du skyr nature : 22 g.','Plain skyr: 22 g.'],['Avoine et fruits entiers.','Oats and whole fruit.'],['Trois aliments simples.','Three simple foods.'],0]]};
const dmQ=id=>{const q=DQ[id];return{marks:Object.fromEntries(QK.map((k,i)=>q[0][i]?[k,{n:q[0][i],why:T(...q[4][i])}]:null).filter(Boolean)),text:T(...q[2]),...(q[3]?{next:{title:T(...q[3])}}:{})}};
const dmMeal=(id,day,time,i)=>{const[n,it]=DM[id];return{id:`demo-${day}-${i}`,day,time,name:T(...n),items:it.map(([a,g,kcal,prot,carbs,fat,fib],x)=>{const p=DQ[id][1][x];return{name:T(...a),g,kcal,prot,carbs,fat,fib,...(p?{plants:p.map(y=>T(...y))}:{})}}),quality:dmQ(id),note:id==='bowl'?T('La quantité de sauce est la moins sûre : elle ne se mesure pas sur la photo.','The amount of sauce is the least certain: a photo cannot show it.'):undefined,at:`${day}T${time}:00.000Z`}};
function nuDemo(){const P=[['wrap','saum','skyr'],['lent','pates','skyr'],['bowl','chili','clem'],['pates','wrap','skyr'],['lent','saum','skyr'],['bowl','pates','skyr'],['wrap','chili','skyr']];NUT.meals=[];NUT.notes={};NUT.weeks=[];NUT.t=null;NUT.demo=true;NUT.lg=LG;NUT.months=new Set();
 for(let i=45;i>=1;i--){const d=addD(TODAY,-i),k=key(d);NUT.months.add(k.slice(0,7));P[(d.getDay()+Math.floor(d.getDate()/7))%7].forEach((id,j)=>NUT.meals.push(dmMeal(id,k,['12:50','20:10','16:30'][j],j)))}
 NUT.meals.push(dmMeal('bowl',TK,'11:20',0),dmMeal('clem',TK,'15:30',1));NUT.months.add(TK.slice(0,7));
 const y=key(addD(TODAY,-1)),at=new Date().toISOString();
 NUT.notes[y]={day:y,at,headline:T('Bonne journée en protéines. Les fibres viennent surtout du soir.','Good day for protein. Fibre came mostly from dinner.'),options:[],tomorrow:{title:T('Ajoute des légumineuses au déjeuner','Add pulses at lunch'),text:T('150 g de pois chiches apportent environ 12 g de fibres.','150 g of chickpeas bring about 12 g of fibre.')}};
 const m0=gMon(TK);[[3,['Noter chaque repas','Log every meal'],['Première semaine, pas encore d’essai.','First week, no trial yet.']],[2,['Un shake après chaque séance','A shake after every session'],['Tous les repas notés. On garde.','Every meal logged. Keep it.']],[1,['30 g de protéines au premier repas','30 g of protein at the first meal'],['Shake pris 3 fois sur 3. On garde.','Shake taken 3 times out of 3. Keep it.']]].forEach(([n,t,l])=>{const w=key(addD(fromKey(m0),-7*n));NUT.weeks.push({week:w,at,headline:n===1?T('Belle semaine en fibres. Les protéines restent irrégulières.','Good week for fibre. Protein is still uneven.'):T('Semaine régulière.','A steady week.'),noticed:n===1?[{title:T('Les légumineuses changent tout','Pulses change everything'),text:T('Tes journées les plus riches en fibres sont celles avec des lentilles ou des haricots.','Your highest-fibre days are the ones with lentils or beans.')}]:[],last:T(...l),trial:{title:T(...t),text:n===1?T('Œufs, skyr, poulet, poisson ou tofu : la journée devient plus facile à tenir.','Eggs, skyr, chicken, fish or tofu: it makes the day easier to hold.'):undefined}})});
 for(const k in DAYS)if(nuMeals(k).length&&!(state.edits[k]&&state.edits[k].food))DAYS[k].food=null;nuSync();
 const TM=[['Ajoute des légumineuses au déjeuner','Add pulses at lunch'],['30 g de protéines dès le premier repas','30 g of protein at the first meal'],['Des glucides au repas d’avant la séance','Carbs in the meal before the session']];
 for(let i=2;i<=45;i++){const k=key(addD(TODAY,-i));if(nuMeals(k).length)NUT.notes[k]={day:k,at,headline:nuHead(k).filter(Boolean).join(' '),options:[],tomorrow:{title:T(...TM[i%3])}}}}
