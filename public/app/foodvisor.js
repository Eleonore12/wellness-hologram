/* Lecture d'une capture « Journal » de Foodvisor : quatre anneaux (Fat, Protein, Carbs, Fiber) avec
   le chiffre mangé en gros au centre et l'objectif en petit dessous, et les calories « Eaten » en haut.
   La lecture se fait dans le navigateur (Tesseract en WebAssembly, servi par l'app sous /ocr) :
   l'image ne quitte pas l'appareil. Les fonctions d'analyse sont pures et testées hors navigateur. */
(function(root){
'use strict';
const clean=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const H=b=>b.y1-b.y0,CX=b=>(b.x0+b.x1)/2;

/** Mots de l'OCR (sortie « blocks » de Tesseract), à plat. */
function flattenWords(blocks){const out=[];
 const walk=n=>{if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(walk);return}
  if(Array.isArray(n.words)){for(const w of n.words)if(w&&w.text&&w.bbox)out.push({text:String(w.text),bbox:w.bbox});return}
  for(const k of ['paragraphs','lines'])if(n[k])walk(n[k])};
 walk(blocks);return out}

const LABELS={fat:['fat','lipides','graisses'],prot:['protein','proteins','proteines'],carbs:['carbs','glucides'],fib:['fiber','fibers','fibre','fibres']};

/** Pour chaque libellé, le chiffre mangé est le nombre le plus grand (taille de police) juste au-dessus,
    dans la même colonne ; l'objectif « / 61 g », plus petit, est ignoré. */
function pickMacros(words){const r={},nums=words.filter(w=>/^\d{1,4}$/.test(w.text.trim()));
 for(const key in LABELS){const label=words.find(w=>LABELS[key].includes(clean(w.text)));if(!label)continue;
  const lh=Math.max(8,H(label.bbox)),half=Math.max(label.bbox.x1-label.bbox.x0,lh*3);
  const best=nums.filter(n=>n.bbox.y1<=label.bbox.y0+lh*.3&&label.bbox.y0-n.bbox.y1<lh*9&&Math.abs(CX(n.bbox)-CX(label.bbox))<half).sort((a,b)=>H(b.bbox)-H(a.bbox))[0];
  if(best)r[key]=Number(best.text.trim())}
 const eaten=words.find(w=>['eaten','mange','consomme'].includes(clean(w.text)));
 if(eaten){r.eatenBox=eaten.bbox;const eh=Math.max(8,H(eaten.bbox));
  const above=nums.filter(n=>n.bbox.y1<=eaten.bbox.y0+eh*.3&&eaten.bbox.y0-n.bbox.y1<eh*4&&Math.abs(CX(n.bbox)-CX(eaten.bbox))<(eaten.bbox.x1-eaten.bbox.x0)).sort((a,b)=>H(b.bbox)-H(a.bbox))[0];
  if(above)r.kcal=Number(above.text.trim())}
 const all=words.map(w=>clean(w.text));
 if(all.includes('yesterday')||all.includes('hier'))r.day='yesterday';else if(all.includes('today')||all.includes('aujourdhui'))r.day='today';
 return r}

/** Calories estimées à partir des macros (4 kcal/g protéines et glucides, 9 kcal/g lipides). */
const kcalFromMacros=r=>Math.round(4*(r.prot||0)+4*(r.carbs||0)+9*(r.fat||0));
/** Valeur plausible ? (écarte un « 1100 » lu à la place de « / 100 g »). */
const plausible=(k,v)=>v!=null&&Number.isFinite(v)&&v>=0&&v<=(k==='kcal'?8000:800);

let lib=null;
function loadLib(){if(lib)return lib;lib=new Promise((ok,ko)=>{if(root.Tesseract)return ok(root.Tesseract);
 const s=document.createElement('script');s.src='/ocr/tesseract.min.js';s.onload=()=>ok(root.Tesseract);s.onerror=()=>{lib=null;ko(new Error('ocr'))};document.head.appendChild(s)});return lib}

/** Lit une capture dans le navigateur ; onProgress reçoit 0 à 100. */
async function read(file,onProgress){
 const bmp=await createImageBitmap(file),canvas=document.createElement('canvas');canvas.width=bmp.width;canvas.height=bmp.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0);
 const T_=await loadLib();let step=1;
 const worker=await T_.createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr/core',langPath:'/ocr/lang',workerBlobURL:false,
  logger:m=>{if(!onProgress)return;if(m.status==='recognizing text')onProgress(Math.round(40+(step===1?m.progress*50:50+m.progress*10)));else onProgress(Math.round(Math.min(40,(m.progress||0)*40)))}});
 try{
  await worker.setParameters({tessedit_pageseg_mode:'11'});
  const {data}=await worker.recognize(canvas,{},{blocks:true});
  const r=pickMacros(flattenWords(data.blocks));
  // Calories en blanc sur fond orange : on isole la zone au-dessus de « Eaten », pixels presque blancs en noir, ×2.
  if(!plausible('kcal',r.kcal)&&r.eatenBox){step=2;
   const {x0,y0,x1,y1}=r.eatenBox,w=x1-x0,h=y1-y0,left=Math.max(0,Math.round(x0-w*.6)),top=Math.max(0,Math.round(y0-h*3.4));
   const cw=Math.min(canvas.width-left,Math.round(w*2.2)),ch=Math.max(1,Math.round(y0-h*.1)-top),img=ctx.getImageData(left,top,cw,ch),p=img.data;
   for(let i=0;i<p.length;i+=4){const v=Math.min(p[i],p[i+1],p[i+2])>225?0:255;p[i]=p[i+1]=p[i+2]=v;p[i+3]=255}
   const tmp=document.createElement('canvas');tmp.width=cw;tmp.height=ch;tmp.getContext('2d').putImageData(img,0,0);
   const big=document.createElement('canvas');big.width=cw*2;big.height=ch*2;big.getContext('2d').drawImage(tmp,0,0,cw*2,ch*2);
   await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789'});
   const {data:d2}=await worker.recognize(big),n=parseInt(String(d2.text||'').replace(/\D/g,''),10);
   if(plausible('kcal',n))r.kcal=n}
  if(!plausible('kcal',r.kcal)&&(r.prot!=null||r.carbs!=null||r.fat!=null)){r.kcal=kcalFromMacros(r);r.kcalEstimated=true}
  for(const k of ['prot','carbs','fat','fib'])if(!plausible('g',r[k]))delete r[k];
  delete r.eatenBox;if(onProgress)onProgress(100);return r
 }finally{await worker.terminate()}}

const api={flattenWords,pickMacros,kcalFromMacros,plausible,read};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FoodOCR=api;
})(typeof self!=='undefined'?self:this);
