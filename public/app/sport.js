/* Activités : lecture des séances écrites en texte libre, labels, muscles visés, rapprochement avec Oura et Garmin,
   progression et conseil pour la suite. Aucune lecture de la page ici : l'affichage est dans sport-ui.js. */

/* ---------- muscles ---------- */
const MUSN={abs:['Abdominaux','Abs'],obl:['Obliques','Obliques'],hip:['Fléchisseurs de hanche','Hip flexors'],pec:['Pectoraux','Chest'],dela:['Épaules','Shoulders'],delr:['Arrière d’épaules','Rear delts'],bic:['Biceps','Biceps'],tri:['Triceps','Triceps'],avb:['Avant-bras','Forearms'],quad:['Quadriceps','Quads'],add:['Adducteurs','Adductors'],isch:['Ischio-jambiers','Hamstrings'],fes:['Fessiers','Glutes'],fem:['Moyen fessier','Side glutes'],mol:['Mollets','Calves'],dor:['Dorsaux','Lats'],tra:['Haut du dos','Upper back'],lom:['Lombaires','Lower back']};
const mN=k=>T(MUSN[k][0],MUSN[k][1]);
/* 2 : muscle principal, 1 : muscle secondaire. La première ligne qui correspond l'emporte : du plus précis au plus général. */
const EXDB=[
 [/kick.?back.*tricep|tricep.*kick/,{tri:2}],
 [/face.?pull/,{delr:2,tra:1}],
 [/wall.?ball/,{quad:2,fes:1,dela:2}],[/thruster/,{quad:2,dela:2,fes:1,tri:1}],[/burpee/,{quad:2,pec:1,dela:1,abs:1,tri:1}],
 [/sled push|pouss\w* (de |du |le )?(traineau|sled|chariot)/,{quad:2,fes:2,mol:1}],[/sled pull|tir\w* (de |du |le )?(traineau|sled)/,{dor:2,bic:1,isch:1,avb:1}],
 [/farmer|(suitcase|sandbag|front rack) carry|porter? de charge/,{avb:2,tra:2,abs:1}],
 [/(kettlebell|kb).*swing|swing/,{fes:2,isch:2,lom:1}],
 [/box jump|saut\w* (sur|de) (box|boite)|jump squat|squat saute/,{quad:2,mol:1,fes:1}],
 [/ski.?erg/,{dor:2,tri:1,abs:1}],[/rameur|row(ing)? (erg|machine)|rower|aviron|\b\d+ ?m row/,{dor:2,quad:1,isch:1,bic:1}],
 [/hip.?thrust|pont fessier|glute bridge|extension\w* (de |des )?hanches?/,{fes:2,isch:1}],
 [/kick.?back|donkey/,{fes:2,isch:1}],
 [/abduct|clam|monster walk|(pas|marche) lateral/,{fem:2,fes:1}],[/adduct/,{add:2}],
 [/(souleve|sdt|deadlift).*(roumain|jambes? tendue|romanian|stiff)|\brdl\b|romanian/,{isch:2,fes:2,lom:1}],
 [/(souleve|sdt|deadlift).*sumo|sumo.*(souleve|sdt|deadlift)/,{fes:2,add:1,quad:1,isch:1,lom:1}],
 [/souleve de terre|\bsdt\b|dead.?lift/,{fes:2,isch:2,lom:1,tra:1,avb:1}],
 [/good.?morning/,{isch:2,lom:1,fes:1}],
 [/bulgar|split squat|fente|lunge/,{quad:2,fes:2,isch:1}],
 [/step.?up|montee\w* (sur|de) (le |un |une )?(banc|box|marche)/,{quad:2,fes:2}],
 [/leg.?press|presse (a )?(cuisse|jambe)|^presse|hack squat/,{quad:2,fes:1}],
 [/squat/,{quad:2,fes:2,add:1}],
 [/leg.?extension|extension\w* (de |des )?(jambe|quad|genou)/,{quad:2}],
 [/leg.?curl|curl.*(jambe|ischio|femora)|ischio|hamstring/,{isch:2}],
 [/mollet|calf|calves/,{mol:2}],
 [/extension\w* (des |de )?lombaire|lombaire|hyper.?extension|back extension|superman/,{lom:2,fes:1,isch:1}],
 [/pull.?over/,{dor:2,pec:1}],
 [/oiseau|reverse fly|rear delt|elevation\w* (arriere|posterieure)/,{delr:2,tra:1}],
 [/elevation\w* (laterale|frontale)|(lateral|front) raise/,{dela:2}],
 [/tirage (horizontal|assis|bucheron)|\brow(ing)?\b/,{dor:2,tra:2,bic:1,delr:1}],
 [/tirage|lat pull|pull.?down|traction|pull.?up|chin.?up/,{dor:2,bic:1,tra:1}],
 [/developpe (militaire|epaule)|(shoulder|overhead|military|arnold) press|\bohp\b/,{dela:2,tri:1}],
 [/developpe|bench|chest press|presse pector|(dumbbell|db|barbell|incline|decline|floor) press/,{pec:2,tri:1,dela:1}],
 [/pec.?deck|butterfly|ecarte|\bfly\b|flyes|cross.?over|vis.a.vis/,{pec:2,dela:1}],
 [/pompe|push.?up/,{pec:2,tri:1,dela:1,abs:1}],[/\bdips?\b/,{tri:2,pec:2,dela:1}],
 [/tricep|barre au front|skull|push.?down/,{tri:2}],
 [/shrug|haussement/,{tra:2}],
 [/curl|bicep/,{bic:2,avb:1}],
 [/russian|twist|wood.?chop|bucheron|oblique|side bend|pallof|bicycle|flexion\w* laterale/,{obl:2,abs:1}],
 [/(gainage|planche) (lateral|sur le cote)|side plank/,{obl:2,fem:1}],
 [/gainage|planche|plank|hollow|dead.?bug|ab.?wheel|roulette/,{abs:2,obl:1}],
 [/double crunch|jack.?knife|v.?up|portefeuille/,{abs:2,hip:1}],
 [/crunch/,{abs:2,obl:1}],
 [/chaise romaine|toes.?to.?bar|(leg|knee) raise|sit.?up|(releve|leve)\w*.*(jambe|genou|buste|complet)|abdo.*releve|mountain.?climber/,{abs:2,hip:2}],
 [/abdo|\babs\b|\bcore\b/,{abs:2}],
 [/stair|escalier/,{quad:2,fes:2,mol:1}],[/corde a sauter|jump.?rope|skipping/,{mol:2,quad:1}],
 [/velo|bike|spinning|cycling|cyclisme/,{quad:2,fes:1,mol:1}],[/ellipti/,{quad:1,fes:1}],[/natation|crawl|swim|brasse/,{dor:2,dela:1,tri:1}],
 [/course|footing|jogging|\brun(ning)?\b|tapis|treadmill|sprint|fractionne/,{quad:2,isch:2,mol:2,fes:1}],[/marche|walk/,{mol:1,quad:1}],
 [/etirement|stretch|mobilite|mobility|yoga/,{}]];

/* ---------- texte ---------- */
const nrm=s=>String(s).normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'");
const STOP=new Set('a la le les l de du des d un une au aux avec en sur et the on with of legerement debout allonge allongee assis assise sol'.split(' '));
/** Clé d'un exercice : mêmes mots importants, peu importe l'ordre ou les petits mots. */
const exKey=n=>[...new Set(nrm(n).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w)).map(w=>w.length>3?w.replace(/s$/,''):w))].sort().join(' ').slice(0,80);
const dbMus=n=>{const t=nrm(n),e=EXDB.find(x=>x[0].test(t));return e?e[1]:null};
const fnum=s=>parseFloat(String(s).replace(',','.'));
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const WGT=/(?:avec\s+)?(?:(?:un|des)\s+)?(?:poids\s+de\s+|charge\s+de\s+)?(?:(?:a|@|x|de|at)\s*)?(\d+(?:[.,]\d+)?)\.?\s*(kgs?|kilos?|lbs?)(?![a-z])/;
const BODY=/(?:a|au)?\s*(?:vide|poids du corps|\bpdc\b|\bbw\b|bodyweight)/;
const SETR=/(\d+)\s*(?:x|×|\*|series?\s+(?:de|d')\s*|sets?\s+(?:of\s+)?)\s*(\d+(?:[.,]\d+)?)(?:\s*-\s*\d+)?\s*(kgs?|kilos?|lbs?|sec(?:ondes?)?|s(?![a-z])|min(?:utes?)?|km|m(?![a-z]))?/g;
const DURR=/(\d+(?:[.,]\d+)?)\s*(?:(h)(?:eures?)?\s*(\d{1,2})?(?![a-z])|(min(?:utes?)?|mn)|(sec(?:ondes?)?|s)(?![a-z])|(km)(?![a-z])|(m)(?![a-z]))/g;
/** Détail d'une série : charge, côtés, et ce qui reste du texte (« levées de genoux »). Positions calculées sur le texte sans accents, même longueur. */
function setRest(set,raw){let t=nrm(raw),r=raw.normalize('NFC');const cut=m=>{r=r.slice(0,m.index)+' '+r.slice(m.index+m[0].length);t=t.slice(0,m.index)+' '+t.slice(m.index+m[0].length)};let m;
 if(set.kg==null){if(m=t.match(WGT)){set.kg=m[2].startsWith('lb')?Math.round(fnum(m[1])*.4536*10)/10:fnum(m[1]);cut(m)}
  else if(m=t.match(BODY)){set.kg=0;cut(m)}
  else if(set.r!=null&&(m=t.match(/^\s*(?:reps?\s*)?(?:a|@|x)\s*(\d+(?:[.,]\d+)?)\s*(?=$|[,;(])/))){set.kg=fnum(m[1]);cut(m)}}
 if(m=t.match(/\(?\s*(?:par|chaque|each|per|\/)\s*(jambe|cote|bras|main|side|leg|arm)s?\s*\)?/)){set.each=2;set.per=/jambe|leg/.test(m[1])?'leg':/bras|main|arm/.test(m[1])?'arm':'side';cut(m)}
 else if(m=t.match(/\(?\s*(chacune?s?|each)\s*\)?/)){const p=['gauche','droite','milieu'].filter(w=>t.includes(w)).concat(['left','right','middle'].filter(w=>t.includes(w)));if(p.length>1){set.each=p.length;set.pos=1}cut(m)}
 r=r.replace(/^[\s,;:.·–-]+|[\s,;:.·–-]+$/g,'').replace(/\s+/g,' ').replace(/^(reps?|répétitions?)\b\s*/i,'');if(r&&/[a-zà-ÿ]{3}/i.test(r))set.note=r;return set}
/** Lit une séance écrite comme dans un carnet. Renvoie les exercices, l'échauffement, les notes et les questions à poser. */
function parseSport(txt){const ex=[],notes=[];let warm=null,cur=null;
 const add=(n,o)=>{cur={n:cap1(n.trim()),sets:[],...o};ex.push(cur);return cur},clean=s=>s.replace(/^[\s:,;·–-]+|[\s:,;·–(-]+$/g,'').replace(/\s+/g,' ');
 String(txt||'').split(/\r?\n/).forEach((line,li)=>{
  const raw=line.normalize('NFC').replace(/^\s*(?:[-•–*·]\s+|\d+[.)]\s+(?=[^\d\s]))/,'').trim();if(!raw)return;const t=nrm(raw);
  if(/^(repos|rest|recup|pause)\b/.test(t)){notes.push(raw);return}
  const du=[...t.matchAll(DURR)],amt=()=>{const a={};du.forEach(m=>{const v=fnum(m[1]);if(m[2])a.min=(a.min||0)+v*60+(+m[3]||0);else if(m[4])a.min=(a.min||0)+v;else if(m[5])a.sec=v;else if(m[6])a.m=v*1000;else if(m[7])a.m=v});return a};
  const wu=t.match(/^(echauffement|warm.?up|retour au calme|cool.?down)\s*:?\s*/);
  if(wu){const a=amt();let r=raw.slice(wu[0].length);du.slice().reverse().forEach(m=>{const i=m.index-wu[0].length;if(i>=0)r=r.slice(0,i)+' '+r.slice(i+m[0].length)});
   const w={min:a.min||0,n:clean(r)};if(/^(ech|warm)/.test(t)){warm=warm?{min:warm.min+w.min,n:[warm.n,w.n].filter(Boolean).join(', ')}:w}else notes.push(raw);cur=null;return}
  const ms=[...t.matchAll(SETR)];
  if(ms.length){const head=clean(raw.slice(0,ms[0].index)),tail=ms.map((m,i)=>raw.slice(m.index+m[0].length,i+1<ms.length?ms[i+1].index:raw.length));
   const sets=ms.map((m,i)=>{const s={s:+m[1],li,raw:raw.slice(m.index,m.index+m[0].length)},v=fnum(m[2]),u=m[3]||'';
    if(/^(kg|kilo)/.test(u))s.kg=v;else if(/^lb/.test(u))s.kg=Math.round(v*.4536*10)/10;else if(/^s/.test(u))s.sec=v;else if(/^min/.test(u))s.min=v;else if(u==='km')s.m=v*1000;else if(u==='m')s.m=v;else s.r=v;
    setRest(s,tail[i]);if(/^(kg|kilo|lb)/.test(u)){const k=nrm(s.note||'').match(/(\d+)\s*reps?/);if(k){s.r=+k[1];delete s.note}else s.ask='r'}return s});
   if(head&&/[a-z]{2}/.test(nrm(head)))add(head,{});
   else{const nt=sets[0].note;if(nt&&(!cur||cur.inl&&(dbMus(nt)||true))){add(nt,{inl:1});delete sets[0].note}else if(!cur)add(T('Exercice','Exercise'),{inl:1,anon:1})}
   cur.sets.push(...sets);return}
  let m=t.match(/^(\d+)\s*(?:reps?|repetitions?)\b/);
  if(m&&cur){cur.sets.push(setRest({s:1,r:+m[1],li,raw:raw.slice(0,m[0].length)},raw.slice(m[0].length)));return}
  if(!du.length&&(m=t.match(/^(\d+)\s+(?=[a-z])/))&&dbMus(t.slice(m[0].length))){const s=setRest({s:1,r:+m[1],li,raw:m[0]},raw.slice(m[0].length)),n=s.note||raw.slice(m[0].length);delete s.note;add(n,{inl:1}).sets.push(s);return}
  if(du.length){let r=raw;du.slice().reverse().forEach(x=>{r=r.slice(0,x.index)+' '+r.slice(x.index+x[0].length)});r=clean(r.replace(/\s(en|pendant|in|for)\s*$/i,' ').replace(/^\s*(de|of)\s/i,' ').replace(/\s(en|in)\s\s/i,' '));const a=amt(),s={s:1,li,raw,...a};
   if(!(a.min||a.sec||a.m)){notes.push(raw);return}
   if(cur&&!cur.inl&&!cur.sets.length&&!dbMus(r)){if(r)s.note=r;cur.sets.push(s)}else if(r&&/[a-z]{2}/.test(nrm(r)))add(r,{inl:1}).sets.push(s);else add(T('Séance','Session'),{inl:1,anon:1}).sets.push(s);return}
  add(raw,{})});
 const keep=ex.filter(e=>{if(e.sets.length||dbMus(e.n))return true;notes.push(e.n);return false});
 return{ex:keep,warm,notes}}

/* ---------- labels ---------- */
/* Un type, et une ou plusieurs zones : « Strength training : Glutes + Abdos ». Les labels ajoutés à la main sont gardés tels quels. */
const SPT={strength:['Strength training','Strength training','Force','Gym','muscu'],cardio:['Cardio','Cardio','Cardio','Cardio','cardio'],run:['Run','Run','Run','Run','course'],hyrox:['Hyrox','Hyrox','Hyrox','Hyrox','hiit'],hiit:['HIIT','HIIT','HIIT','HIIT','hiit'],mobility:['Mobilité','Mobility','Mob.','Mob.','other']};
const SPZ={glutes:['Glutes','Glutes','Glutes','Glutes',['fes','fem']],abs:['Abdos','Abs','Abdos','Abs',['abs','obl']],legs:['Jambes','Legs','Jambes','Legs',['quad','isch','mol','add']],upper:['Haut du corps','Upper body','Haut','Upper',['pec','dor','dela','delr','bic','tri','tra']],full:['Full body','Full body','Full','Full',[]]};
const spT=(k,short)=>SPT[k]?SPT[k][(short?2:0)+(LG==='en'?1:0)]:k,spZ=(k,short)=>SPZ[k]?SPZ[k][(short?2:0)+(LG==='en'?1:0)]:k;
const spLabel=s=>spT(s.type)+(s.zones.length?T(' : ',': ')+s.zones.map(z=>spZ(z)).join(' + '):'');
const spName=s=>s.zones.length?s.zones.map(z=>spZ(z)).join(T(' et ',' and ')):spT(s.type);
const spShort=s=>{const t=s.zones.length?spZ(s.zones[0],1)+(s.zones.length>1?'+':''):spT(s.type,1);return t.length>7?t.slice(0,6)+'.':t};
/* Muscles d'une séance type, quand aucun exercice n'est détaillé. */
const TYM={run:{quad:2,isch:2,mol:2,fes:1,hip:1},cardio:{quad:1,mol:1,fes:1},hyrox:{quad:2,fes:2,dor:2,dela:1,isch:1,abs:1,avb:1,mol:1},hiit:{quad:2,abs:2,fes:1,mol:1,dela:1},mobility:{}};
const ZOM={glutes:{fes:2,fem:1,isch:1},abs:{abs:2,obl:1},legs:{quad:2,isch:2,fes:1,mol:1,add:1},upper:{pec:2,dor:2,dela:1,delr:1,bic:1,tri:1,tra:1},full:{quad:2,fes:2,pec:2,dor:2,isch:1,abs:1,dela:1}};
const maxMus=(a,b)=>{const o={...a};for(const k in b)o[k]=Math.max(o[k]||0,b[k]);return o};

/* ---------- données ---------- */
let SPORT={sessions:[],types:[],zones:[],mus:{}};
/** Muscles d'un exercice : ce qu'elle a indiqué elle-même d'abord, puis le dictionnaire. Null si inconnu. */
function exMus(e,extra){const k=exKey(e.n),o=(extra&&extra[k])||SPORT.mus[k];let m=o?{...o}:dbMus(e.n);if(!m){const n=e.sets.map(s=>s.note).filter(Boolean).map(dbMus).find(Boolean);m=n||null}
 return m&&e.sets.some(s=>s.pos)&&m.abs&&!m.obl?{...m,obl:1}:m}
const PCACHE=new Map();
const readS=s=>{let p=PCACHE.get(s.text);if(!p){p=parseSport(s.text);if(PCACHE.size>400)PCACHE.clear();PCACHE.set(s.text,p)}return p};
/** Muscles visés, et nombre de séries pour chacun. */
function musOf(s,extra,parsed){const p=parsed||readS(s),lv={},n={};let sets=0;
 p.ex.forEach(e=>{const m=exMus(e,extra),c=e.sets.reduce((a,x)=>a+x.s,0);sets+=c;if(m)for(const k in m){lv[k]=Math.max(lv[k]||0,m[k]);n[k]=(n[k]||0)+c}});
 if(!Object.keys(lv).length){let d=s.zones.reduce((a,z)=>maxMus(a,ZOM[z]||{}),{});if(!Object.keys(d).length)d=TYM[s.type]||{};return{lv:d,n:{},sets,typical:true}}
 return{lv,n,sets,typical:false}}
const topMus=(lv,n)=>Object.keys(lv).sort((a,b)=>lv[b]-lv[a]||((n&&n[b])||0)-((n&&n[a])||0));
/** Type et zones proposés d'après le texte et la séance détectée. */
function guessLabel(p,act,extra){const g={glutes:0,abs:0,legs:0,upper:0};let reps=0,hyx=0,run=0,other=0;
 p.ex.forEach(e=>{const m=exMus(e,extra)||{},c=e.sets.reduce((a,x)=>a+x.s,0)||1,t=nrm(e.n);if(/sled|wall.?ball|ski.?erg|burpee broad|farmer|hyrox/.test(t))hyx++;
  if(e.sets.some(x=>x.r!=null||x.kg!=null||x.sec!=null)){reps++;for(const z in g)if(SPZ[z][4].some(k=>m[k]===2))g[z]+=c}else if(/course|footing|jogging|\brun|tapis|treadmill|fractionne/.test(t))run++;else other++});
 if(hyx>=2||p.notes.some(n=>/hyrox/i.test(n)))return{type:'hyrox',zones:[]};
 if(reps&&reps>=run+other){const mx=Math.max(...Object.values(g));if(!mx)return{type:'strength',zones:[]};const z=Object.keys(g).filter(k=>g[k]>=mx*.5);return{type:'strength',zones:z.length>2&&z.includes('upper')?['full']:z.slice(0,2)}}
 if(run)return{type:'run',zones:[]};if(other&&!act)return{type:/yoga|etire|stretch|mobil/.test(nrm(p.ex.map(e=>e.n).join(' ')))?'mobility':'cardio',zones:[]};
 return{type:{muscu:'strength',course:'run',hiit:'hiit',cardio:'cardio'}[act&&act.type]||(act&&/yoga|stretch|pilates/i.test(act.label||'')?'mobility':'strength'),zones:[]}}
/** Famille connue du moteur d'impact (force, HIIT, course, cardio), ou « other ». */
const engKind=s=>SPT[s.type]?SPT[s.type][4]:readS(s).ex.some(e=>e.sets.some(x=>x.r!=null))?'muscu':'other';

/* ---------- rapprochement avec les séances détectées ---------- */
/** Une séance notée et une activité Oura ou Garmin qui se chevauchent (à 45 min près) sont la même séance. */
function matchDay(list,acts){const out=new Map(),free=new Set(acts),c=[];
 list.forEach(s=>{const a0=mins(s.time),a1=a0+s.min;acts.forEach(a=>{const b0=mins(a.time),b1=b0+a.min;if(b0<a1+45&&b1>a0-45)c.push([Math.abs(a0-b0),s,a])})});
 c.sort((x,y)=>x[0]-y[0]).forEach(([,s,a])=>{if(!out.has(s.id)&&free.has(a)){out.set(s.id,a);free.delete(a)}});return{map:out,free:[...free]}}
/** Ajoute les séances notées aux journées : type corrigé si la montre ou la bague l'avait détectée, sinon séance de plus. */
function applySport(){const by={};SPORT.sessions.forEach(s=>(by[s.day]=by[s.day]||[]).push(s));
 for(const k in DAYS){const d=DAYS[k];if(!d.raw)d.raw={sessions:d.sessions,sportN:d.sportN};const acts=d.acts||(d.acts=d.raw.sessions);
  const list=by[k]||[],{map,free}=matchDay(list,acts);d.sport=list.map(s=>({s,act:map.get(s.id)||null}));d.todo=free;
  if(!list.length){d.sessions=d.raw.sessions;d.sportN=d.raw.sportN;continue}
  let ss=d.raw.sessions.slice(),n=d.raw.sportN!==undefined?d.raw.sportN:ss.filter(x=>x.min>=15).length;
  d.sport.forEach(({s,act})=>{const kind=engKind(s),zl=spName(s);
   if(act){const i=ss.findIndex(x=>x.time===act.time&&x.min===act.min);if(i>=0){if(kind!=='other')ss[i]={...ss[i],type:kind,zl}}else if(kind!=='other')ss.push({...act,type:kind,zl});
    if(act.nogoal&&act.min>=15)n++}
   else{if(kind!=='other')ss.push({type:kind,min:s.min,time:s.time,src:'manuel',zl});if(s.min>=15)n++}});
  d.sessions=ss.sort((a,b)=>a.time<b.time?-1:1);d.sportN=n}}
/** Tout ce qui s'est passé un jour : séances notées, puis séances détectées pas encore complétées. */
function dayEntries(k){const d=DAYS[k],list=d&&d.sport?d.sport:SPORT.sessions.filter(s=>s.day===k).map(s=>({s,act:null}));
 return[...list.map(x=>({s:x.s,act:x.act,day:k,time:x.s.time,min:x.act?x.act.min:x.s.min})),...((d&&d.todo)||[]).filter(a=>a.min>=15).map(a=>({s:null,act:a,day:k,time:a.time,min:a.min}))].sort((a,b)=>a.time<b.time?-1:1)}
/** Sauna et bain froid d'un jour : une activité à part entière, avec son propre objectif. Ne vise aucun muscle et ne compte jamais comme du sport. */
function heatOf(k){const d=DAYS[k];if(!d||!(d.sauna||d.cold))return null;const s=d.sauna,c=d.cold;
 return{heat:s?c?'both':'sauna':'cold',day:k,time:s?s.time:c.time,min:s?s.n*s.min:c.min,src:s?s.act||null:c.act||null,hr:s?d.saunaHr||null:null,cold:c||null}}
const heatName=h=>({sauna:T('Sauna','Sauna'),cold:T('Bain froid','Cold plunge'),both:T('Sauna et bain froid','Sauna and cold plunge')}[h.heat]);
/** Toutes les activités du jour, dans l'ordre : sport et sauna. */
const dayAll=k=>[...dayEntries(k),heatOf(k)].filter(Boolean).sort((a,b)=>a.time<b.time?-1:1);
const actMus=a=>({course:TYM.run,cardio:TYM.cardio,hiit:TYM.hiit}[a.type]||null);
const actName=a=>({muscu:T('Musculation','Strength'),course:'Run',hiit:'HIIT',cardio:'Cardio'}[a.type]||cap1(String(a.label||T('Autre','Other')).replace(/_/g,' ')));

/* ---------- progression ---------- */
const exTop=e=>{const w=e.sets.filter(x=>x.r!=null);if(!w.length)return null;const mx=Math.max(...w.map(x=>x.kg||0)),b=w.filter(x=>(x.kg||0)===mx),r=Math.min(...b.map(x=>x.r));return{kg:mx,r,s:b.reduce((a,x)=>a+x.s,0),each:b[0].each,per:b[0].per}};
const sesAt=s=>s.day+' '+s.time;
/** Dernière fois que cet exercice a été noté, avant la séance donnée. */
function lastSame(e,before){const k=exKey(e.n);for(const s of SPORT.sessions.filter(x=>sesAt(x)<before).sort((a,b)=>sesAt(a)<sesAt(b)?1:-1)){const f=readS(s).ex.find(x=>exKey(x.n)===k&&exTop(x));if(f)return{s,e:f,top:exTop(f)}}return null}
/** Double progression : d'abord plus de répétitions, jusqu'à 12, puis un peu plus lourd. */
function nextTarget(t){if(t.r<12||!t.kg)return{s:t.s,r:t.kg?Math.min(12,t.r+2):t.r+2,kg:t.kg};const st=t.kg<20?1:2.5,kg=Math.round(Math.max(t.kg+st/2,t.kg*1.05)/st)*st;return{s:t.s,r:10,kg:kg>t.kg?kg:t.kg+st,up:1}}

/* ---------- prochaines séances ---------- */
const WZ={1:['glutes','legs'],4:['upper','abs']};
const TPLX={glutes:[['Hip thrust',['Hip thrust','Hip thrust'],'4 × 8'],['RDL',['Soulevé de terre roumain','Romanian deadlift'],'3 × 10'],['Fentes bulgares',['Fentes bulgares','Bulgarian split squat'],['3 × 10 par jambe','3 × 10 per leg']]],
 legs:[['Squat',['Squat','Squat'],'4 × 8'],['Leg curl',['Leg curl','Leg curl'],'3 × 12']],
 upper:[['Tirage vertical',['Tirage vertical','Lat pulldown'],'3 × 10'],['Développé haltères',['Développé haltères','Dumbbell press'],'3 × 10'],['Rowing',['Rowing','Row'],'3 × 10']],
 abs:[['Crunch poulie',['Crunch à la poulie','Cable crunch'],'3 × 12'],['Gainage',['Gainage','Plank'],'3 × 45 s']]};
/** Jours écoulés entre la dernière séance qui a visé la zone et le jour donné ; null si jamais notée. */
function zoneGap(z,day){const ks=SPZ[z][4];let b=null;SPORT.sessions.forEach(s=>{if(s.day>day||['run','cardio','mobility'].includes(s.type))return;const{lv}=musOf(s);if(ks.some(k=>lv[k]===2)&&(!b||s.day>b))b=s.day});return b?Math.round((fromKey(day)-fromKey(b))/864e5):null}
/** Ses propres exercices de force pour une zone (pas les ateliers Hyrox ou HIIT), les plus récents d'abord, avec l'objectif suivant ; complétés par des classiques. `not` : déjà proposés pour une autre zone. */
function zoneExercises(z,max,not=[]){const seen=new Set(not.map(x=>exKey(x.n))),out=[];[...SPORT.sessions].filter(s=>s.type==='strength'||!SPT[s.type]).sort((a,b)=>sesAt(a)<sesAt(b)?1:-1).forEach(s=>readS(s).ex.forEach(e=>{const k=exKey(e.n),t=exTop(e),m=exMus(e);if(seen.has(k)||!t||t.r>30||!m||!SPZ[z][4].some(x=>m[x]===2))return;seen.add(k);if(out.length<max)out.push({n:e.n,own:1,t:nextTarget(t),per:t.per})}));
 for(const[,n,v]of TPLX[z]||[]){if(out.length>=max)break;const nm=T(n[0],n[1]),k=exKey(nm);if(seen.has(k)||out.some(o=>{const a=dbMus(o.n),b=dbMus(n[0]);return a&&a===b}))continue;out.push({n:nm,v:Array.isArray(v)?T(v[0],v[1]):v})}
 return out}
function nextAdvice(){const was=state.cur;state.cur=TK;try{
 const did=dayEntries(TK).some(e=>e.min>=15),off=did||new Date().getHours()>=20?1:0,p=plan(off?'tomorrow':'today'),st={pos:'build',mix:'keep',neg:'rest'}[p.V[0]];
 const mk=n=>{const dt=addD(TODAY,n),wd=dt.getDay(),pw=PLANW[wd],o={day:key(dt),n,k:pw.k,t:pw.l[LG==='en'?1:0]};
  if(pw.k==='force'){const want=WZ[wd]||['upper'],ok=want.filter(z=>{const g=zoneGap(z,o.day);return g===null||g>=2});
   if(ok.length)o.zones=ok;else{const alt=['glutes','legs','upper','abs'].map(z=>[z,zoneGap(z,o.day)]).filter(([,g])=>g===null||g>=2).sort((a,b)=>(b[1]??99)-(a[1]??99));o.zones=alt.length?[alt[0][0]]:want}
   o.skip=want.filter(z=>!o.zones.includes(z));o.t=o.zones.map((z,i)=>i?spZ(z).toLowerCase():spZ(z)).join(T(' et ',' and '));o.ex=zoneExercises(o.zones[0],o.zones.length>1?3:4);if(o.zones.length>1)o.ex.push(...zoneExercises(o.zones[1],2,o.ex))}
  return o};
 const first=mk(off);if(st==='rest'&&first.k!=='repos'){first.swap=first.t;first.k='z2';first.t=T('Zone 2, 30 à 40 min','Zone 2, 30 to 40 min');delete first.ex}
 let force=null;if(!first.ex)for(let i=off+1;i<off+8;i++)if(PLANW[addD(TODAY,i).getDay()].k==='force'){force=mk(i);break}
 const d0=SPORT.sessions.map(s=>s.day).sort()[0],tracked=d0?Math.round((TODAY-fromKey(d0))/864e5):0;
 // Une séance de musculation détectée mais pas complétée peut avoir visé n'importe quelle zone : pas d'alerte dans ce cas.
 const blind=[...Array(9)].some((_,i)=>{const d=DAYS[key(addD(TODAY,-i))];return d&&(d.todo||[]).some(a=>a.type==='muscu'&&a.min>=15)});
 const late=tracked>=9&&!blind?['glutes','legs','upper','abs'].map(z=>[z,zoneGap(z,TK)]).filter(([,g])=>g===null||g>=9).map(([z,g])=>({z,g})):[];
 return{st,first,force,late,left:Math.max(0,GOAL.sport-gWeek(gMon(TK)).sport)}}finally{state.cur=was}}

/* ---------- démo ---------- */
function demoSport(){const out=[];Object.keys(DAYS).sort().forEach(k=>{const d=DAYS[k],wd=fromKey(k).getDay(),x=(d.acts||d.sessions).find(s=>s.type==='muscu');if(!x||k<key(addD(TODAY,-35)))return;
 const w=Math.floor((TODAY-fromKey(k))/6048e5),kg=(b,s)=>fr(b-w*s,1).replace(/,0$|\.0$/,'');
 if(k===TK)out.push({id:'demo'+k.replace(/-/g,''),day:k,time:x.time,min:x.min,type:'strength',zones:['abs'],text:'Échauffement 5min stairs master\nCrunch debout à la poulie haute\n3x10 à 15.9kg\n\nRelevé complet sur banc incliné\n1x10 à vide\n1x10 à 10kg\n2x10 à 20kg\n\nChaise romaine\n2x10 levées de genoux à 3kg\n2x10 levées de jambes tendues'});
 else if(wd===1)out.push({id:'demo'+k.replace(/-/g,''),day:k,time:x.time,min:x.min,type:'strength',zones:['glutes'],text:`Hip thrust\n4x8 à ${kg(60,2.5)}kg\n\nSoulevé de terre roumain\n3x10 à ${kg(36,2)}kg\n\nFentes bulgares\n3x10 à 8kg par jambe`});
 else if(wd===4)out.push({id:'demo'+k.replace(/-/g,''),day:k,time:x.time,min:x.min,type:'strength',zones:['upper','abs'],text:`Tirage vertical\n3x10 à ${kg(35,2.5)}kg\n\nDéveloppé haltères\n3x10 à 10kg\n\nCrunch debout à la poulie haute\n3x10 à ${kg(15.9,.6)}kg`})});
 return{sessions:out,types:[],zones:[],mus:{}}}
